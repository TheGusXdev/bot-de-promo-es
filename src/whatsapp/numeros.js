// Vários números de WhatsApp: além do número principal (o do Início), você pode
// conectar outros números. Cada um lê o próprio QR Code, guarda a sessão na própria
// pasta (auth-<id>) e posta nos destinos que você escolher para ele. Assim os envios
// ficam divididos e cada número manda menos mensagens.
import { config, atualizarConfig } from '../config.js';
import { gravarLog } from '../sistema/log.js';
import { ConexaoWhatsApp } from './conexao.js';

export const PRINCIPAL = 'principal';
const MAX_EXTRAS = 5;

class Numeros {
  constructor() {
    this.principal = null; // a conexão do Início (index.js entrega)
    this.extras = new Map(); // id -> { id, nome, conexao }
  }

  /** Carrega os números salvos (sem conectar ainda). */
  carregar(principal) {
    this.principal = principal;
    for (const n of Array.isArray(config.numeros) ? config.numeros : []) {
      if (!/^[a-z0-9]{3,20}$/.test(n?.id ?? '') || this.extras.has(n.id)) continue;
      this.extras.set(n.id, { id: n.id, nome: String(n.nome || 'Número extra'), conexao: new ConexaoWhatsApp({ pastaSessao: `auth-${n.id}` }) });
    }
  }

  /** A conexão de um número (sem id ou "principal": o principal). */
  conexao(id) {
    if (!id || id === PRINCIPAL) return this.principal;
    return this.extras.get(id)?.conexao ?? null;
  }

  existe(id) {
    return !id || id === PRINCIPAL || this.extras.has(id);
  }

  nome(id) {
    if (!id || id === PRINCIPAL) return config.numeroPrincipalNome || 'Número principal';
    return this.extras.get(id)?.nome ?? 'número removido';
  }

  salvar() {
    atualizarConfig({ numeros: [...this.extras.values()].map(({ id, nome }) => ({ id, nome })) });
  }

  adicionar(nome) {
    if (this.extras.size >= MAX_EXTRAS) throw new Error(`Dá para ter até ${MAX_EXTRAS} números extras.`);
    const id = `n${Date.now().toString(36)}`;
    const limpo = String(nome ?? '').replace(/[\r\n]/g, ' ').trim().slice(0, 40) || `Número ${this.extras.size + 2}`;
    this.extras.set(id, { id, nome: limpo, conexao: new ConexaoWhatsApp({ pastaSessao: `auth-${id}` }) });
    this.salvar();
    gravarLog('whatsapp', `número extra adicionado: ${limpo}`);
    return id;
  }

  renomear(id, nome) {
    const limpo = String(nome ?? '').replace(/[\r\n]/g, ' ').trim().slice(0, 40);
    if (!limpo) throw new Error('Escreva um nome.');
    if (!id || id === PRINCIPAL) return atualizarConfig({ numeroPrincipalNome: limpo });
    const n = this.extras.get(id);
    if (!n) throw new Error('Número não encontrado.');
    n.nome = limpo;
    this.salvar();
  }

  async remover(id) {
    const n = this.extras.get(id);
    if (!n) throw new Error('Número não encontrado.');
    await n.conexao.sair().catch(() => n.conexao.apagarSessao());
    this.extras.delete(id);
    this.salvar();
    gravarLog('whatsapp', `número extra removido: ${n.nome}`);
  }

  /** Reconecta os números extras que já tinham conectado antes. */
  async iniciarSalvos() {
    for (const n of this.extras.values()) {
      if (n.conexao.temSessaoSalva()) await n.conexao.iniciar().catch((e) => n.conexao.falhar(e));
    }
  }

  /** Desconecta todos os extras (encerrar com "desconectar ao fechar"). */
  async sairExtras(opcoes) {
    await Promise.all([...this.extras.values()].map((n) => n.conexao.sair(opcoes).catch(() => {})));
  }

  temSessaoExtra() {
    return [...this.extras.values()].some((n) => n.conexao.temSessaoSalva());
  }

  /** Para o painel. */
  lista(qrComoImagem) {
    return [...this.extras.values()].map(({ id, nome, conexao: c }) => ({
      id, nome,
      estado: c.estado,
      numero: c.numero,
      erro: c.erro,
      codigoPareamento: c.codigoPareamento,
      qrImagem: c.qr && qrComoImagem ? qrComoImagem(c.qr) : null,
    }));
  }
}

export const numeros = new Numeros();
