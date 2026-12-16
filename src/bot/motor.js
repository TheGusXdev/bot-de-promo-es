import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { gravarLog } from '../sistema/log.js';
import { buscarTodasAsOfertas } from '../lojas/index.js';
import { filtrarOfertas } from './filtro.js';
import { formatarMensagem, sortearChamada } from './mensagem.js';
import { HistoricoEnvios } from './historico.js';
import { gerarSelos } from './selos.js';
import { FilaAprovacao } from './fila.js';
import { FilaEnvio } from './programadas.js';
import { opcoesMensagem } from './modelos.js';
import { termosDeTudo } from './categorias.js';

const MAX_MENSAGENS = 300;
const MAX_LOG = 200;

/**
 * O "motor" do bot: faz as rodadas (buscar → filtrar → escrever → publicar),
 * guarda o histórico de mensagens e pode ser ligado/pausado pelo painel.
 */
export class Bot {
  constructor({ whatsapp, pastaDados = 'data' } = {}) {
    this.whatsapp = whatsapp; // pode ser null no teste seco
    this.historico = new HistoricoEnvios(path.join(pastaDados, 'enviados.json'));
    this.arquivoMensagens = path.join(pastaDados, 'mensagens.json');
    this.fila = new FilaAprovacao(path.join(pastaDados, 'fila.json'));
    this.programadas = new FilaEnvio(path.join(pastaDados, 'programadas.json'));
    this.relogioEnvio = null; // confere a fila de envio de tempos em tempos
    this.proximoEnvio = 0; // quando pode sair o próximo post
    this.enviando = false;
    this.pausado = false; // pausado = parado, mas guardando a fila para continuar
    this.mensagens = this.lerMensagens();
    this.log = [];
    this.timer = null;
    this.rodando = false; // true enquanto uma rodada está em andamento
    this.contadorRodadas = Math.floor(Math.random() * 100); // para girar as categorias
    this.ultimaRodada = null;
    this.proximaRodada = null;
  }

  get ligado() {
    return this.timer !== null;
  }

  /** ligado | pausado | desligado */
  get estado() {
    return this.timer ? 'ligado' : this.pausado ? 'pausado' : 'desligado';
  }

  registrarLog(texto, nivel = 'info') {
    const linha = { quando: Date.now(), nivel, texto };
    this.log.unshift(linha);
    this.log.length = Math.min(this.log.length, MAX_LOG);
    gravarLog('bot', texto, nivel);
  }

  /** Liga o bot. Se estava pausado, continua de onde parou (mesma fila, mesma próxima busca). */
  ligar() {
    if (this.timer) return;
    const continuando = this.pausado;
    this.pausado = false;
    if (continuando) {
      this.registrarLog('▶ Bot continuando de onde parou.');
      this.agendar(Math.max(0, this.restanteRodada ?? 0));
      if (this.restanteEnvio) this.proximoEnvio = Date.now() + this.restanteEnvio;
    } else {
      this.registrarLog(`▶ Bot ligado. Buscando promoções a cada ${config.intervaloMinutos} min.`);
      this.agendar(0);
    }
    this.relogioEnvio = setInterval(() => this.conferirFila(), 10 * 1000);
  }

  /** Pausa: para de buscar e de postar, mas guarda a fila de envio para continuar depois. */
  pausar() {
    if (!this.timer) return;
    this.restanteRodada = this.proximaRodada ? this.proximaRodada - Date.now() : 0;
    this.restanteEnvio = Math.max(0, this.proximoEnvio - Date.now());
    this.parar();
    this.pausado = true;
    this.registrarLog('⏸ Bot pausado. A fila de envio fica guardada.');
  }

  /** Desliga: para tudo e esvazia a fila de envio. Na próxima vez começa do zero. */
  desligar() {
    const tinha = this.programadas.tamanho;
    this.parar();
    this.pausado = false;
    this.restanteRodada = this.restanteEnvio = null;
    this.proximoEnvio = 0;
    this.programadas.limpar();
    this.registrarLog(`⏹ Bot desligado.${tinha ? ` ${tinha} oferta(s) saíram da fila de envio.` : ''}`);
  }

  parar() {
    clearTimeout(this.timer);
    clearInterval(this.relogioEnvio);
    this.timer = null;
    this.relogioEnvio = null;
    this.proximaRodada = null;
  }

  agendar(ms) {
    clearTimeout(this.timer);
    this.proximaRodada = Date.now() + ms;
    this.timer = setTimeout(async () => {
      await this.rodada().catch((e) => this.registrarLog(`Erro na rodada: ${e.message}`, 'erro'));
      if (this.timer) this.agendar(config.intervaloMinutos * 60 * 1000);
    }, ms);
  }

