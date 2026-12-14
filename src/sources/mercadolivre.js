import { config } from '../config.js';

/**
 * Mercado Livre (EXPERIMENTAL).
 *
 * Usa a API pública de busca com um token de acesso de um app seu
 * (https://developers.mercadolivre.com.br). O ML não tem API oficial para gerar
 * link de afiliado: os links normalmente são criados no painel de afiliados.
 * Aqui, se você definir MERCADOLIVRE_TAG_AFILIADO, ela é adicionada ao link
 * como parâmetro. Confira no painel de afiliados do ML qual é o formato correto
 * para a sua conta antes de confiar nas comissões.
 */
export const nome = 'mercadolivre';

const BUSCA = 'https://api.mercadolibre.com/sites/MLB/search';

function linkComTag(link) {
  if (!config.mercadoLivre.tagAfiliado) return link;
  const url = new URL(link);
  url.searchParams.set('matt_tool', config.mercadoLivre.tagAfiliado);
  return url.toString();
}

async function buscarPorPalavra(palavra) {
  const url = `${BUSCA}?q=${encodeURIComponent(palavra)}&limit=30`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${config.mercadoLivre.accessToken}` },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();

  return (json.results ?? [])
    .filter((p) => p.original_price && p.original_price > p.price)
    .map((p) => {
      const i = p.installments;
      return {
        id: `ml:${p.id}`,
        loja: p.official_store_id ? 'Loja Oficial do ML' : 'Mercado Livre',
        titulo: p.title,
        marca: p.attributes?.find((a) => a.id === 'BRAND')?.value_name,
        preco: p.price,
        precoOriginal: p.original_price,
        desconto: Math.round((1 - p.price / p.original_price) * 100),
        parcelas: i?.quantity > 1 ? { quantidade: i.quantity, valor: i.amount, semJuros: i.rate === 0 } : undefined,
        freteGratis: Boolean(p.shipping?.free_shipping),
        full: p.shipping?.logistic_type === 'fulfillment',
        lojaOficial: Boolean(p.official_store_id),
        link: linkComTag(p.permalink),
        imagem: p.thumbnail,
      };
    });
}

export async function buscarOfertas() {
  if (!config.mercadoLivre.accessToken) {
    console.warn('[mercadolivre] MERCADOLIVRE_ACCESS_TOKEN não configurado, pulando.');
    return [];
  }
  const resultados = [];
  for (const palavra of config.palavrasChave) {
    try {
      resultados.push(...(await buscarPorPalavra(palavra)));
    } catch (erro) {
      console.error(`[mercadolivre] erro buscando "${palavra}":`, erro.message);
    }
  }
  return resultados;
}
