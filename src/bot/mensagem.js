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
  'PREÇÃO {PARCELADO} NESSA {MARCA}',
  'PREÇÃO NESSA {MARCA}',
  '{MARCA} COM DESCONTÃO 😱',
  'BAIXOU DEMAIS ESSA {MARCA}',
  'OLHA O PREÇO DESSA {MARCA} 👀',
  '{MARCA} NO PRECINHO',
  '{MARCA} EM {PARCELAS}',
  'DESCONTÃO DE {DESCONTO}% 🔥',
  '{DESCONTO}% OFF, CORRE! 🏃',
  'PARCELA EM {PARCELAS} 💳',
  'OFERTA IMPERDÍVEL 🚨',
  'CORRE QUE TÁ BARATO',
  'ACHADINHO DO DIA 👀',
  'PROMOÇÃO RELÂMPAGO ⚡',
  'PREÇO DE BLACK FRIDAY',
  'MENOR PREÇO QUE JÁ VI',
  'ESSE VALE A PENA 💯',
  'APROVEITA ANTES QUE ACABE ⏳',
  'BARATO DEMAIS PRA DEIXAR PASSAR',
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

/** Escolhe a chamada: só as que dá para preencher, e sempre a mesma para a mesma oferta. */
export function escolherChamada(oferta, chamadas = CHAMADAS_PADRAO) {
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
    .map((modelo) => ({ texto: preencher(modelo), especifica: /\{/.test(modelo) }))
    .filter((c) => c.texto);
  if (!possiveis.length) return '';
  // As que usam informação da oferta (marca, parcelas...) são mais legais: 2 em cada 3 vezes usa uma delas.
  const especificas = possiveis.filter((c) => c.especifica);
  const lista = especificas.length && sorteio(`${oferta.id}#`, 3) > 0 ? especificas : possiveis;
  return lista[sorteio(oferta.id, lista.length)].texto;
}

// Número "aleatório" mas fixo para cada oferta (assim a mensagem não muda se for gerada de novo).
function sorteio(texto, n) {
  // FNV-1a + mistura final: espalha bem até ids parecidos (ml:MLB1, ml:MLB2...)
  let h = 0x811c9dc5;
  for (const c of String(texto)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) % n;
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
  { campo: 'LOJA', nome: 'Loja', dica: 'ex.: Loja Oficial do ML' },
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
    CHAMADA: escolherChamada(oferta, chamadas?.length ? chamadas : CHAMADAS_PADRAO),
    TITULO: oferta.titulo ?? '',
    PRECO: Number.isFinite(oferta.preco) ? reais(oferta.preco) : '',
    PRECO_DE: oferta.precoOriginal && oferta.precoOriginal > oferta.preco ? reais(oferta.precoOriginal) : '',
    PARCELAMENTO: p && p.quantidade > 1 && p.valor ? ` em até ${p.quantidade}x de ${reais(p.valor)}${p.semJuros ? ' sem juros' : ''}` : '',
    DESCONTO: oferta.desconto >= 1 ? String(Math.round(oferta.desconto)) : '',
    MARCA: oferta.marca ? String(oferta.marca).toUpperCase() : '',
    AVISOS: avisos.join('\n'),
    LINK: oferta.link ?? '',
    LOJA: oferta.loja ?? '',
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