  /** Uma rodada completa. Pode ser chamada pelo timer ou pelo botão "Rodar agora". */
  async rodada() {
    if (this.rodando) return this.registrarLog('Já existe uma rodada em andamento.');
    this.rodando = true;
    try {
      const modoTeste = config.dryRun;
      if (!modoTeste) {
        if (this.whatsapp?.estado !== 'conectado') {
          return this.registrarLog('WhatsApp não está conectado: rodada pulada.', 'erro');
        }
        if (!config.canalJid) return this.registrarLog('Nenhum canal escolhido: rodada pulada.', 'erro');
      }

      // Ofertas de exemplo são falsas: nunca vão para o canal de verdade.
      const fontes = modoTeste ? config.fontes : config.fontes.filter((f) => f !== 'exemplo');
      if (!fontes.length) {
        return this.registrarLog('Só a loja "Exemplo" está marcada, e ela só funciona no modo teste. Marque Shopee, AliExpress ou Mercado Livre.', 'erro');
      }

      this.registrarLog('Buscando promoções...');
      const termos = config.buscaModo === 'palavras' ? config.palavrasChave : termosDeTudo(this.contadorRodadas++);
      if (config.buscaModo !== 'palavras') this.registrarLog(`Buscando de tudo: destaques + ${termos.filter(Boolean).join(', ')}.`);
      const ofertas = await buscarTodasAsOfertas(fontes, termos, (texto) => this.registrarLog(texto, 'erro'));
      // Guarda o menor preço de tudo o que viu e cria os selos automáticos.
      for (const oferta of ofertas) {
        if (!oferta?.id || !Number.isFinite(oferta.preco)) continue;
        const menorPrecoAnterior = this.historico.registrarPreco(oferta.id, oferta.preco);
        oferta.avisos = [...gerarSelos(oferta, { menorPrecoAnterior }), ...(oferta.avisos ?? [])];
      }
      this.fila.limparVencidos();
      this.programadas.limparVencidos();
      const escolhidas = filtrarOfertas(
        ofertas.filter((o) => !this.fila.tem(o.id) && !this.programadas.tem(o.id)),
        config,
        this.historico,
      );
      this.registrarLog(`${ofertas.length} ofertas encontradas, ${escolhidas.length} passaram no filtro.`);

      // Ofertas que precisam do seu link de afiliado (Mercado Livre) vão para a fila do painel.
      for (const o of escolhidas) sortearChamada(o, opcoesMensagem().chamadas);
      const paraFila = escolhidas.filter((o) => o.precisaLinkAfiliado);
      const novasNaFila = paraFila.filter((o) => this.fila.adicionar(o, formatarMensagem(o, opcoesMensagem()))).length;
      if (novasNaFila) this.registrarLog(`🕓 ${novasNaFila} oferta(s) do Mercado Livre na fila esperando seu link de afiliado.`);
      const paraEnviar = escolhidas.filter((o) => !o.precisaLinkAfiliado);
      const programadas = paraEnviar.filter((o) =>
        this.programadas.adicionar(o, formatarMensagem(o, opcoesMensagem())),
      ).length;
      if (programadas) {
        this.registrarLog(`📤 ${programadas} oferta(s) na fila de envio (${this.programadas.tamanho} esperando).`);
      }
      this.historico.limpar(Math.max(config.naoRepetirHoras, 24) * 2);
    } finally {
      this.rodando = false;
      this.ultimaRodada = Date.now();
    }
  }

  /** Aprova uma oferta da fila do ML com o seu link de afiliado: ela vai para o começo da fila de envio. */
  aprovarDaFila(id, link) {
    const item = this.fila.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    const oferta = { ...item.oferta, link, precisaLinkAfiliado: false };
    const texto = formatarMensagem(oferta, opcoesMensagem());
    this.fila.remover(id);
    this.programadas.remover(oferta.id);
    this.programadas.adicionar(oferta, texto, { noComeco: true });
    this.registrarLog(`Aprovada, primeira da fila de envio: ${oferta.titulo}`);
    return { texto };
  }

  /** Sorteia a espera até o próximo post, entre o mínimo e o máximo escolhidos (minutos). */
  sortearEspera() {
    const min = Math.max(0.5, Number(config.esperaMinMinutos) || 2);
    const max = Math.max(min, Number(config.esperaMaxMinutos) || 5);
    return Math.round((min + Math.random() * (max - min)) * 60 * 1000);
  }

  /** Chamado de tempos em tempos com o bot ligado: manda o primeiro da fila quando chega a hora. */
  async conferirFila() {
    if (!this.ligado || this.enviando || !this.programadas.tamanho) return;
    if (Date.now() < this.proximoEnvio) return;
    const enviou = await this.enviarItem(this.programadas.primeiro());
    if (enviou) this.proximoEnvio = Date.now() + this.sortearEspera();
  }

  /** Manda um item da fila agora (botão "Enviar agora"). */
  async enviarAgora(id) {
    const item = this.programadas.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    if (this.enviando) throw new Error('Já tem um post sendo enviado. Tente de novo em alguns segundos.');
    const enviou = await this.enviarItem(item, { lancarErro: true });
    if (enviou) this.proximoEnvio = Date.now() + this.sortearEspera();
  }

