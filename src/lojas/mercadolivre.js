import { config } from '../config.js';
import { categoriaAleatoria } from '../bot/categorias.js';
import { tokenAtual, tokenDoApp } from './mercadolivre-conta.js';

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
  // 403 com o token da conta: tenta de novo com o token do app (às vezes ele é liberado).
  if (resp.status === 403) {
    const doApp = await tokenDoApp().catch(() => '');
    if (doApp && doApp !== token) {
      const outra = await fetch(`${API}${caminho}`, { headers: { Authorization: `Bearer ${doApp}` }, signal: AbortSignal.timeout(20000) });
      if (outra.ok) return outra.json();
    }
  }
  if (!resp.ok) {
    // Guarda o motivo que o ML mandou (ex.: "access_denied", "Invalid scopes"), para mostrar no painel.
    const corpo = await resp.json().catch(() => ({}));
    const motivo = [corpo.error, corpo.message].filter(Boolean).join(': ');
    const erro = new Error(`Mercado Livre respondeu HTTP ${resp.status}${motivo ? ` (${motivo})` : ''}`);
    erro.status = resp.status;
    erro.detalhe = `${caminho.split('?')[0].replace(/ML[A-Z]-?[A-Z0-9]+/g, '{id}')} → HTTP ${resp.status}${motivo ? ` ${motivo}` : ''}`;
    throw erro;
  }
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

/** Oferta da busca comum (ou do multiget de anúncios) com o preço "de" já descoberto. */
function ofertaDoAnuncio(p, precoOriginal) {
  const i = p.installments;
  return montarOferta({
    id: p.id,
    titulo: p.title,
    marca: atributo(p.attributes, 'BRAND'),
    preco: p.price,
    precoOriginal,
    parcelas: i?.quantity > 1 ? { quantidade: i.quantity, valor: i.amount, semJuros: i.rate === 0 } : undefined,
    frete: p.shipping,
    lojaOficial: p.official_store_id,
    produto: p.permalink,
    imagem: (p.thumbnail || '').replace(/^http:/, 'https:').replace(/-I\.(jpg|webp)$/, '-O.$1'),
  });
}

/**
 * Preço "de" de anúncios que vieram da busca sem ele. Hoje o ML muitas vezes não
 * manda o original_price na busca: pergunta o preço de cada um (/items/{id}/sale_price,
 * que traz o regular_amount = preço sem a promoção).
 */
async function precosOriginais(ids) {
  const mapa = new Map();
  await Promise.all(ids.map(async (id) => {
    try {
      const sp = await pegar(`/items/${id}/sale_price?context=channel_marketplace`);
      if (sp?.regular_amount && sp.amount && sp.regular_amount > sp.amount) mapa.set(id, { de: sp.regular_amount, por: sp.amount });
    } catch {
      /* sem preço promocional: fica de fora */
    }
  }));
  return mapa;
}

/** Busca comum do ML (/sites/MLB/search). Desde 2025 o ML bloqueia (403) para alguns apps. */
async function buscaComum(palavra, diag) {
  const json = await pegar(`/sites/MLB/search?q=${encodeURIComponent(palavra)}&limit=30`);
  const resultados = json.results ?? [];
  diag.encontrados = resultados.length;
  const ofertas = resultados.filter((p) => p.original_price && p.original_price > p.price).map((p) => ofertaDoAnuncio(p, p.original_price));
  // Veio produto, mas sem o preço "de": descobre o preço sem promoção dos primeiros.
  const semPreco = resultados.filter((p) => !p.original_price).slice(0, 15);
  if (semPreco.length) {
    const precos = await precosOriginais(semPreco.map((p) => p.id));
    for (const p of semPreco) {
      const pr = precos.get(p.id);
      if (pr) ofertas.push(ofertaDoAnuncio({ ...p, price: pr.por }, pr.de));
    }
  }
  diag.comDesconto = ofertas.length;
  return ofertas;
}

/** Preço "de" e "por" de um anúncio pelo sale_price (null se não estiver em promoção). */
async function promocaoDoAnuncio(id, diag) {
  try {
    const sp = await pegar(`/items/${id}/sale_price?context=channel_marketplace`);
    return sp?.regular_amount && sp.amount && sp.regular_amount > sp.amount ? { de: sp.regular_amount, por: sp.amount } : null;
  } catch (erro) {
    diag.erros.add(erro.detalhe ?? `preço: ${erro.message}`);
    return null;
  }
}

/**
 * Plano B: busca no catálogo (/products/search). Para cada produto, procura um anúncio
 * em promoção: pela lista de anúncios do produto, pelo "buy box" (o anúncio principal)
 * e, se o preço "de" não vier, pelo sale_price.
 */
