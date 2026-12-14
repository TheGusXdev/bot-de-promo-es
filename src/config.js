import 'dotenv/config';

const lista = (valor, padrao = '') =>
  (valor ?? padrao)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const numero = (valor, padrao) => {
  const n = Number(valor);
  return Number.isFinite(n) && valor !== '' && valor !== undefined ? n : padrao;
};

const booleano = (valor, padrao) =>
  valor === undefined || valor === '' ? padrao : ['1', 'true', 'sim', 'yes'].includes(valor.toLowerCase());

export const config = {
  canalJid: process.env.WHATSAPP_CHANNEL_JID?.trim() || '',
  dryRun: booleano(process.env.DRY_RUN, true),
  rodarUmaVez: booleano(process.env.RUN_ONCE, false),

  intervaloMinutos: numero(process.env.INTERVALO_MINUTOS, 30),
  maxPorRodada: numero(process.env.MAX_POR_RODADA, 5),
  esperaEntreEnviosSegundos: numero(process.env.ESPERA_ENTRE_ENVIOS_SEGUNDOS, 20),

  descontoMinimo: numero(process.env.DESCONTO_MINIMO, 20),
  precoMaximo: numero(process.env.PRECO_MAXIMO, 0),
  naoRepetirHoras: numero(process.env.NAO_REPETIR_HORAS, 72),

  fontes: lista(process.env.FONTES, 'exemplo'),
  palavrasChave: lista(process.env.PALAVRAS_CHAVE, 'fone bluetooth'),

  shopee: {
    appId: process.env.SHOPEE_APP_ID?.trim() || '',
    secret: process.env.SHOPEE_SECRET?.trim() || '',
  },
  mercadoLivre: {
    accessToken: process.env.MERCADOLIVRE_ACCESS_TOKEN?.trim() || '',
    tagAfiliado: process.env.MERCADOLIVRE_TAG_AFILIADO?.trim() || '',
  },
};
