const reais = (valor) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Monta o texto da mensagem que vai para o canal.
 * O WhatsApp entende *negrito*, _itálico_ e ~riscado~.
 */
export function formatarMensagem(oferta) {
  const linhas = [`🔥 *${oferta.titulo}*`, ''];

  if (oferta.precoOriginal && oferta.precoOriginal > oferta.preco) {
    linhas.push(`De ~${reais(oferta.precoOriginal)}~`);
  }
  linhas.push(`💰 Por *${reais(oferta.preco)}*${oferta.desconto ? ` (${Math.round(oferta.desconto)}% OFF)` : ''}`);
  linhas.push(`🏬 ${oferta.loja}`);
  linhas.push('');
  linhas.push(`🛒 ${oferta.link}`);
  linhas.push('');
  linhas.push('_Preço sujeito a alteração a qualquer momento._');

  return linhas.join('\n');
}