async function buscaCatalogo(palavra, diag) {
  const json = await pegar(`/products/search?status=active&site_id=MLB&q=${encodeURIComponent(palavra)}&limit=15`);
  const produtos = json.results ?? [];
  diag.catalogo = produtos.length;
  diag.anuncios = 0;
  const ofertas = [];
  await Promise.all(produtos.map(async (produto) => {
    let candidatos = [];
    try {
      const anuncios = await pegar(`/products/${produto.id}/items?limit=10`);
      candidatos = (anuncios.results ?? []).map((a) => ({ id: a.item_id, preco: a.price, de: a.original_price, frete: a.shipping, loja: a.official_store_id }));
    } catch (erro) {
      diag.erros.add(erro.detalhe ?? `anúncios: ${erro.message}`);
    }
    if (!candidatos.length) {
      // Sem a lista de anúncios: usa o anúncio principal do produto (buy box).
      try {
        const detalhe = produto.buy_box_winner ? produto : await pegar(`/products/${produto.id}`);
        const b = detalhe.buy_box_winner;
        if (b?.item_id) candidatos = [{ id: b.item_id, preco: b.price, de: b.original_price, frete: b.shipping, loja: b.official_store_id }];
        if (!produto.pictures && detalhe.pictures) produto.pictures = detalhe.pictures;
      } catch (erro) {
        diag.erros.add(erro.detalhe ?? `produto: ${erro.message}`);
      }
    }
    diag.anuncios += candidatos.length;
    let melhor = candidatos.filter((c) => c.de && c.de > c.preco).sort((a, b) => a.preco - b.preco)[0];
    if (!melhor && candidatos.length) {
      const maisBarato = [...candidatos].sort((a, b) => a.preco - b.preco)[0];
      const promo = await promocaoDoAnuncio(maisBarato.id, diag);
      if (promo) melhor = { ...maisBarato, preco: promo.por, de: promo.de };
    }
    if (!melhor) return;
    ofertas.push(
      montarOferta({
        id: melhor.id,
        titulo: produto.name,
        marca: atributo(produto.attributes, 'BRAND'),
        preco: melhor.preco,
        precoOriginal: melhor.de,
        frete: melhor.frete,
        lojaOficial: melhor.loja,
        produto: `https://www.mercadolivre.com.br/p/${produto.id}`,
        imagem: produto.pictures?.[0]?.url,
      }),
    );
  }));
  return ofertas;
}

/**
 * Busca ofertas com desconto. Tenta a busca comum e, se ela for bloqueada ou não
 * trouxer nada com desconto, o catálogo. Quando não acha nada, a lista vem com
 * `aviso` explicando o porquê (o painel mostra no teste da loja).
 */
export async function buscarPorPalavra(palavra) {
  // O ML não tem "destaques" sem palavra: usa uma categoria popular qualquer.
  if (!palavra) palavra = categoriaAleatoria();
  if (!configurada()) throw new Error('Conecte sua conta do Mercado Livre (ou cole um access token).');
  const diag = { encontrados: 0, comDesconto: 0, catalogo: 0, anuncios: 0, erros: new Set() };
  let bloqueado = false;
  let ofertas = [];
  try {
    ofertas = await buscaComum(palavra, diag);
  } catch (erro) {
    if (erro.status !== 403) throw erro;
    bloqueado = true;
    diag.erroBusca = erro.detalhe;
  }
  if (!ofertas.length) {
    try {
      ofertas = await buscaCatalogo(palavra, diag);
    } catch (erro2) {
      if (erro2.status === 403 && bloqueado) {
        throw new Error(`O Mercado Livre bloqueou a busca para o seu app (HTTP 403), tanto na busca comum quanto no catálogo (${[diag.erroBusca, erro2.detalhe].filter(Boolean).join('; ')}).`
          + ' No app do ML (developers.mercadolivre.com.br), confira se ele está ativo e com os escopos read e offline_access, e conecte a conta de novo.');
      }
      if (!bloqueado) diag.erroCatalogo = erro2.message;
      else throw erro2;
    }
  }
  if (!ofertas.length) {
    ofertas.aviso = bloqueado
      ? `A busca comum do ML está bloqueada para o seu app (${diag.erroBusca ?? 'HTTP 403'}). No catálogo, "${palavra}" trouxe ${diag.catalogo} produtos e ${diag.anuncios} anúncios, mas nenhum com desconto${diag.erros.size ? ` (erros: ${[...diag.erros].join('; ')})` : ''}.${[...diag.erros].some((e) => e.includes('403')) ? ' O ML não libera os preços dos anúncios para o seu app, nem com o token do app. É preciso pedir a liberação ao suporte do Mercado Livre para desenvolvedores.' : ''}`
      : diag.encontrados
        ? `O Mercado Livre achou ${diag.encontrados} produtos para "${palavra}", mas nenhum com desconto agora. Tente outra palavra no teste.`
        : `O Mercado Livre não achou produtos para "${palavra}".`;
  }
  return ofertas;
}
