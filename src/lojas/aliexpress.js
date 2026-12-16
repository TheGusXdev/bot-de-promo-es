import crypto from 'node:crypto';
import { config } from '../config.js';
import { categoriaAleatoria } from '../bot/categorias.js';

/**
 * AliExpress: usa a API oficial de afiliados (AliExpress Open Platform).
 * Precisa de ALIEXPRESS_APP_KEY, ALIEXPRESS_APP_SECRET e ALIEXPRESS_TRACKING_ID.
 *
 * - App Key e App Secret: em https://openservice.aliexpress.com, depois que o
 *   app do tipo "Affiliates API" é aprovado.
 * - Tracking ID: em https://portals.aliexpress.com > Ad Center / Tracking ID.
 *
 * Com o tracking_id na busca, o campo "promotion_link" já vem como SEU link
 * de afiliado, então tudo é automático (igual à Shopee).
 */
export const nome = 'aliexpress';
export const titulo = 'AliExpress';

export function configurada() {
  const a = config.aliexpress;
  return Boolean(a.appKey && a.appSecret && a.trackingId);
}

const ENDPOINT = 'https://api-sg.aliexpress.com/sync';

/**
 * Assinatura da Open Platform: ordena os parâmetros pelo nome, junta tudo como
 * nome1valor1nome2valor2..., coloca o secret no começo e no fim e tira o MD5
 * em maiúsculas.
 */
export function assinar(parametros, secret) {
  const texto = Object.keys(parametros)
    .filter((k) => parametros[k] !== undefined && parametros[k] !== '')
    .sort()
    .map((k) => `${k}${parametros[k]}`)
    .join('');
  return crypto.createHash('md5').update(`${secret}${texto}${secret}`, 'utf8').digest('hex').toUpperCase();
}

async function chamar(metodo, extras) {
  const { appKey, appSecret } = config.aliexpress;
  const parametros = {
    app_key: appKey,
    method: metodo,
    sign_method: 'md5',
    timestamp: String(Date.now()),
    format: 'json',
    v: '2.0',
    ...extras,
  };
  for (const k of Object.keys(parametros)) if (parametros[k] === undefined || parametros[k] === '') delete parametros[k];
  parametros.sign = assinar(parametros, appSecret);

  const resp = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: new URLSearchParams(parametros).toString(),
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) throw new Error(`AliExpress respondeu HTTP ${resp.status}`);
  const json = await resp.json();
  if (json.error_response) {
    const e = json.error_response;
    if (/sign|appkey|app_key|IncompleteSignature|InvalidApiPath|InvalidAppKey/i.test(`${e.code} ${e.msg}`)) {
      throw new Error(`AliExpress recusou as chaves (${e.msg || e.code}). Confira o App Key e o App Secret.`);
    }
    throw new Error(`AliExpress: ${e.msg || e.code}`);
  }
  // A resposta vem dentro de "<metodo com _ no lugar de .>_response"
  const corpo = json[`${metodo.replace(/\./g, '_')}_response`] ?? Object.values(json)[0];
  const r = corpo?.resp_result;
  if (r && Number(r.resp_code) !== 200) {
    // 405 = nenhum produto encontrado
    if (Number(r.resp_code) === 405) return { products: { product: [] } };
    throw new Error(`AliExpress: ${r.resp_msg || `código ${r.resp_code}`}`);
  }
  return r?.result ?? {};
}

const numero = (v) => {
  const n = Number(String(v ?? '').replace('%', '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export function montarOferta(p) {
  const preco = numero(p.target_sale_price || p.sale_price || p.app_sale_price);
  const original = numero(p.target_original_price || p.original_price);
  let desconto = numero(p.discount);
  if (!desconto && original > preco && preco > 0) desconto = Math.round((1 - preco / original) * 100);
  return {
    id: `aliexpress:${p.product_id}`,
    loja: p.shop_name ? `AliExpress · ${p.shop_name}` : 'AliExpress',
    titulo: p.product_title,
    preco,
    precoOriginal: original > preco ? original : undefined,
    desconto,
    link: p.promotion_link || p.product_detail_url,
    urlProduto: p.product_detail_url || (p.product_id ? `https://www.aliexpress.com/item/${p.product_id}.html` : undefined),
    imagem: p.product_main_image_url,
    vendidos: Number(p.lastest_volume) || 0,
    // evaluate_rate vem em %, ex. "96.5%": vira nota de 0 a 5
    nota: p.evaluate_rate ? Math.round((numero(p.evaluate_rate) / 20) * 10) / 10 : 0,
  };
}

// Alguns apps só têm a Affiliates API padrão: "hotproduct.query" (destaques) é
// da API avançada e responde "App does not have permission to access this api".
// Nesses casos a busca sem palavra usa a busca normal com uma categoria popular.
let semDestaques = false;
const semPermissao = (e) => /permission|InsufficientPermission|not have.*access/i.test(e?.message ?? '');

export async function buscarPorPalavra(palavra) {
  if (!configurada()) throw new Error('Preencha o App Key, o App Secret e o Tracking ID do AliExpress.');
  if (!palavra && !semDestaques) {
    try {
      return await consultar('aliexpress.affiliate.hotproduct.query');
    } catch (e) {
      if (!semPermissao(e)) throw e;
      semDestaques = true; // não tenta de novo até reabrir o app
    }
  }
  return consultar('aliexpress.affiliate.product.query', palavra || categoriaAleatoria());
}

async function consultar(metodo, palavra) {
  const result = await chamar(metodo, {
    keywords: palavra || undefined,
    tracking_id: config.aliexpress.trackingId,
    target_currency: 'BRL',
    target_language: 'PT',
    ship_to_country: 'BR',
    sort: 'LAST_VOLUME_DESC',
    page_no: '1',
    page_size: '50',
    fields:
      'product_id,product_title,product_main_image_url,target_sale_price,target_original_price,discount,promotion_link,product_detail_url,lastest_volume,evaluate_rate,shop_name',
  });
  const lista = result?.products?.product ?? [];
  const ofertas = (Array.isArray(lista) ? lista : [lista]).filter((p) => p?.product_id).map(montarOferta);
  return encurtarLinks(ofertas);
}

/**
 * Troca o link enorme da busca por um link curto de afiliado (s.click.aliexpress.com/e/...),
 * usando a API padrão de afiliados (link.generate). Se não der, fica o link longo (também comissiona).
 */
export async function encurtarLinks(ofertas) {
  const comUrl = ofertas.filter((o) => o.urlProduto);
  for (let i = 0; i < comUrl.length; i += 20) {
    const grupo = comUrl.slice(i, i + 20);
    try {
      const r = await chamar('aliexpress.affiliate.link.generate', {
        promotion_link_type: '0',
        source_values: grupo.map((o) => o.urlProduto).join(','),
        tracking_id: config.aliexpress.trackingId,
      });
      let links = r?.promotion_links?.promotion_link ?? r?.promotion_links ?? [];
      if (!Array.isArray(links)) links = [links];
      const porUrl = new Map(links.filter((l) => l?.promotion_link).map((l) => [String(l.source_value), l.promotion_link]));
      for (const o of grupo) if (porUrl.has(o.urlProduto)) o.link = porUrl.get(o.urlProduto);
    } catch {
      return ofertas; // sem link curto agora: segue com os longos
    }
  }
  return ofertas;
}
