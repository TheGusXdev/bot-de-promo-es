import crypto from 'node:crypto';
import { config } from '../config.js';

/**
 * Shopee: usa a Open API do programa de afiliados (GraphQL).
 * Precisa de SHOPEE_APP_ID e SHOPEE_SECRET, que aparecem no painel
 * https://affiliate.shopee.com.br depois que sua conta de afiliado é aprovada.
 *
 * A vantagem: o campo "offerLink" já vem como SEU link de afiliado,
 * então cada venda feita pelo canal gera comissão.
 *
 * Documentação: no painel de afiliado, menu "Open API".
 */
export const nome = 'shopee';

const ENDPOINT = 'https://open-api.affiliate.shopee.com.br/graphql';

const QUERY = `query Ofertas($keyword: String, $limit: Int, $page: Int) {
  productOfferV2(keyword: $keyword, sortType: 2, limit: $limit, page: $page) {
    nodes {
      itemId
      productName
      priceMin
      priceDiscountRate
      offerLink
      imageUrl
      shopName
      shopType
      sales
      ratingStar
    }
  }
}`;

// Assinatura exigida pela Shopee: SHA256(AppId + Timestamp + Payload + Secret)
function cabecalhoAutorizacao(payload) {
  const { appId, secret } = config.shopee;
  const timestamp = Math.floor(Date.now() / 1000);
  const assinatura = crypto
    .createHash('sha256')
    .update(`${appId}${timestamp}${payload}${secret}`)
    .digest('hex');
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${assinatura}`;
}

async function buscarPorPalavra(palavra) {
  const payload = JSON.stringify({ query: QUERY, variables: { keyword: palavra, limit: 20, page: 1 } });
  const resp = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: cabecalhoAutorizacao(payload) },
    body: payload,
  });
  const json = await resp.json();
  if (json.errors?.length) throw new Error(`Shopee: ${json.errors[0].message}`);

  return (json.data?.productOfferV2?.nodes ?? []).map((p) => {
    const preco = Number(p.priceMin);
    const desconto = Number(p.priceDiscountRate) || 0;
    return {
      id: `shopee:${p.itemId}`,
      loja: p.shopName ? `Shopee · ${p.shopName}` : 'Shopee',
      titulo: p.productName,
      preco,
      // A API não devolve o preço "de"; calculamos a partir do desconto.
      precoOriginal: desconto > 0 && desconto < 100 ? preco / (1 - desconto / 100) : undefined,
      desconto,
      link: p.offerLink,
      imagem: p.imageUrl,
      // shopType: 1 = Shopee Mall (loja oficial)
      mall: Array.isArray(p.shopType) && p.shopType.includes(1),
      vendidos: Number(p.sales) || 0,
      nota: Number(p.ratingStar) || 0,
    };
  });
}

export async function buscarOfertas() {
  if (!config.shopee.appId || !config.shopee.secret) {
    console.warn('[shopee] SHOPEE_APP_ID/SHOPEE_SECRET não configurados, pulando.');
    return [];
  }
  const resultados = [];
  for (const palavra of config.palavrasChave) {
    try {
      resultados.push(...(await buscarPorPalavra(palavra)));
    } catch (erro) {
      console.error(`[shopee] erro buscando "${palavra}":`, erro.message);
    }
  }
  return resultados;
}
