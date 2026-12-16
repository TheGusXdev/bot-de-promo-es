import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { LINHAS_PADRAO } from './mensagem.js';

/**
 * Modelos de mensagem: o "Padrão do PromoBotGT" (fixo, não dá para apagar)
 * e os seus, salvos em data/modelos.json. Um deles fica "em uso".
 */
const PADRAO = { id: 'padrao', nome: 'Padrão do PromoBotGT', linhas: LINHAS_PADRAO, padrao: true };
const MAX_LINHAS = 40;

export class Modelos {
  constructor(arquivo = path.resolve('data/modelos.json')) {
    this.arquivo = arquivo;
    let dados = {};
    try {
      dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch {
      // primeira vez
    }
    this.meus = Array.isArray(dados.modelos) ? dados.modelos : [];
    this.ativo = this.meus.some((m) => m.id === dados.ativo) ? dados.ativo : 'padrao';
  }

  get lista() {
    return [PADRAO, ...this.meus];
  }

  pegar(id) {
    return this.lista.find((m) => m.id === id);
  }

  get linhasAtivas() {
    return this.pegar(this.ativo)?.linhas ?? LINHAS_PADRAO;
  }

  static limparLinhas(linhas) {
    if (!Array.isArray(linhas)) throw new Error('Modelo inválido.');
    const limpas = linhas.map((l) => String(l ?? '').replace(/[\r\n]/g, ' ').replace(/\s+$/, '')).slice(0, MAX_LINHAS);
    if (!limpas.some((l) => l.trim())) throw new Error('O modelo precisa ter pelo menos uma linha com texto.');
    if (!limpas.some((l) => /\{LINK\}/i.test(l))) throw new Error('O modelo precisa ter o campo Link, senão a oferta vai sem o seu link de afiliado.');
    return limpas;
  }

  /** Salva um modelo seu. Sem id (ou com o id do padrão) cria um novo. Devolve o id. */
  salvar({ id, nome, linhas }) {
    const limpas = Modelos.limparLinhas(linhas);
    const nomeLimpo = String(nome ?? '').trim().slice(0, 60);
    const existente = id && id !== 'padrao' ? this.meus.find((m) => m.id === id) : null;
    if (existente) {
      existente.linhas = limpas;
      if (nomeLimpo) existente.nome = nomeLimpo;
    } else {
      if (!nomeLimpo) throw new Error('Dê um nome para o modelo.');
      id = crypto.randomUUID().slice(0, 8);
      this.meus.push({ id, nome: nomeLimpo, linhas: limpas });
    }
    this.gravar();
    return existente ? existente.id : id;
  }

  renomear(id, nome) {
    const m = this.meus.find((x) => x.id === id);
    if (!m) throw new Error('O modelo padrão não pode ser renomeado.');
    const limpo = String(nome ?? '').trim().slice(0, 60);
    if (!limpo) throw new Error('Dê um nome para o modelo.');
    m.nome = limpo;
    this.gravar();
  }

  usar(id) {
    if (!this.pegar(id)) throw new Error('Modelo não encontrado.');
    this.ativo = id;
    this.gravar();
  }

  excluir(id) {
    if (id === 'padrao') throw new Error('O modelo padrão não pode ser excluído.');
    this.meus = this.meus.filter((m) => m.id !== id);
    if (this.ativo === id) this.ativo = 'padrao';
    this.gravar();
  }

  gravar() {
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    fs.writeFileSync(this.arquivo, JSON.stringify({ ativo: this.ativo, modelos: this.meus }, null, 2));
  }
}

export const modelos = new Modelos();

/** Opções de mensagem atuais (chamadas e o modelo em uso). O texto do fim fica no próprio modelo. */
export function opcoesMensagem() {
  return { chamadas: config.chamadas, linhas: modelos.linhasAtivas };
}
