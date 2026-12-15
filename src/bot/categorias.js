/**
 * Busca "de tudo": em vez de procurar sempre as mesmas palavras, o bot passa
 * por estas categorias populares, algumas por rodada, e também pede às lojas
 * os produtos em destaque (mais vendidos), sem palavra nenhuma.
 */
export const CATEGORIAS = [
  'celular', 'fone bluetooth', 'smartwatch', 'notebook', 'tablet', 'carregador',
  'smart tv', 'caixa de som', 'video game', 'mouse gamer', 'teclado', 'monitor',
  'air fryer', 'cafeteira', 'liquidificador', 'panela', 'aspirador', 'ventilador',
  'jogo de cama', 'organizador', 'luminaria', 'ferramentas', 'furadeira',
  'perfume', 'maquiagem', 'skincare', 'secador de cabelo', 'barbeador',
  'tenis', 'mochila', 'relogio', 'oculos de sol', 'roupa feminina', 'camiseta masculina',
  'brinquedo', 'lego', 'bebe', 'pet', 'suplemento', 'garrafa termica', 'bicicleta',
  'acessorios para carro', 'livro',
];

/**
 * Termos de uma rodada no modo "de tudo": '' (destaques de cada loja) e mais
 * `quantas` categorias, girando a lista a cada rodada para variar.
 */
export function termosDeTudo(rodada, quantas = 4) {
  const inicio = (rodada * quantas) % CATEGORIAS.length;
  const escolhidas = [];
  for (let i = 0; i < quantas; i++) escolhidas.push(CATEGORIAS[(inicio + i) % CATEGORIAS.length]);
  return ['', ...escolhidas];
}

/** Uma categoria qualquer (para lojas que não têm "destaques" sem palavra). */
export function categoriaAleatoria() {
  return CATEGORIAS[Math.floor(Math.random() * CATEGORIAS.length)];
}
