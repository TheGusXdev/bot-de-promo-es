import { config } from '../config.js';
import { categoriaAleatoria } from '../bot/categorias.js';
import { tokenAtual } from './mercadolivre-conta.js';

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
  return Boolean(config.mercadoLivre.accessToken || config.mercadoLivre.refreshToken);
}

const API = 'https://api.mercadolibre.com';

/** GET na API do ML com o token (renova e tenta de novo se ele tiver vencido). */
async function pegar(caminho, { renovou = false } = {}) {
  const token = await tokenAtual();
  const resp = await fetch(`${API}${caminho}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20000),
  });
  if (resp.status === 401 && !renovou && config.mercadoLivre.refreshToken) {
    await tokenAtual({ forcarRenovacao: true });
    return pegar(caminho, { renovou: true });
  }
  if (resp.status === 401) {
    throw new Error('Token do Mercado Livre inválido ou vencido. Na aba Lojas e afiliados, clique em "Conectar minha conta do ML" de novo.');
  }
  const erro = new Error(`Mercado Livre respondeu HTTP ${resp.status}`);
  erro.status = resp.status;
  if (!resp.ok) throw erro;
  return resp.json();
}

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

const atributo = (lista, id) => lista?.find((a) => a.id === id)?.value_name;

function montarOferta({ id, titulo, marca, preco, precoOriginal, parcelas, frete, lojaOficial, produto, imagem }) {
  return {
    id: `ml:${id}`,
    loja: lojaOficial ? 'Loja Oficial do ML' : 'Mercado Livre',
    titulo,
    marca,
    preco,
    precoOriginal,
    desconto: Math.round((1 - preco / precoOriginal) * 100),
    parcelas,
    freteGratis: Boolean(frete?.free_shipping),
    full: frete?.logistic_type === 'fulfillment',
    lojaOficial: Boolean(lojaOficial),
    // Modo fila: o link de afiliado é colado por você no painel antes de enviar.
    precisaLinkAfiliado: config.mercadoLivre.modo !== 'automatico',
    produto,
    link: config.mercadoLivre.modo === 'automatico' ? linkAfiliadoAutomatico(produto) : produto,
    imagem,
  };
}

/** Busca comum do ML (/sites/MLB/search). Desde 2025 o ML bloqueia (403) para muitos apps. */
async function buscaComum(palavra) {
  const json = await pegar(`/sites/MLB/search?q=${encodeURIComponent(palavra)}&limit=30`);
  return (json.results ?? [])
    .filter((p) => p.original_price && p.original_price > p.price)
    .map((p) => {
      const i = p.installments;
      return montarOferta({
        id: p.id,
        titulo: p.title,
        marca: atributo(p.attributes, 'BRAND'),
        preco: p.price,
        precoOriginal: p.original_price,
        parcelas: i?.quantity > 1 ? { quantidade: i.quantity, valor: i.amount, semJuros: i.rate === 0 } : undefined,
        frete: p.shipping,
        lojaOficial: p.official_store_id,
        produto: p.permalink,
        imagem: p.thumbnail,
      });
    });
}

/** Plano B: busca no catálogo (/products/search) e pega o anúncio com desconto de cada produto. */
async function buscaCatalogo(palavra) {
  const json = await pegar(`/products/search?status=active&site_id=MLB&q=${encodeURIComponent(palavra)}&limit=12`);
  const ofertas = [];
  for (const produto of json.results ?? []) {
    let anuncios;
    try {
      anuncios = await pegar(`/products/${produto.id}/items?discount=5-100&limit=10`);
    } catch {
      continue; // produto sem anúncio ativo com desconto
    }
    const melhor = (anuncios.results ?? [])
      .filter((a) => a.original_price && a.original_price > a.price)
      .sort((a, b) => a.price - b.price)[0];
    if (!melhor) continue;
    ofertas.push(
      montarOferta({
        id: melhor.item_id,
        titulo: produto.name,
        marca: atributo(produto.attributes, 'BRAND'),
        preco: melhor.price,
        precoOriginal: melhor.original_price,
        frete: melhor.shipping,
        lojaOficial: melhor.official_store_id,
        produto: `https://www.mercadolivre.com.br/p/${produto.id}`,
        imagem: produto.pictures?.[0]?.url,
      }),
    );
  }
  return ofertas;
}

export async function buscarPorPalavra(palavra) {
  // O ML não tem "destaques" sem palavra: usa uma categoria popular qualquer.
  if (!palavra) palavra = categoriaAleatoria();
  if (!configurada()) throw new Error('Conecte sua conta do Mercado Livre (ou cole um access token).');
  try {
    return await buscaComum(palavra);
  } catch (erro) {
    if (erro.status !== 403) throw erro;
    // Busca comum bloqueada para o app: usa o catálogo
    try {
      return await buscaCatalogo(palavra);
    } catch (erro2) {
      if (erro2.status === 403) {
        throw new Error('O Mercado Livre bloqueou a busca para o seu app (HTTP 403), tanto na busca comum quanto no catálogo. Me mande um print que a gente vê outro caminho.');
      }
      throw erro2;
    }
  }
}
