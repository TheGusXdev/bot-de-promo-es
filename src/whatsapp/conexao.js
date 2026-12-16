import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import makeWASocket, { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion } from 'baileys';
import pino from 'pino';
import { gravarLog } from '../sistema/log.js';

/**
 * Conexão com o WhatsApp usando o Baileys (biblioteca NÃO oficial que imita o WhatsApp Web).
 *
 * Para conectar, o painel mostra um QR Code (ou um código de 8 letras, se você informar
 * o número). No celular do bot: Configurações > Aparelhos conectados > Conectar um aparelho.
 * A sessão fica salva na pasta ./auth e nas próximas vezes conecta sozinho.
 *
 * ⚠️ Use um número dedicado ao bot. Automação não oficial pode levar a bloqueio do número.
 *
 * Estados: "desligado" | "conectando" | "aguardando_leitura" | "conectado"
 */
export class ConexaoWhatsApp extends EventEmitter {
  constructor({ pastaSessao = 'auth' } = {}) {
    super();
    this.pastaSessao = pastaSessao;
    this.sock = null;
    this.estado = 'desligado';
    this.qr = null; // texto do QR atual (o painel transforma em imagem)
    this.codigoPareamento = null;
    this.numero = null; // número conectado
    this.erro = null;
    this.parando = false;
  }

  temSessaoSalva() {
    return fs.existsSync(`${this.pastaSessao}/creds.json`);
  }

