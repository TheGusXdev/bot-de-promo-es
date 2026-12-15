/**
 * Decide quais ofertas valem a pena publicar.
 * Regras: desconto mínimo, preço máximo, sem repetir o que já foi enviado,
 * sem duplicados na mesma rodada, maiores descontos primeiro.
 */
export function filtrarOfertas(ofertas, { descontoMinimo, precoMaximo, naoRepetirHoras, maxPorRodada }, historico) {
  const vistos = new Set();

  const boas = ofertas
    .filter((o) => o && o.id && o.titulo && o.link && Number.isFinite(o.preco))
    .filter((o) => (o.desconto ?? 0) >= descontoMinimo)
    .filter((o) => !precoMaximo || o.preco <= precoMaximo)
    .filter((o) => !historico?.enviadoRecentemente(o.id, naoRepetirHoras))
    .filter((o) => {
      if (vistos.has(o.id)) return false;
      vistos.add(o.id);
      return true;
    })
    .sort((a, b) => b.desconto - a.desconto);
  // 0 = sem limite
  return misturar(boas).slice(0, maxPorRodada > 0 ? maxPorRodada : undefined);
}

/**
 * Para a rodada não sair toda da mesma loja ou da mesma categoria: alterna
 * entre os grupos (loja + termo buscado), cada um na ordem de maior desconto.
 */
export function misturar(ofertas) {
  const grupos = new Map();
  for (const o of ofertas) {
    const chave = `${String(o.id).split(':')[0]}|${o.termo ?? ''}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(o);
  }
  // O grupo com a melhor oferta começa.
  const filas = [...grupos.values()];
  const saida = [];
  while (saida.length < ofertas.length) {
    for (const fila of filas) if (fila.length) saida.push(fila.shift());
  }
  return saida;
}
