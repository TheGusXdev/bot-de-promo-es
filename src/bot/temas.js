/**
 * Temas: categorias amigáveis para cada destino (canal ou grupo) receber só o
 * que combina com ele. Ex.: um canal só de Informática, outro só de Roupas.
 *
 * Cada tema tem:
 *  - termos:   o que o bot pesquisa nas lojas para trazer ofertas desse tema;
 *  - palavras: palavras do título que mostram que a oferta é desse tema.
 */
export const TEMAS = {
  informatica: {
    nome: 'Informática',
    termos: ['notebook', 'mouse gamer', 'teclado mecanico', 'monitor', 'ssd', 'headset gamer'],
    palavras: ['notebook', 'laptop', 'mouse', 'teclado', 'monitor', 'ssd', 'hd externo', 'pendrive', 'pen drive', 'memoria ram', 'placa de video', 'processador', 'webcam', 'headset', 'roteador', 'impressora', 'computador', 'pc gamer', 'gabinete', 'hub usb', 'cabo hdmi', 'mousepad', 'cartao de memoria', 'cadeira gamer', 'microfone'],
  },
  celulares: {
    nome: 'Celulares',
    termos: ['celular', 'smartphone', 'carregador turbo', 'capinha celular'],
    palavras: ['celular', 'smartphone', 'iphone', 'galaxy', 'xiaomi', 'redmi', 'poco', 'motorola', 'moto g', 'carregador', 'capinha', 'capa para celular', 'pelicula', 'power bank', 'cabo usb', 'suporte celular'],
  },
  eletronicos: {
    nome: 'Eletrônicos',
    termos: ['fone bluetooth', 'smartwatch', 'smart tv', 'caixa de som', 'tablet'],
    palavras: ['fone', 'earbuds', 'smartwatch', 'relogio inteligente', 'smart tv', 'televisao', 'caixa de som', 'soundbar', 'tablet', 'ipad', 'kindle', 'alexa', 'echo dot', 'chromecast', 'fire tv', 'camera', 'drone', 'projetor', 'lampada inteligente'],
  },
  games: {
    nome: 'Games',
    termos: ['video game', 'controle ps5', 'jogo nintendo switch'],
    palavras: ['playstation', 'ps4', 'ps5', 'xbox', 'nintendo', 'switch', 'video game', 'videogame', 'controle', 'joystick', 'jogo', 'game'],
  },
  casa: {
    nome: 'Casa e cozinha',
    termos: ['air fryer', 'cafeteira', 'jogo de panelas', 'aspirador', 'organizador'],
    palavras: ['air fryer', 'fritadeira', 'cafeteira', 'liquidificador', 'panela', 'frigideira', 'aspirador', 'ventilador', 'micro-ondas', 'microondas', 'geladeira', 'fogao', 'jogo de cama', 'lencol', 'toalha', 'travesseiro', 'edredom', 'organizador', 'luminaria', 'cortina', 'tapete', 'potes', 'garrafa termica', 'faqueiro', 'mixer', 'batedeira', 'sanduicheira', 'chaleira', 'umidificador'],
  },
  moda: {
    nome: 'Moda e roupas',
    termos: ['roupa feminina', 'camiseta masculina', 'vestido', 'calca jeans', 'tenis'],
    palavras: ['camiseta', 'camisa', 'blusa', 'vestido', 'saia', 'calca', 'bermuda', 'short', 'jaqueta', 'moletom', 'casaco', 'cueca', 'calcinha', 'sutia', 'pijama', 'meia', 'roupa', 'biquini', 'maio', 'tenis', 'sapato', 'sandalia', 'chinelo', 'bota', 'bolsa', 'mochila', 'carteira', 'oculos de sol', 'bone', 'cinto', 'relogio', 'colar', 'brinco', 'pulseira', 'anel'],
  },
  beleza: {
    nome: 'Beleza e perfumes',
    termos: ['perfume', 'maquiagem', 'skincare', 'secador de cabelo'],
    palavras: ['perfume', 'colonia', 'maquiagem', 'batom', 'base', 'rimel', 'skincare', 'hidratante', 'protetor solar', 'serum', 'shampoo', 'condicionador', 'secador', 'chapinha', 'prancha', 'barbeador', 'aparador', 'escova', 'creme', 'desodorante', 'esmalte'],
  },
  esportes: {
    nome: 'Esporte e saúde',
    termos: ['suplemento', 'whey protein', 'bicicleta', 'roupa academia'],
    palavras: ['whey', 'creatina', 'suplemento', 'vitamina', 'academia', 'halter', 'bicicleta', 'bike', 'esteira', 'colchonete', 'yoga', 'corrida', 'futebol', 'bola', 'camping', 'barraca', 'patinete'],
  },
  infantil: {
    nome: 'Bebês e brinquedos',
    termos: ['brinquedo', 'lego', 'fralda', 'carrinho de bebe'],
    palavras: ['brinquedo', 'lego', 'boneca', 'bebe', 'fralda', 'carrinho de bebe', 'mamadeira', 'chupeta', 'infantil', 'crianca', 'pelucia', 'quebra-cabeca', 'hot wheels'],
  },
  pet: {
    nome: 'Pet',
    termos: ['racao', 'brinquedo para cachorro', 'arranhador gato'],
    palavras: ['pet', 'cachorro', 'gato', 'racao', 'coleira', 'caminha', 'arranhador', 'areia para gato', 'petisco', 'aquario'],
  },
  ferramentas: {
    nome: 'Ferramentas',
    termos: ['ferramentas', 'furadeira', 'parafusadeira'],
    palavras: ['ferramenta', 'furadeira', 'parafusadeira', 'chave de fenda', 'alicate', 'martelo', 'serra', 'esmerilhadeira', 'lixadeira', 'trena', 'kit de chaves', 'maleta', 'compressor', 'lavadora de alta pressao', 'wap'],
  },
  automotivo: {
    nome: 'Automotivo',
    termos: ['acessorios para carro', 'som automotivo', 'capacete'],
    palavras: ['carro', 'automotivo', 'veicular', 'pneu', 'capacete', 'moto', 'multimidia', 'camera de re', 'calibrador', 'aspirador automotivo', 'tapete automotivo'],
  },
  livros: {
    nome: 'Livros e papelaria',
    termos: ['livro', 'caderno', 'caneta'],
    palavras: ['livro', 'box', 'caderno', 'caneta', 'lapis', 'agenda', 'planner', 'marca texto', 'papelaria', 'mangá', 'manga', 'hq'],
  },
};