  async iniciar() {
    if (this.sock) return;
    this.parando = false;
    this.mudarEstado('conectando');

    const { state, saveCreds } = await useMultiFileAuthState(this.pastaSessao);
    let version;
    try {
      ({ version } = await fetchLatestBaileysVersion());
    } catch {
      /* sem internet para checar versão: usa a padrão da biblioteca */
    }

    const sock = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger: pino({ level: 'silent' }),
      browser: ['PromoBotGT', 'Chrome', '1.0'],
      markOnlineOnConnect: false,
    });
    this.sock = sock;

    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        this.qr = qr;
        this.mudarEstado('aguardando_leitura');
      }
      if (connection === 'open') {
        this.qr = null;
        this.codigoPareamento = null;
        this.erro = null;
        this.numero = sock.user?.id?.split(':')[0]?.split('@')[0] ?? null;
        this.mudarEstado('conectado');
      }
      if (connection === 'close') {
        this.sock = null;
        this.qr = null;
        const codigo = lastDisconnect?.error?.output?.statusCode;
        if (this.parando) return this.mudarEstado('desligado');
        if (codigo === DisconnectReason.loggedOut) {
          this.apagarSessao();
          this.erro = 'O WhatsApp foi desconectado pelo celular. Conecte de novo.';
          return this.mudarEstado('desligado');
        }
        this.mudarEstado('conectando');
        setTimeout(() => this.iniciar().catch((e) => this.falhar(e)), 3000);
      }
    });
  }

  /** Alternativa ao QR: gera um código para digitar no celular ("Conectar com número de telefone"). */
  async pedirCodigo(numero) {
    const digitos = String(numero).replace(/\D/g, '');
    if (digitos.length < 12) throw new Error('Informe o número com DDI e DDD, ex.: 55 11 91234-5678');
    if (!this.sock) await this.iniciar();
    if (this.sock.authState.creds.registered) throw new Error('Já existe um número conectado.');
    // espera o socket ficar pronto para pedir o código
    await this.esperarEstado('aguardando_leitura', 20000);
    this.codigoPareamento = await this.sock.requestPairingCode(digitos);
    this.emit('estado', this.estado);
    return this.codigoPareamento;
  }

  /**
   * Desconecta e esquece o número (vai precisar ler o QR de novo).
   * Avisa o WhatsApp de verdade, para o aparelho sumir de "Aparelhos conectados"
   * no celular: se a conexão não estiver aberta, conecta primeiro (até `espera` ms).
   */
  async sair({ espera = 8000 } = {}) {
    let avisou = false;
    if (this.temSessaoSalva()) {
      try {
        if (!this.sock) await this.iniciar();
        if (this.estado !== 'conectado') await this.esperarEstado('conectado', espera);
        this.parando = true;
        const jid = this.sock?.authState?.creds?.me?.id;
        if (jid) {
          // query espera a resposta do WhatsApp (o logout() da biblioteca não espera).
          await Promise.race([
            this.sock.query({
              tag: 'iq',
              attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'md' },
              content: [{ tag: 'remove-companion-device', attrs: { jid, reason: 'user_initiated' } }],
            }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('sem resposta')), 4000)),
          ]);
          avisou = true;
        }
      } catch (e) {
        gravarLog('whatsapp', `não deu para avisar o celular: ${e.message}`, 'erro');
      }
    }
    this.parando = true;
    try {
      this.sock?.end?.(undefined);
    } catch {
      /* ignora */
    }
    this.sock = null;
    this.numero = null;
    this.apagarSessao();
    gravarLog('whatsapp', avisou ? 'desconectado (saiu dos aparelhos conectados do celular)' : 'sessão apagada neste computador');
    this.mudarEstado('desligado');
    return avisou;
  }

  apagarSessao() {
    fs.rmSync(this.pastaSessao, { recursive: true, force: true });
  }

  async enviarParaCanal(canalJid, texto, imagem) {
    if (this.estado !== 'conectado') throw new Error('WhatsApp não está conectado.');
    if (imagem) {
      try {
        return await this.sock.sendMessage(canalJid, { image: Buffer.isBuffer(imagem) ? imagem : { url: imagem }, caption: texto });
      } catch (erro) {
        gravarLog('whatsapp', `falhou ao enviar com imagem, mandando só texto: ${erro.message}`);
      }
    }
    return this.sock.sendMessage(canalJid, { text: texto });
  }

  /** Manda uma mensagem (com foto, se tiver) para o número de uma pessoa. */
  async enviarParaPessoa(numero, texto, imagem) {
    if (this.estado !== 'conectado') throw new Error('Conecte o WhatsApp do bot primeiro.');
    let digitos = String(numero ?? '').replace(/\D/g, '');
    // Número brasileiro sem o 55 (DDD + número)
    if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
    if (digitos.length < 12 || digitos.length > 15) throw new Error('Número inválido. Use DDD + número, ex.: 11 91234-5678.');
    let jid = `${digitos}@s.whatsapp.net`;
    try {
      const [resultado] = (await this.sock.onWhatsApp(jid)) ?? [];
      if (resultado && !resultado.exists) throw new Error('Esse número não tem WhatsApp.');
      if (resultado?.jid) jid = resultado.jid;
    } catch (erro) {
      if (erro.message === 'Esse número não tem WhatsApp.') throw erro;
    }
    return this.enviarParaCanal(jid, texto, imagem);
  }

  /** Grupos em que o número do bot está: [{ id, nome, participantes, admin }]. */
  async listarGrupos() {
    if (this.estado !== 'conectado') throw new Error('Conecte o WhatsApp primeiro.');
    const grupos = await this.sock.groupFetchAllParticipating();
    const eu = String(this.sock.user?.id ?? '').split(':')[0].split('@')[0];
    return Object.values(grupos ?? {})
      .map((g) => ({
        id: g.id,
        nome: g.subject || g.id,
        participantes: g.participants?.length ?? 0,
        admin: Boolean(g.participants?.some((p) => String(p.id ?? p.phoneNumber ?? '').startsWith(eu) && p.admin)),
        soAdmins: Boolean(g.announce),
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  /** Descobre { id, nome } do canal a partir do link de convite. */
  async descobrirCanal(link) {
    if (this.estado !== 'conectado') throw new Error('Conecte o WhatsApp primeiro.');
    const codigo = String(link).trim().replace(/\/+$/, '').split('/').pop().split('?')[0];
    if (!codigo) throw new Error('Link inválido.');
    const meta = await this.sock.newsletterMetadata('invite', codigo);
    if (!meta) throw new Error('Canal não encontrado. Confira o link.');
    return { id: meta.id, nome: meta.name };
  }

  esperarEstado(alvo, ms) {
    if (this.estado === alvo) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.off('estado', ouvir);
        reject(new Error('O WhatsApp demorou para responder. Tente de novo.'));
      }, ms);
      const ouvir = (estado) => {
        if (estado !== alvo) return;
        clearTimeout(timer);
        this.off('estado', ouvir);
        resolve();
      };
      this.on('estado', ouvir);
    });
  }

  mudarEstado(estado) {
    this.estado = estado;
    gravarLog('whatsapp', estado);
    this.emit('estado', estado);
  }

  falhar(erro) {
    this.erro = erro.message;
    gravarLog('whatsapp', erro.message, 'erro');
  }
}
