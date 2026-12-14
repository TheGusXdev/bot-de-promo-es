import { config } from '../config.js';

/**
 * Mercado Livre.
 *
 * Busca ofertas pela API pública (precisa de um access token de um app seu em
 * https://developers.mercadolivre.com.br).
 *
 * O ML NÃO tem API para gerar link de afiliado. Por isso há dois modos:
 * - "fila" (padrão): a oferta vai para a "Fila do ML" no painel. Você gera o link no
 *   Gerador de links do ML (mercadolivre.com/sec/...), cola e aprova. 100% garantido.
 * - "automatico": o bot coloca no link os mesmos parâmetros que os links do Gerador
 *   usam (matt_word = seu usuário de afiliado, matt_tool = número da ferramenta).
 *   Funciona sem você fazer nada, mas não é oficial: confira no painel de afiliados
 *   se os cliques estão sendo contados antes de confiar só nele.
 */
export const nome = 'mercadolivre';
export const titulo = 'Mercado Livre';

export function configurada() {
  return Boolean(config.mercadoLivre.accessToken);
}

const BUSCA = 'https://api.mercadolibre.com/sites/MLB/search';

/** Link com os parâmetros de afiliado (modo automático). */
export function linkAfiliadoAutomatico(link) {
  const { mattWord, mattTool } = config.mercadoLivre;
  if (!mattWord && !mattTool) return link;
  const url = new URL(link);
  if (mattWord) url.searchParams.set('matt_word', mattWord);
  if (mattTool) url.searchParams.set('matt_tool', mattTool);
  return url.toString();
}

/** Aceita só links do Mercado Livre (ex.: https://mercadolivre.com/sec/abc123). */
export function validarLinkAfiliado(texto) {
  let url;
  try {
    url = new URL(String(texto).trim());
  } catch {
    throw new Error('Cole o link completo, começando com https://');
  }
  if (!/^https?:$/.test(url.protocol) || !/(^|\.)mercadoli(vre|bre)\.com(\.br)?$/.test(url.hostname)) {
    throw new Error('Esse link não é do Mercado Livre. Use o link do Gerador de links (mercadolivre.com/sec/...).');
  }
  return url.toString();
}

export async function buscarPorPalavra(palavra) {
  if (!configurada()) throw new Error('Preencha o access token do Mercado Livre.');
  const url = `${BUSCA}?q=${encodeURIComponent(palavra)}&limit=30`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${config.mercadoLivre.accessToken}` },
    signal: AbortSignal.timeout(20000),
  });
  if (resp.status === 401) throw new Error('Token do Mercado Livre inválido ou vencido (ele vence a cada ~6 h). Gere outro.');
  if (resp.status === 403) throw new Error('O Mercado Livre recusou a busca (HTTP 403). Confira se o seu app tem permissão de leitura.');
  if (!resp.ok) throw new Error(`Mercado Livre respondeu HTTP ${resp.status}`);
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
        // Modo fila: o link de afiliado é colado por você no painel antes de enviar.
        precisaLinkAfiliado: config.mercadoLivre.modo !== 'automatico',
        produto: p.permalink,
        link: config.mercadoLivre.modo === 'automatico' ? linkAfiliadoAutomatico(p.permalink) : p.permalink,
        imagem: p.thumbnail,
      };
    });
}
