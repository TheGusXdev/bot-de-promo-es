/**
 * Decide quais ofertas valem a pena publicar.
 * Regras: desconto mínimo, preço máximo, sem repetir o que já foi enviado,
 * sem duplicados na mesma rodada, maiores descontos primeiro.
 */
export function filtrarOfertas(ofertas, { descontoMinimo, precoMaximo, naoRepetirHoras, maxPorRodada }, historico) {
  const vistos = new Set();

  return ofertas
    .filter((o) => o && o.id && o.titulo && o.link && Number.isFinite(o.preco))
    .filter((o) => (o.desconto ?? 0) >= descontoMinimo)
    .filter((o) => !precoMaximo || o.preco <= precoMaximo)
    .filter((o) => !historico?.enviadoRecentemente(o.id, naoRepetirHoras))
    .filter((o) => {
      if (vistos.has(o.id)) return false;
      vistos.add(o.id);
      return true;
    })
    .sort((a, b) => b.desconto - a.desconto)
    .slice(0, maxPorRodada);
}
