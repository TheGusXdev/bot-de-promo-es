const reais = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Chamadas que abrem a mensagem. O bot escolhe uma diferente para cada oferta.
 * Você pode trocar a lista no painel (Configurações > Mensagens).
 *
 * Marcadores (a chamada só é usada se a oferta tiver a informação):
 *   {MARCA}      marca do produto, ex.: WAP
 *   {DESCONTO}   % de desconto, ex.: 48
 *   {PARCELADO}  vira "PARCELADO" (só quando dá para parcelar sem juros)
 *   {PARCELAS}   ex.: "8X SEM JUROS"
 */
export const CHAMADAS_PADRAO = [
  // Com a marca
  'PREÇÃO {PARCELADO} NESSA {MARCA}',
  'PREÇÃO NESSA {MARCA}',
  '{MARCA} COM DESCONTÃO 😱',
  'BAIXOU DEMAIS ESSA {MARCA}',
  'OLHA O PREÇO DESSA {MARCA} 👀',
  '{MARCA} NO PRECINHO',
  '{MARCA} EM {PARCELAS}',
  'A {MARCA} TÁ DE BRINCADEIRA 🤡',
  'QUEM AMA {MARCA} VAI SURTAR 😍',
  '{MARCA} BARATINHA, NÃO É MIRAGEM 🏜️',
  'ALGUÉM SEGURA ESSA {MARCA} 🫣',
  '{MARCA} COM PREÇO DE AMIGO 🤝',
  // Com o desconto
  'DESCONTÃO DE {DESCONTO}% 🔥',
  '{DESCONTO}% OFF, CORRE! 🏃',
  '{DESCONTO}% MAIS BARATO, É SÉRIO 😳',
  'CAIU {DESCONTO}%, E NÃO FOI EU 🫠',
  'TIRARAM {DESCONTO}% DO PREÇO 🤯',
  '{DESCONTO}% OFF? PODE PEGAR SEM CULPA 😌',
  // Parcelado
  'PARCELA EM {PARCELAS} 💳',
  'CABE NO BOLSO: {PARCELAS} 💸',
  'DÁ PRA PAGAR EM {PARCELAS} 😉',
  // Gerais
  'OFERTA IMPERDÍVEL 🚨',
  'CORRE QUE TÁ BARATO',
  'ACHADINHO DO DIA 👀',
  'PROMOÇÃO RELÂMPAGO ⚡',
  'PREÇO DE BLACK FRIDAY',
  'MENOR PREÇO QUE JÁ VI',
  'ESSE VALE A PENA 💯',
  'APROVEITA ANTES QUE ACABE ⏳',
  'BARATO DEMAIS PRA DEIXAR PASSAR',
  'SEU CARTÃO VAI GOSTAR DESSA 💳',
  'O ESTAGIÁRIO ERROU O PREÇO? 😂',
  'ISSO AQUI É PROMOÇÃO OU PRESENTE? 🎁',
  'ACHEI E VIM CORRENDO TE CONTAR 🏃‍♂️',
  'NÃO CONTA PRA NINGUÉM 🤫',
  'PREÇO TÃO BAIXO QUE DÁ ATÉ MEDO 👻',
  'ALERTA DE PRECINHO 🚨',
  'TÁ BARATO, TÁ? 🤑',
  'CUPIDO DAS PROMOÇÕES ATACOU 💘',
  'SE PISCAR, PERDE 👁️',
  'OFERTA FRESQUINHA SAINDO DO FORNO 🍞',
  'ISSO NÃO É UM TREINAMENTO 🚨',
  'ACHADO DE OURO 🏆',
  'COMPRINHA SEM CULPA 😇',
  'PROMO BOA ASSIM É RARO 🦄',
  'MEU DEUS, OLHA ISSO 😱',
  'TÁ LIBERADO GASTAR (POUCO) 💰',
  'PREÇO CAMARADA 🤙',
];

/** A lista padrão das versões antigas (para atualizar quem nunca escreveu uma chamada própria). */
export const CHAMADAS_ANTIGAS = [
  'PREÇÃO {PARCELADO} NESSA {MARCA}', 'PREÇÃO NESSA {MARCA}', '{MARCA} COM DESCONTÃO 😱',
  'BAIXOU DEMAIS ESSA {MARCA}', 'OLHA O PREÇO DESSA {MARCA} 👀', '{MARCA} NO PRECINHO',
  '{MARCA} EM {PARCELAS}', 'DESCONTÃO DE {DESCONTO}% 🔥', '{DESCONTO}% OFF, CORRE! 🏃',
  'PARCELA EM {PARCELAS} 💳', 'OFERTA IMPERDÍVEL 🚨', 'CORRE QUE TÁ BARATO', 'ACHADINHO DO DIA 👀',
  'PROMOÇÃO RELÂMPAGO ⚡', 'PREÇO DE BLACK FRIDAY', 'MENOR PREÇO QUE JÁ VI', 'ESSE VALE A PENA 💯',
  'APROVEITA ANTES QUE ACABE ⏳', 'BARATO DEMAIS PRA DEIXAR PASSAR',
];

