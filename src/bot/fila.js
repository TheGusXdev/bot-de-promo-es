import fs from 'node:fs';
import path from 'node:path';

const VALIDADE_HORAS = 24; // preço muda: oferta parada na fila por mais de 1 dia some
const MAXIMO = 60;

/**
 * Fila de aprovação (usada pelo Mercado Livre no modo "fila"):
 * o bot encontra a oferta, ela espera aqui até você colar o link de afiliado e aprovar.
 */
export class FilaAprovacao {
  constructor(arquivo = path.resolve('data/fila.json')) {
    this.arquivo = arquivo;
    try {
      this.itens = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch {
      this.itens = [];
    }
    this.limparVencidos();
  }

  tem(id) {
    return this.itens.some((i) => i.oferta.id === id);
  }

  adicionar(oferta, texto) {
    if (this.tem(oferta.id)) return false;
    this.itens.unshift({ oferta, texto, criadoEm: Date.now() });
    this.itens.length = Math.min(this.itens.length, MAXIMO);
    this.salvar();
    return true;
  }

  pegar(id) {
    return this.itens.find((i) => i.oferta.id === id);
  }

  remover(id) {
    this.itens = this.itens.filter((i) => i.oferta.id !== id);
    this.salvar();
  }

  limparVencidos(agora = Date.now()) {
    const antes = this.itens.length;
    this.itens = this.itens.filter((i) => agora - i.criadoEm < VALIDADE_HORAS * 3600 * 1000);
    if (this.itens.length !== antes) this.salvar();
  }

  salvar() {
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    fs.writeFileSync(this.arquivo, JSON.stringify(this.itens, null, 2));
  }
}
