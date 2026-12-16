import fs from 'node:fs';
import path from 'node:path';

const VALIDADE_HORAS = 24; // o preço muda: oferta parada há mais de 1 dia sai da fila
const MAXIMO = 50;

/**
 * Fila de envio: as ofertas escolhidas esperam aqui a vez de ir para o canal,
 * uma de cada vez, com um intervalo entre elas. Pelo painel dá para editar o
 * texto, excluir, mandar na hora e mudar a ordem.
 */
export class FilaEnvio {
  constructor(arquivo = path.resolve('data/programadas.json')) {
    this.arquivo = arquivo;
    try {
      this.itens = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch {
      this.itens = [];
    }
    this.limparVencidos();
  }

  get tamanho() {
    return this.itens.length;
  }

  tem(id) {
    return this.itens.some((i) => i.id === id);
  }

  pegar(id) {
    return this.itens.find((i) => i.id === id);
  }

  primeiro() {
    return this.itens[0];
  }

  /** Coloca no fim da fila (ou no começo, com noComeco). Devolve false se já estava ou a fila está cheia. */
  adicionar(oferta, texto, { noComeco = false } = {}) {
    if (this.tem(oferta.id) || this.itens.length >= MAXIMO) return false;
    const item = { id: oferta.id, oferta, texto, criadoEm: Date.now() };
    if (noComeco) this.itens.unshift(item);
    else this.itens.push(item);
    this.salvar();
    return true;
  }

  remover(id) {
    const antes = this.itens.length;
    this.itens = this.itens.filter((i) => i.id !== id);
    if (this.itens.length !== antes) this.salvar();
  }

  /** Monta o texto de novo com outra chamada sorteada (botão 🔄). */
  trocarChamada(id, montar) {
    const item = this.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    item.texto = montar(item.oferta);
    item.editado = false;
    this.salvar();
    return item.texto;
  }

  editarTexto(id, texto) {
    const item = this.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    const limpo = String(texto ?? '').trim();
    if (!limpo) throw new Error('A mensagem não pode ficar vazia.');
    item.texto = limpo;
    item.editado = true;
    this.salvar();
  }

  /** Nova ordem a partir da lista de ids. Ids que faltarem ficam no fim, na ordem de antes. */
  reordenar(ids) {
    const lista = Array.isArray(ids) ? ids.map(String) : [];
    const posicao = new Map(lista.map((id, i) => [id, i]));
    this.itens = this.itens
      .map((item, i) => ({ item, ordem: posicao.has(item.id) ? posicao.get(item.id) : lista.length + i }))
      .sort((a, b) => a.ordem - b.ordem)
      .map((x) => x.item);
    this.salvar();
  }

  limpar() {
    this.itens = [];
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
