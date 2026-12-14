/**
 * Selos automáticos: linhas extras que aparecem na mensagem quando a oferta
 * tem a informação. Ninguém precisa escrever nada: vem dos dados da loja
 * e do histórico de preços que o bot guarda.
 *
 * Campos da oferta que geram selo (todos opcionais):
 *   freteGratis: true          -> 🚚 Frete grátis
 *   full: true                 -> ⚡ Enviado pelo FULL (chega rápido)
 *   lojaOficial: true          -> 🏅 Loja oficial
 *   mall: true                 -> 🛍️ Shopee Mall (loja oficial)
 *   vendidos: 1500             -> 🔥 +1 mil vendidos
 *   nota: 4.8                  -> ⭐ Nota 4,8
 *   cupom: "BEMVINDO"          -> 🎟️ Use o cupom BEMVINDO
 * E pelo histórico de preços:
 *   menor preço já visto       -> 📉 Menor preço que já vimos
 */
export function gerarSelos(oferta, { menorPrecoAnterior } = {}) {
  const selos = [];
  if (menorPrecoAnterior && oferta.preco < menorPrecoAnterior - 0.009) selos.push('📉 Menor preço que já vimos');
  if (oferta.cupom) selos.push(`🎟️ Use o cupom ${oferta.cupom}`);
  if (oferta.freteGratis) selos.push('🚚 Frete grátis');
  if (oferta.full) selos.push('⚡ Enviado pelo FULL (chega rápido)');
  if (oferta.mall) selos.push('🛍️ Shopee Mall (loja oficial)');
  else if (oferta.lojaOficial && !/oficial/i.test(oferta.loja ?? '')) selos.push('🏅 Loja oficial');
  if (oferta.vendidos >= 100) selos.push(`🔥 +${vendidosCurto(oferta.vendidos)} vendidos`);
  if (oferta.nota >= 4.5) selos.push(`⭐ Nota ${oferta.nota.toFixed(1).replace('.', ',')}`);
  return selos;
}

function vendidosCurto(n) {
  if (n >= 1_000_000) return `${Math.floor(n / 1_000_000)} mi`;
  if (n >= 1000) return `${Math.floor(n / 1000)} mil`;
  return String(Math.floor(n / 100) * 100);
}
