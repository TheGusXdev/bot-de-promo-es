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
 * Monta o texto da mensagem que vai para o canal. Exemplo:
 *
 *   PREÇÃO PARCELADO NESSA WAP
 *
 *   ✅ Lavadora De Alta Pressão Wap Ousada Ultra 110V
 *
 *   DE R$ 978,00
 *   🔥POR R$ 509,00 em até 8x de R$ 63,63 sem juros 🔥
 *
 *   ⚠ Oferta exclusiva Meli+
 *
 *   🔗 https://...
 *   Loja Oficial do ML
 *
 * O WhatsApp entende *negrito*, _itálico_ e ~riscado~.
 */
export function formatarMensagem(oferta, { chamadas, rodape } = {}) {
  const linhas = [];

  const chamada = escolherChamada(oferta, chamadas?.length ? chamadas : CHAMADAS_PADRAO);
  if (chamada) linhas.push(`*${chamada}*`, '');

  linhas.push(`✅ ${oferta.titulo}`, '');

  if (oferta.precoOriginal && oferta.precoOriginal > oferta.preco) {
    linhas.push(`DE ~${reais(oferta.precoOriginal)}~`);
  }
  let por = `🔥*POR ${reais(oferta.preco)}*`;
  const p = oferta.parcelas;
  if (p && p.quantidade > 1 && p.valor) {
    por += ` em até ${p.quantidade}x de ${reais(p.valor)}${p.semJuros ? ' sem juros' : ''}`;
  }
  linhas.push(`${por} 🔥`);

  const avisos = [...(oferta.avisos ?? [])];
  if (rodape) avisos.push(rodape);
  if (avisos.length) linhas.push('', ...avisos);

  linhas.push('', `🔗 ${oferta.link}`);
  if (oferta.loja) linhas.push(oferta.loja);

  return linhas.join('\n');
}