function valoresDaOferta(oferta) {
  const p = oferta.parcelas;
  const semJuros = p && p.quantidade > 1 && p.semJuros;
  return {
    MARCA: oferta.marca ? String(oferta.marca).toUpperCase() : null,
    DESCONTO: oferta.desconto >= 1 ? String(Math.round(oferta.desconto)) : null,
    PARCELADO: semJuros ? 'PARCELADO' : null,
    PARCELAS: semJuros ? `${p.quantidade}X SEM JUROS` : null,
  };
}

// Chamadas usadas por último: o sorteio evita repetir as mesmas em seguida.
const recentes = [];

/** Sorteia a chamada entre as que dá para preencher, evitando as usadas há pouco. */
export function escolherChamada(oferta, chamadas = CHAMADAS_PADRAO, aleatorio = Math.random) {
  const valores = valoresDaOferta(oferta);
  const preencher = (modelo) => {
    let ok = true;
    const texto = modelo.replace(/\{(\w+)\}/g, (_, chave) => {
      const v = valores[chave.toUpperCase()];
      if (v == null) ok = false;
      return v ?? '';
    });
    return ok ? texto.replace(/\s+/g, ' ').trim() : null;
  };

  const possiveis = chamadas
    .map((modelo) => ({ modelo, texto: preencher(modelo), especifica: /\{/.test(modelo) }))
    .filter((c) => c.texto);
  if (!possiveis.length) return '';
  // Metade das vezes prefere uma que usa a informação da oferta (marca, desconto, parcelas).
  const especificas = possiveis.filter((c) => c.especifica);
  let lista = especificas.length && aleatorio() < 0.5 ? especificas : possiveis;
  // Não repete as últimas (até metade da lista).
  const novas = lista.filter((c) => !recentes.includes(c.modelo));
  if (novas.length) lista = novas;
  const escolhida = lista[Math.floor(aleatorio() * lista.length)];
  recentes.unshift(escolhida.modelo);
  recentes.length = Math.min(recentes.length, Math.max(1, Math.floor(chamadas.length / 2)));
  return escolhida.texto;
}

/** Sorteia e guarda na oferta uma chamada diferente da atual (botão 🔄). */
export function sortearChamada(oferta, chamadas) {
  const lista = chamadas?.length ? chamadas : CHAMADAS_PADRAO;
  let nova = escolherChamada(oferta, lista);
  for (let i = 0; i < 8 && nova === oferta.chamada; i++) nova = escolherChamada(oferta, lista);
  oferta.chamada = nova;
  return nova;
}

/**
 * Nome do produto mais curto: corta no primeiro separador (vírgula, traço, barra)
 * depois de um começo razoável, ou na última palavra que cabe.
 */
export function encurtarTitulo(titulo, max = 70) {
  let t = String(titulo ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max + 1).search(/(?<=.{25})\s*[,;|\/–—-]\s|\s\(/);
  if (corte > 0) return t.slice(0, corte).replace(/[\s,;|\/–—-]+$/, '');
  t = t.slice(0, max);
  return `${t.slice(0, t.lastIndexOf(' ') > 30 ? t.lastIndexOf(' ') : max).replace(/[\s,;|\/–—-]+$/, '')}...`;
}

/** Só o nome da plataforma: "AliExpress · Loja X" vira "AliExpress"; "Loja Oficial do ML" vira "Mercado Livre". */
export function nomeDaPlataforma(loja) {
  const t = String(loja ?? '').split(' · ')[0].trim();
  return /\bML\b|mercado ?livre/i.test(t) ? 'Mercado Livre' : t;
}

/**
 * Campos que podem ir nas linhas do modelo de mensagem.
 * Uma linha em que TODOS os campos ficam vazios some da mensagem
 * (ex.: "DE ~{PRECO_DE}~" quando não tem preço antigo).
 */
export const CAMPOS_MENSAGEM = [
  { campo: 'CHAMADA', nome: 'Chamada', dica: 'Frase sorteada da lista de chamadas' },
  { campo: 'TITULO', nome: 'Título', dica: 'Nome do produto' },
  { campo: 'PRECO', nome: 'Preço', dica: 'Preço com desconto, ex.: R$ 509,00' },
  { campo: 'PRECO_DE', nome: 'Preço antigo', dica: 'Preço antes do desconto (some se não tiver)' },
  { campo: 'PARCELAMENTO', nome: 'Parcelamento', dica: 'ex.: " em até 8x de R$ 63,63 sem juros"' },
  { campo: 'DESCONTO', nome: 'Desconto', dica: 'Só o número, ex.: 48 (escreva o % depois)' },
  { campo: 'MARCA', nome: 'Marca', dica: 'ex.: WAP' },
  { campo: 'AVISOS', nome: 'Selos e avisos', dica: 'Frete grátis, FULL, menor preço... uma por linha' },
  { campo: 'LINK', nome: 'Link', dica: 'Seu link de afiliado' },
  { campo: 'LOJA', nome: 'Loja', dica: 'Shopee, AliExpress ou Mercado Livre' },
];

/** O modelo que sempre existiu no PromoBotGT (não dá para apagar). */
export const LINHAS_PADRAO = [
  '*{CHAMADA}*',
  '',
  '✅ {TITULO}',
  '',
  'DE ~{PRECO_DE}~',
  '🔥*POR {PRECO}*{PARCELAMENTO} 🔥',
  '',
  '{AVISOS}',
  '',
  '🔗 {LINK}',
  '{LOJA}',
];

function camposDaOferta(oferta, { chamadas, rodape }) {
  const p = oferta.parcelas;
  const avisos = [...(oferta.avisos ?? [])];
  if (rodape) avisos.push(rodape);
  return {
    // Chamada já sorteada para esta oferta (fica a mesma até você trocar no 🔄)
    CHAMADA: oferta.chamada ?? escolherChamada(oferta, chamadas?.length ? chamadas : CHAMADAS_PADRAO),
    TITULO: encurtarTitulo(oferta.titulo),
    PRECO: Number.isFinite(oferta.preco) ? reais(oferta.preco) : '',
    PRECO_DE: oferta.precoOriginal && oferta.precoOriginal > oferta.preco ? reais(oferta.precoOriginal) : '',
    PARCELAMENTO: p && p.quantidade > 1 && p.valor ? ` em até ${p.quantidade}x de ${reais(p.valor)}${p.semJuros ? ' sem juros' : ''}` : '',
    DESCONTO: oferta.desconto >= 1 ? String(Math.round(oferta.desconto)) : '',
    MARCA: oferta.marca ? String(oferta.marca).toUpperCase() : '',
    AVISOS: avisos.join('\n'),
    LINK: oferta.link ?? '',
    LOJA: nomeDaPlataforma(oferta.loja),
  };
}

/**
 * Monta o texto da mensagem a partir das linhas do modelo. Exemplo com o padrão:
 *
 *   *PREÇÃO PARCELADO NESSA WAP*
 *
 *   ✅ Lavadora De Alta Pressão Wap Ousada Ultra 110V
 *
 *   DE ~R$ 978,00~
 *   🔥*POR R$ 509,00* em até 8x de R$ 63,63 sem juros 🔥
 *
 *   ⚠ Oferta exclusiva Meli+
 *
 *   🔗 https://...
 *   Loja Oficial do ML
 *
 * Regras: uma linha cujos campos ficaram todos vazios some; linhas em branco
 * repetidas viram uma só. O WhatsApp entende *negrito*, _itálico_ e ~riscado~.
 */
export function formatarMensagem(oferta, { chamadas, rodape, linhas } = {}) {
  const valores = camposDaOferta(oferta, { chamadas, rodape });
  const modelo = Array.isArray(linhas) && linhas.length ? linhas : LINHAS_PADRAO;
  const saida = [];
  for (const linha of modelo) {
    const campos = [...String(linha).matchAll(/\{(\w+)\}/g)].map((m) => m[1].toUpperCase()).filter((c) => c in valores);
    if (campos.length && campos.every((c) => !valores[c])) continue;
    const texto = String(linha).replace(/\{(\w+)\}/g, (inteiro, c) => (c.toUpperCase() in valores ? valores[c.toUpperCase()] : inteiro));
    saida.push(...texto.split('\n'));
  }
  // Sem linhas em branco repetidas, nem no começo ou no fim.
  const limpo = saida.filter((l, i) => l.trim() || (i > 0 && saida[i - 1].trim()));
  while (limpo.length && !limpo[0].trim()) limpo.shift();
  while (limpo.length && !limpo[limpo.length - 1].trim()) limpo.pop();
  return limpo.join('\n');
}
