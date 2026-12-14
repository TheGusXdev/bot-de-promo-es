import * as exemplo from './exemplo.js';
import * as shopee from './shopee.js';
import * as mercadolivre from './mercadolivre.js';

// Para adicionar uma loja nova: crie um arquivo nesta pasta exportando
// `nome` e `buscarOfertas()`, e registre aqui.
const disponiveis = { exemplo, shopee, mercadolivre };

export async function buscarTodasAsOfertas(nomesFontes) {
  const ofertas = [];
  for (const nome of nomesFontes) {
    const fonte = disponiveis[nome];
    if (!fonte) {
      console.warn(`[fontes] fonte desconhecida "${nome}". Opções: ${Object.keys(disponiveis).join(', ')}`);
      continue;
    }
    try {
      const encontradas = await fonte.buscarOfertas();
      console.log(`[fontes] ${nome}: ${encontradas.length} ofertas encontradas`);
      ofertas.push(...encontradas);
    } catch (erro) {
      console.error(`[fontes] erro na fonte ${nome}:`, erro.message);
    }
  }
  return ofertas;
}
