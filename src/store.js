import fs from 'node:fs';
import path from 'node:path';

/**
 * Guarda quais ofertas já foram enviadas (id -> data do envio) num arquivo JSON,
 * para o bot não repetir a mesma promoção no canal.
 */
export class HistoricoEnvios {
  constructor(arquivo = path.resolve('data/enviados.json')) {
    this.arquivo = arquivo;
    this.enviados = {};
    if (fs.existsSync(arquivo)) {
      try {
        this.enviados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
      } catch {
        console.warn(`[historico] não consegui ler ${arquivo}, começando do zero.`);
      }
    }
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