/** Minúsculo, sem acento: "Calça Jeans" → "calca jeans". */
export const normalizar = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** A palavra aparece no texto como palavra inteira (ou começo de palavra: "camiseta" pega "camisetas"). */
function contem(texto, palavra) {
  const p = normalizar(palavra);
  if (!p) return false;
  return ` ${texto} `.includes(` ${p}`);
}

/** Quais temas combinam com a oferta (pelo título e pelo termo que achou a oferta). */
export function temasDaOferta(oferta) {
  const titulo = normalizar(oferta?.titulo);
  const termo = normalizar(oferta?.termo);
  return Object.entries(TEMAS)
    .filter(([, tema]) => (termo && tema.termos.some((t) => normalizar(t) === termo)) || tema.palavras.some((p) => contem(titulo, p)))
    .map(([chave]) => chave);
}

/** Loja da oferta: "shopee", "aliexpress", "mercadolivre"... (o começo do id). */
const lojaDaOferta = (oferta) => String(oferta?.id ?? '').split(':')[0];

/**
 * A oferta combina com o filtro do destino?
 * filtro = { temas: [], palavras: [], lojas: [], descontoMinimo: 0 }
 * Sem temas e sem palavras = recebe de tudo.
 */
export function combinaComDestino(oferta, filtro = {}) {
  const temas = filtro.temas ?? [];
  const palavras = filtro.palavras ?? [];
  const lojas = filtro.lojas ?? [];
  if (lojas.length && !lojas.includes(lojaDaOferta(oferta))) return false;
  if (Number(filtro.descontoMinimo) > 0 && (oferta?.desconto ?? 0) < Number(filtro.descontoMinimo)) return false;
  if (!temas.length && !palavras.length) return true;
  const titulo = normalizar(oferta?.titulo);
  if (palavras.some((p) => contem(titulo, p) || normalizar(oferta?.termo) === normalizar(p))) return true;
  const daOferta = temasDaOferta(oferta);
  return temas.some((t) => daOferta.includes(t));
}

/** O que pesquisar a mais para os destinos com tema: termos dos temas + palavras próprias. */
export function termosDosDestinos(filtros) {
  const termos = new Set();
  for (const f of filtros) {
    for (const t of f?.temas ?? []) for (const termo of TEMAS[t]?.termos ?? []) termos.add(termo);
    for (const p of f?.palavras ?? []) termos.add(String(p).trim());
  }
  return [...termos].filter(Boolean);
}

/** Pega `quantos` termos da lista, girando a cada rodada. */
export function girar(lista, rodada, quantos) {
  if (!lista.length) return [];
  const saida = [];
  for (let i = 0; i < Math.min(quantos, lista.length); i++) saida.push(lista[(rodada * quantos + i) % lista.length]);
  return saida;
}

/** Lista para o painel: [{ chave, nome }]. */
export const listaDeTemas = () => Object.entries(TEMAS).map(([chave, t]) => ({ chave, nome: t.nome }));
