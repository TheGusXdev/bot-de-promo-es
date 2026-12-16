import { gravarLog } from '../sistema/log.js';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Guarda quais ofertas já foram enviadas (id -> data do envio) num arquivo JSON,
 * para o bot não repetir a mesma promoção no canal.
 */
function lerJson(arquivo) {
  try {
    return fs.existsSync(arquivo) ? JSON.parse(fs.readFileSync(arquivo, 'utf8')) : {};
  } catch {
    gravarLog('historico', `não consegui ler ${arquivo}, começando do zero.`);
    return {};
  }
}

export class HistoricoEnvios {
  constructor(arquivo = path.resolve('data/enviados.json')) {
    this.arquivo = arquivo;
    this.enviados = lerJson(arquivo);
    // Menor preço já visto de cada produto (para o selo "Menor preço que já vimos")
    this.arquivoPrecos = path.join(path.dirname(arquivo), 'precos.json');
    this.precos = lerJson(this.arquivoPrecos);
  }

  /** Devolve o menor preço visto antes desta vez e atualiza o histórico. */
  registrarPreco(id, preco) {
    const anterior = this.precos[id]?.menor;
    if (anterior === undefined || preco < anterior) {
      this.precos[id] = { menor: preco, quando: Date.now() };
      fs.mkdirSync(path.dirname(this.arquivoPrecos), { recursive: true });
      fs.writeFileSync(this.arquivoPrecos, JSON.stringify(this.precos));
    }
    return anterior;
  }

  enviadoRecentemente(id, horas, agora = Date.now()) {
    const quando = this.enviados[id];
    return quando !== undefined && agora - quando < horas * 3600 * 1000;
  }

  registrar(id, agora = Date.now()) {
    this.enviados[id] = agora;
    this.salvar();
  }

  // Esquece envios antigos para o arquivo não crescer para sempre.
  limpar(horas, agora = Date.now()) {
    for (const [id, quando] of Object.entries(this.enviados)) {
      if (agora - quando > horas * 3600 * 1000) delete this.enviados[id];
    }
    this.salvar();
  }

  salvar() {
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    fs.writeFileSync(this.arquivo, JSON.stringify(this.enviados, null, 2));
  }
}
