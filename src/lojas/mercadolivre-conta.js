import { config, atualizarConfig } from '../config.js';

/**
 * Conexão da conta do Mercado Livre (OAuth), para você não ter que gerar token na mão.
 *
 * 1. Você cria um app em developers.mercadolivre.com.br (com "offline_access" marcado)
 *    e cola no painel o App ID, a Secret Key e a URL de redirecionamento.
 * 2. O painel abre a página de autorização do ML; depois de autorizar, o navegador vai
 *    para a URL de redirecionamento com "?code=..." no endereço. Você cola esse endereço.
 * 3. O bot troca o code por um token e um "refresh token" e, daí em diante,
 *    renova o token sozinho antes de vencer (ele dura ~6 h).
 */
const API = 'https://api.mercadolibre.com';

export function linkAutorizacao() {
  const { appId, redirectUri } = config.mercadoLivre;
  if (!appId) throw new Error('Preencha o App ID do seu app do Mercado Livre.');
  const url = new URL('https://auth.mercadolivre.com.br/authorization');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri);
  return url.toString();
}

async function pedirToken(campos) {
  const { appId, secret } = config.mercadoLivre;
  if (!appId || !secret) throw new Error('Preencha o App ID e a Secret Key do seu app do Mercado Livre.');
  const resp = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ client_id: appId, client_secret: secret, ...campos }),
    signal: AbortSignal.timeout(20000),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const motivo = json.message || json.error || `HTTP ${resp.status}`;
    throw new Error(`O Mercado Livre recusou: ${motivo}`);
  }
  atualizarConfig({
    mlAccessToken: json.access_token,
    // Sem "offline_access" no app, o ML não manda refresh token
    mlRefreshToken: json.refresh_token || config.mercadoLivre.refreshToken,
    mlTokenExpiraEm: Date.now() + (Number(json.expires_in) || 21600) * 1000,
  });
  return json;
}

/** Recebe o endereço inteiro que apareceu depois de autorizar (ou só o code). */
export async function concluirConexao(enderecoOuCode) {
  const texto = String(enderecoOuCode || '').trim();
  let code = texto;
  try {
    code = new URL(texto).searchParams.get('code') || '';
  } catch {
    /* colou só o code */
  }
  if (!code) throw new Error('Não achei o "code" nesse endereço. Copie o endereço inteiro da barra do navegador depois de autorizar.');
  const json = await pedirToken({ grant_type: 'authorization_code', code, redirect_uri: config.mercadoLivre.redirectUri });
  return {
    renovaSozinho: Boolean(json.refresh_token),
  };
}

/** Token válido para usar agora (renova sozinho se estiver perto de vencer). */
export async function tokenAtual({ forcarRenovacao = false } = {}) {
  const ml = config.mercadoLivre;
  const vencendo = ml.tokenExpiraEm && Date.now() > ml.tokenExpiraEm - 5 * 60 * 1000;
  if (ml.refreshToken && (forcarRenovacao || vencendo || !ml.accessToken)) {
    await pedirToken({ grant_type: 'refresh_token', refresh_token: ml.refreshToken });
  }
  return config.mercadoLivre.accessToken;
}

/**
 * Token "do app" (client_credentials): não depende da sua conta. Algumas partes da
 * API (ex.: anúncios de um produto do catálogo) respondem 403 com o token da conta e
 * funcionam com o do app. Fica só na memória, nunca substitui o token da conta.
 */
let tokenApp = { valor: '', expiraEm: 0 };
export async function tokenDoApp({ forcar = false } = {}) {
  if (!forcar && tokenApp.valor && Date.now() < tokenApp.expiraEm - 5 * 60 * 1000) return tokenApp.valor;
  const { appId, secret } = config.mercadoLivre;
  if (!appId || !secret) return '';
  const resp = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: appId, client_secret: secret }),
    signal: AbortSignal.timeout(20000),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.access_token) return '';
  tokenApp = { valor: json.access_token, expiraEm: Date.now() + (Number(json.expires_in) || 21600) * 1000 };
  return tokenApp.valor;
}