  /** Esvazia a fila de uma vez (só usado no teste seco, que não envia nada). */
  async enviarTudoEmModoTeste() {
    while (this.programadas.tamanho && config.dryRun) await this.enviarItem(this.programadas.primeiro());
  }

  /**
   * Publica um item da fila. Sem WhatsApp ou canal, o item continua na fila
   * esperando. Devolve true quando o item saiu da fila.
   */
  async enviarItem(item, { lancarErro = false } = {}) {
    this.enviando = true;
    try {
      const { oferta, texto } = item;
      if (config.dryRun) {
        if (config.rodarUmaVez) console.log(`\n----- [MODO TESTE, não enviado] -----\n${texto}\n`);
        this.salvarMensagem(oferta, texto, 'teste');
        this.programadas.remover(item.id);
        return true;
      }
      // Oferta de exemplo (falsa) nunca vai para o canal de verdade.
      if (String(oferta.id).startsWith('exemplo:')) {
        this.programadas.remover(item.id);
        return false;
      }
      const problema = this.whatsapp?.estado !== 'conectado' ? 'WhatsApp não está conectado' : !config.canalJid ? 'nenhum canal escolhido' : null;
      if (problema) {
        if (lancarErro) throw new Error(`Não deu para enviar: ${problema}.`);
        this.registrarLog(`Fila de envio parada: ${problema}.`, 'erro');
        this.proximoEnvio = Date.now() + 60 * 1000;
        return false;
      }
      try {
        await this.whatsapp.enviarParaCanal(config.canalJid, texto, oferta.imagem);
        this.historico.registrar(oferta.id);
        this.salvarMensagem(oferta, texto, 'enviada');
        this.registrarLog(`Enviada: ${oferta.titulo}`);
      } catch (erro) {
        this.salvarMensagem(oferta, texto, 'erro', erro.message);
        this.registrarLog(`Erro ao enviar "${oferta.titulo}": ${erro.message}`, 'erro');
        if (lancarErro) throw erro;
      } finally {
        this.programadas.remover(item.id);
      }
      return true;
    } finally {
      this.enviando = false;
    }
  }

  /** Tira da fila de envio (e não oferece de novo tão cedo). */
  excluirProgramada(id) {
    const item = this.programadas.pegar(id);
    if (!item) return;
    this.historico.registrar(id);
    this.programadas.remover(id);
    this.registrarLog(`Excluída da fila de envio: ${item.oferta.titulo}`);
  }

  /** Posta no canal uma oferta escolhida à mão na aba Produtos. */
  async postarNoCanal(oferta) {
    const texto = formatarMensagem(oferta, opcoesMensagem());
    if (config.dryRun) throw new Error('O PromoBotGT está em modo teste. Libere o envio no Início para postar no canal.');
    if (this.whatsapp?.estado !== 'conectado') throw new Error('WhatsApp não está conectado.');
    if (!config.canalJid) throw new Error('Escolha o canal primeiro.');
    await this.whatsapp.enviarParaCanal(config.canalJid, texto, oferta.imagem);
    this.historico.registrar(oferta.id);
    this.salvarMensagem(oferta, texto, 'enviada');
    this.registrarLog(`Postada à mão no canal: ${oferta.titulo}`);
  }

  descartarDaFila(id) {
    const item = this.fila.pegar(id);
    if (!item) return;
    // Não oferece de novo tão cedo
    this.historico.registrar(id);
    this.fila.remover(id);
    this.registrarLog(`Descartada da fila: ${item.oferta.titulo}`);
  }

  /** Mensagem de teste para conferir se o canal está certo. */
  async enviarTeste() {
    if (!config.canalJid) throw new Error('Escolha um canal primeiro.');
    const texto = '✅ Teste do PromoBotGT: se você está vendo isto, o bot consegue publicar neste canal.';
    await this.whatsapp.enviarParaCanal(config.canalJid, texto);
    this.salvarMensagem({ titulo: 'Mensagem de teste', loja: '-', link: '' }, texto, 'enviada');
    this.registrarLog('Mensagem de teste enviada ao canal.');
  }

  salvarMensagem(oferta, texto, status, erro) {
    this.mensagens.unshift({
      quando: Date.now(),
      status, // enviada | teste | erro
      titulo: oferta.titulo,
      loja: oferta.loja,
      preco: oferta.preco,
      desconto: oferta.desconto,
      link: oferta.link,
      texto,
      erro,
    });
    this.mensagens.length = Math.min(this.mensagens.length, MAX_MENSAGENS);
    fs.mkdirSync(path.dirname(this.arquivoMensagens), { recursive: true });
    fs.writeFileSync(this.arquivoMensagens, JSON.stringify(this.mensagens, null, 2));
  }

  lerMensagens() {
    try {
      return JSON.parse(fs.readFileSync(this.arquivoMensagens, 'utf8'));
    } catch {
      return [];
    }
  }
}
