// Primeiro aplica o seu promobotgt.conf (se existir) e carrega o .env.
import { salvarConf, confPessoal } from './sistema/conf-pessoal.js';
import fs from 'node:fs';
import { CHAMADAS_PADRAO, CHAMADAS_ANTIGAS } from './bot/mensagem.js';

// ---------- Ler/alterar uma variável no texto do arquivo .env ----------
const regex = (chave) => new RegExp(`^${chave}=.*$`, 'm');

export function lerVariavel(texto, chave) {
  const m = texto.match(new RegExp(`^${chave}=(.*)$`, 'm'));
  return m ? m[1].trim() : '';
}

export function definirVariavel(texto, chave, valor) {
  const linha = `${chave}=${valor}`;
  return regex(chave).test(texto) ? texto.replace(regex(chave), () => linha) : `${texto.trimEnd()}\n${linha}\n`;
}

const lista = (valor, padrao = '') =>
  (valor ?? padrao)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const linhas = (valor) =>
  (valor ?? '')
    .split(/[|\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const numero = (valor, padrao) => {
  const n = Number(valor);
  return valor !== '' && valor !== undefined && Number.isFinite(n) ? n : padrao;
};

// Listas e objetos guardados numa linha do .env. O # vira \u0023 (no .env o # começa um comentário).
const json = (valor, padrao) => {
  try {
    return valor ? JSON.parse(valor) : padrao;
  } catch {
    return padrao;
  }
};
export const paraLinhaJson = (valor) => JSON.stringify(valor).replace(/#/g, '\\u0023');

const horaValida = (valor, padrao) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(valor ?? '').trim()) ? String(valor).trim() : padrao);

const booleano = (valor, padrao) =>
  valor === undefined || valor === '' ? padrao : ['1', 'true', 'sim', 'yes'].includes(String(valor).toLowerCase());

export const config = {
  canalJid: process.env.WHATSAPP_CHANNEL_JID?.trim() || '',
  canalNome: process.env.WHATSAPP_CHANNEL_NOME?.trim() || '',
  dryRun: booleano(process.env.DRY_RUN, true),
  // ligado | pausado | desligado (BOT_LIGADO é o nome antigo)
  botEstado: ['ligado', 'pausado', 'desligado'].includes(process.env.BOT_ESTADO?.trim())
    ? process.env.BOT_ESTADO.trim()
    : booleano(process.env.BOT_LIGADO, false) ? 'ligado' : 'desligado',
  rodarUmaVez: booleano(process.env.RUN_ONCE, false),
  painelPorta: numero(process.env.PAINEL_PORTA, 3000),

  intervaloMinutos: numero(process.env.INTERVALO_MINUTOS, 30),
  maxPorRodada: numero(process.env.MAX_POR_RODADA, 0), // 0 = sem limite (a fila de envio segura o ritmo)
  // Intervalo sorteado entre um post e outro (minutos)
  esperaMinMinutos: numero(process.env.ESPERA_MIN_MINUTOS, 2),
  esperaMaxMinutos: numero(process.env.ESPERA_MAX_MINUTOS, 5),

  descontoMinimo: numero(process.env.DESCONTO_MINIMO, 0),
  configVersao: numero(process.env.CONFIG_VERSAO, 1),
  precoMaximo: numero(process.env.PRECO_MAXIMO, 0),
  naoRepetirHoras: numero(process.env.NAO_REPETIR_HORAS, 72),
  // Padrão: o WhatsApp continua conectado depois de fechar (abre sem pedir o QR Code de novo).
  desconectarAoFechar: booleano(process.env.DESCONECTAR_AO_FECHAR, false),

  fontes: lista(process.env.FONTES, 'exemplo'),
  // Lojas que passaram no teste do painel (só depois disso dá para liberar o envio)
  lojasTestadas: lista(process.env.LOJAS_TESTADAS),
  // Chamadas das mensagens, separadas por | (vazio = usa as padrão de src/bot/mensagem.js)
  chamadas: linhas(process.env.CHAMADAS),
  // Linha extra no fim de toda mensagem (opcional), ex.: ⚠ Preço pode mudar a qualquer momento
  rodape: process.env.RODAPE?.trim() || '',
  // 'tudo' = categorias variadas e destaques das lojas; 'palavras' = só as palavras-chave
  // Horário de postar (ex.: só das 08:00 às 23:00)
  horarioAtivo: booleano(process.env.HORARIO_ATIVO, false),
  horarioInicio: horaValida(process.env.HORARIO_INICIO, '08:00'),
  horarioFim: horaValida(process.env.HORARIO_FIM, '23:00'),
  // Temas do canal principal: { temas: [], palavras: [], lojas: [], descontoMinimo: 0 } (vazio = de tudo)
  canalFiltro: json(process.env.CANAL_FILTRO, {}),
  // Outros destinos: [{ tipo: 'whatsapp'|'telegram', id, nome, temas, palavras, lojas, descontoMinimo, ativo }]
  destinos: json(process.env.DESTINOS, []),
  // Números extras do WhatsApp: [{ id, nome }] (a sessão de cada um fica em auth-<id>)
  numeros: json(process.env.NUMEROS, []),
  numeroPrincipalNome: process.env.NUMERO_PRINCIPAL_NOME?.trim() || '',
  // Telegram: token do seu bot (do @BotFather)
  telegramToken: process.env.TELEGRAM_TOKEN?.trim() || '',
  // Liga/desliga o Telegram inteiro. Desligado: some do painel e não posta lá.
  telegramAtivo: booleano(process.env.TELEGRAM_ATIVO, Boolean(process.env.TELEGRAM_TOKEN?.trim())),
  // Marca na foto (opcional): selo com sua logo e seu @ num canto da foto
  marcaAtiva: booleano(process.env.MARCA_ATIVA, false),
  marcaTexto: process.env.MARCA_TEXTO?.trim() || '',
  marcaPosicao: ['inferior-direito', 'inferior-esquerdo', 'superior-direito', 'superior-esquerdo'].includes(process.env.MARCA_POSICAO?.trim())
    ? process.env.MARCA_POSICAO.trim()
    : 'inferior-direito',
  marcaTamanho: numero(process.env.MARCA_TAMANHO, 42),
  buscaModo: process.env.BUSCA_MODO?.trim() === 'palavras' ? 'palavras' : 'tudo',
  palavrasChave: lista(process.env.PALAVRAS_CHAVE, 'fone bluetooth'),
  // Busca inteligente: busca só os temas dos seus canais e grupos (ignora "de tudo"/"só o que eu escolher").
  buscaInteligente: booleano(process.env.BUSCA_INTELIGENTE, false),
  // "Só o que eu escolher": categorias (temas) marcadas, além das palavras-chave.
  buscaTemas: lista(process.env.BUSCA_TEMAS),

  shopee: {
    appId: process.env.SHOPEE_APP_ID?.trim() || '',
    secret: process.env.SHOPEE_SECRET?.trim() || '',
  },
  aliexpress: {
    appKey: process.env.ALIEXPRESS_APP_KEY?.trim() || '',
    appSecret: process.env.ALIEXPRESS_APP_SECRET?.trim() || '',
    trackingId: process.env.ALIEXPRESS_TRACKING_ID?.trim() || '',
  },
  mercadoLivre: {
    accessToken: process.env.MERCADOLIVRE_ACCESS_TOKEN?.trim() || '',
    // Conexão da conta pelo painel (o bot renova o token sozinho)
    appId: process.env.MERCADOLIVRE_APP_ID?.trim() || '',
    secret: process.env.MERCADOLIVRE_SECRET?.trim() || '',
    redirectUri: process.env.MERCADOLIVRE_REDIRECT_URI?.trim() || 'https://www.google.com/',
    refreshToken: process.env.MERCADOLIVRE_REFRESH_TOKEN?.trim() || '',
    tokenExpiraEm: Number(process.env.MERCADOLIVRE_TOKEN_EXPIRA_EM) || 0,
    // "fila" = o bot acha a oferta e você cola o link de afiliado no painel antes de enviar
    // "automatico" = o bot coloca matt_word/matt_tool no link sozinho
    modo: process.env.MERCADOLIVRE_MODO?.trim() === 'automatico' ? 'automatico' : 'fila',
    mattWord: process.env.MERCADOLIVRE_MATT_WORD?.trim() || '',
    mattTool: (process.env.MERCADOLIVRE_MATT_TOOL || process.env.MERCADOLIVRE_TAG_AFILIADO || '').trim(),
  },
};

/**
 * Campos que o painel pode alterar: nome no painel -> [variável do .env, tipo].
 * Ao salvar, o valor vai para a memória (vale na hora) e para o arquivo .env
 * (vale quando o bot for reiniciado).
 */
const CAMPOS = {
  canalJid: ['WHATSAPP_CHANNEL_JID', 'texto'],
  canalNome: ['WHATSAPP_CHANNEL_NOME', 'texto'],
  dryRun: ['DRY_RUN', 'booleano'],
  botEstado: ['BOT_ESTADO', 'texto'],
  intervaloMinutos: ['INTERVALO_MINUTOS', 'numero'],
  maxPorRodada: ['MAX_POR_RODADA', 'numero'],
  esperaMinMinutos: ['ESPERA_MIN_MINUTOS', 'numero'],
  esperaMaxMinutos: ['ESPERA_MAX_MINUTOS', 'numero'],
  descontoMinimo: ['DESCONTO_MINIMO', 'numero'],
  configVersao: ['CONFIG_VERSAO', 'numero'],
  precoMaximo: ['PRECO_MAXIMO', 'numero'],
  naoRepetirHoras: ['NAO_REPETIR_HORAS', 'numero'],
  desconectarAoFechar: ['DESCONECTAR_AO_FECHAR', 'booleano'],
  fontes: ['FONTES', 'lista'],
  lojasTestadas: ['LOJAS_TESTADAS', 'lista'],
  buscaModo: ['BUSCA_MODO', 'texto'],
  horarioAtivo: ['HORARIO_ATIVO', 'booleano'],
  horarioInicio: ['HORARIO_INICIO', 'hora'],
  horarioFim: ['HORARIO_FIM', 'hora'],
  canalFiltro: ['CANAL_FILTRO', 'json'],
  destinos: ['DESTINOS', 'json'],
  numeros: ['NUMEROS', 'json'],
  numeroPrincipalNome: ['NUMERO_PRINCIPAL_NOME', 'texto'],
  telegramToken: ['TELEGRAM_TOKEN', 'texto'],
  telegramAtivo: ['TELEGRAM_ATIVO', 'booleano'],
  marcaAtiva: ['MARCA_ATIVA', 'booleano'],
  marcaTexto: ['MARCA_TEXTO', 'texto'],
  marcaPosicao: ['MARCA_POSICAO', 'texto'],
  marcaTamanho: ['MARCA_TAMANHO', 'numero'],
  palavrasChave: ['PALAVRAS_CHAVE', 'lista'],
  buscaInteligente: ['BUSCA_INTELIGENTE', 'booleano'],
  buscaTemas: ['BUSCA_TEMAS', 'lista'],
  chamadas: ['CHAMADAS', 'linhas'],
  rodape: ['RODAPE', 'texto'],
  shopeeAppId: ['SHOPEE_APP_ID', 'texto', 'shopee', 'appId'],
  shopeeSecret: ['SHOPEE_SECRET', 'texto', 'shopee', 'secret'],
  aliAppKey: ['ALIEXPRESS_APP_KEY', 'texto', 'aliexpress', 'appKey'],
  aliAppSecret: ['ALIEXPRESS_APP_SECRET', 'texto', 'aliexpress', 'appSecret'],
  aliTrackingId: ['ALIEXPRESS_TRACKING_ID', 'texto', 'aliexpress', 'trackingId'],
  mlAccessToken: ['MERCADOLIVRE_ACCESS_TOKEN', 'texto', 'mercadoLivre', 'accessToken'],
  mlAppId: ['MERCADOLIVRE_APP_ID', 'texto', 'mercadoLivre', 'appId'],
  mlSecret: ['MERCADOLIVRE_SECRET', 'texto', 'mercadoLivre', 'secret'],
  mlRedirectUri: ['MERCADOLIVRE_REDIRECT_URI', 'texto', 'mercadoLivre', 'redirectUri'],
  mlRefreshToken: ['MERCADOLIVRE_REFRESH_TOKEN', 'texto', 'mercadoLivre', 'refreshToken'],
  mlTokenExpiraEm: ['MERCADOLIVRE_TOKEN_EXPIRA_EM', 'numero', 'mercadoLivre', 'tokenExpiraEm'],
  mlModo: ['MERCADOLIVRE_MODO', 'texto', 'mercadoLivre', 'modo'],
  mlMattWord: ['MERCADOLIVRE_MATT_WORD', 'texto', 'mercadoLivre', 'mattWord'],
  mlMattTool: ['MERCADOLIVRE_MATT_TOOL', 'texto', 'mercadoLivre', 'mattTool'],
};

export function atualizarConfig(novos, arquivo = '.env') {
  let env = fs.existsSync(arquivo)
    ? fs.readFileSync(arquivo, 'utf8')
    : fs.existsSync('.env.example') ? fs.readFileSync('.env.example', 'utf8') : '';

  for (const [campo, valorBruto] of Object.entries(novos)) {
    const def = CAMPOS[campo];
    if (!def) continue;
    const [variavel, tipo, grupo, chave] = def;
    let valor;
    if (tipo === 'numero') {
      valor = numero(String(valorBruto), undefined);
      if (valor === undefined || valor < 0) throw new Error(`Valor inválido para ${campo}`);
    } else if (tipo === 'booleano') valor = booleano(String(valorBruto), false);
    else if (tipo === 'linhas') valor = Array.isArray(valorBruto) ? valorBruto.map((l) => String(l).replace(/\|/g, '/').trim()).filter(Boolean) : linhas(String(valorBruto));
    else if (tipo === 'lista') valor = Array.isArray(valorBruto) ? valorBruto.map(String).map((s) => s.trim()).filter(Boolean) : lista(String(valorBruto));
    else if (tipo === 'json') valor = typeof valorBruto === 'string' ? json(valorBruto, null) : valorBruto;
    else if (tipo === 'hora') {
      valor = horaValida(valorBruto, null);
      if (!valor) throw new Error(`Horário inválido para ${campo}. Use o formato 08:00.`);
    } else valor = String(valorBruto).replace(/[\r\n]/g, '').trim();

    if (grupo) config[grupo][chave] = valor;
    else config[campo] = valor;
    const texto = tipo === 'json' ? paraLinhaJson(valor) : Array.isArray(valor) ? valor.join(tipo === 'linhas' ? '|' : ',') : String(valor);
    env = definirVariavel(env, variavel, texto);
  }
  fs.writeFileSync(arquivo, env);
  // Guarda uma cópia no promobotgt.conf (pasta de usuário), para não perder nada ao reinstalar.
  if (arquivo === '.env') {
    try {
      confPessoal.salvoEm = salvarConf();
      confPessoal.erroAoSalvar = null;
    } catch (e) {
      confPessoal.erroAoSalvar = e.message;
    }
  }
}

/**
 * Ajusta configurações antigas quando os padrões mudam. Só troca o que ainda
 * está no padrão antigo (o que você mudou à mão fica como está).
 */
export function migrarConfig(arquivo = '.env') {
  if (!fs.existsSync(arquivo) || config.configVersao >= 3) return;
  const novos = { configVersao: 3 };
  if (config.configVersao < 2) {
    // v2: desconto mínimo começa em 0 e não há mais limite de 5 ofertas por busca
    if (config.descontoMinimo === 20) novos.descontoMinimo = 0;
    if (config.maxPorRodada === 5) novos.maxPorRodada = 0;
  }
  // v3: lista nova de chamadas. Quem só reordenou ou apagou algumas das antigas
  // (sem escrever nenhuma nova) passa a usar a lista nova.
  const antigas = new Set(CHAMADAS_ANTIGAS);
  if (config.chamadas.length && config.chamadas.every((c) => antigas.has(c))) novos.chamadas = [];
  atualizarConfig(novos, arquivo);
}

/** Configuração sem segredos, para mostrar no painel. */
export function configPublica() {
  return {
    canalJid: config.canalJid,
    canalNome: config.canalNome,
    dryRun: config.dryRun,
    botEstado: config.botEstado,
    intervaloMinutos: config.intervaloMinutos,
    maxPorRodada: config.maxPorRodada,
    esperaMinMinutos: config.esperaMinMinutos,
    esperaMaxMinutos: config.esperaMaxMinutos,
    descontoMinimo: config.descontoMinimo,
    precoMaximo: config.precoMaximo,
    naoRepetirHoras: config.naoRepetirHoras,
    desconectarAoFechar: config.desconectarAoFechar,
    fontes: config.fontes,
    lojasTestadas: config.lojasTestadas,
    buscaModo: config.buscaModo,
    palavrasChave: config.palavrasChave,
    buscaInteligente: config.buscaInteligente,
    buscaTemas: config.buscaTemas,
    chamadas: config.chamadas,
    horarioAtivo: config.horarioAtivo,
    horarioInicio: config.horarioInicio,
    horarioFim: config.horarioFim,
    canalFiltro: config.canalFiltro,
    destinos: config.destinos,
    telegramSalvo: Boolean(config.telegramToken),
    telegramAtivo: config.telegramAtivo,
    mlConectado: Boolean(config.mercadoLivre.accessToken || config.mercadoLivre.refreshToken),
    numeroPrincipalNome: config.numeroPrincipalNome,
    marcaAtiva: config.marcaAtiva,
    marcaTexto: config.marcaTexto,
    marcaPosicao: config.marcaPosicao,
    marcaTamanho: config.marcaTamanho,
    chamadasPadrao: CHAMADAS_PADRAO,
    rodape: config.rodape,
    shopeeConfigurada: Boolean(config.shopee.appId && config.shopee.secret),
    shopeeAppId: config.shopee.appId,
    aliAppKey: config.aliexpress.appKey,
    aliSecretSalvo: Boolean(config.aliexpress.appSecret),
    aliTrackingId: config.aliexpress.trackingId,
    mlConfigurado: Boolean(config.mercadoLivre.accessToken),
    mlAppId: config.mercadoLivre.appId,
    mlSecretSalvo: Boolean(config.mercadoLivre.secret),
    mlRedirectUri: config.mercadoLivre.redirectUri,
    mlContaConectada: Boolean(config.mercadoLivre.refreshToken),
    mlModo: config.mercadoLivre.modo,
    mlMattWord: config.mercadoLivre.mattWord,
    mlMattTool: config.mercadoLivre.mattTool,
  };
}
