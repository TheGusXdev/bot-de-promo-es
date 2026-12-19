// Seu arquivo pessoal de configuração: promobotgt.conf
//
// Toda vez que você salva algo no painel (chaves, canal, filtros...), o PromoBotGT
// guarda uma cópia no promobotgt.conf da sua pasta de usuário. Ao abrir, ele lê
// esse arquivo de volta. Assim, mesmo baixando o PromoBotGT de novo (ou em outra
// pasta), suas chaves já vêm preenchidas. Ninguém precisa editar nada à mão.
//
// Onde ele procura (o da pasta do PromoBotGT vale mais):
//   1. na sua pasta de usuário (ex.: C:\Users\voce\promobotgt.conf): sobrevive a reinstalar
//   2. na pasta do PromoBotGT
//
// O promobotgt.conf NUNCA vai para o GitHub (está no .gitignore).
// Este módulo roda antes de tudo: ele ajusta o .env e depois carrega o .env.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

const NOME = 'promobotgt.conf';
const NOME_ANTIGO = 'promozap.conf'; // antes do nome PromoBotGT
const ARQUIVO_ENV = '.env';
const ARQUIVO_APLICADO = path.join('data', 'conf-aplicada.json');
// Coisas que o próprio PromoBotGT controla: não vêm do arquivo pessoal.
const IGNORAR = new Set(['CONFIG_VERSAO', 'BOT_ESTADO', 'BOT_LIGADO']);

export const confPessoal = { arquivos: [], aplicados: [] };

export function caminhosDoConf() {
  return [...new Set([path.join(os.homedir(), NOME), path.resolve(NOME)])];
}

/** Quem tinha o promozap.conf (nome antigo) passa a usar o promobotgt.conf, sem perder nada. */
export function migrarNomeAntigo(pastas = [os.homedir(), process.cwd()]) {
  for (const pasta of pastas) {
    const antigo = path.join(pasta, NOME_ANTIGO), novo = path.join(pasta, NOME);
    try {
      if (fs.existsSync(antigo) && !fs.existsSync(novo)) fs.renameSync(antigo, novo);
    } catch {
      /* sem permissão: segue com o que der */
    }
  }
}

export function lerConf(texto) {
  const valores = {};
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z][A-Z0-9_]*)\s*=(.*)$/);
    if (!m || IGNORAR.has(m[1])) continue;
    const valor = m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    if (valor) valores[m[1]] = valor; // vazio = não mexe
  }
  return valores;
}

const lerJson = (arquivo) => {
  try {
    return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  } catch {
    return {};
  }
};
const lerVar = (texto, chave) => texto.match(new RegExp(`^${chave}=(.*)$`, 'm'))?.[1].trim() ?? '';
const definirVar = (texto, chave, valor) => {
  const re = new RegExp(`^${chave}=.*$`, 'm');
  const linha = `${chave}=${valor}`;
  return re.test(texto) ? texto.replace(re, () => linha) : `${texto.trimEnd()}\n${linha}\n`;
};

/**
 * Copia o promobotgt.conf para o .env. Um valor do conf entra quando o .env está
 * vazio nesse campo ou quando você mudou o valor no conf desde a última vez.
 * O que você muda pelo painel continua valendo (o conf não passa por cima à toa).
 */
export function aplicarConf({ arquivos = caminhosDoConf(), env = ARQUIVO_ENV, aplicado = ARQUIVO_APLICADO } = {}) {
  const usados = arquivos.filter((a) => fs.existsSync(a));
  if (!usados.length) return { arquivos: [], aplicados: [] };
  const conf = Object.assign({}, ...usados.map((a) => lerConf(fs.readFileSync(a, 'utf8'))));

  let texto = fs.existsSync(env) ? fs.readFileSync(env, 'utf8') : fs.existsSync('.env.example') ? fs.readFileSync('.env.example', 'utf8') : '';
  const jaAplicado = lerJson(aplicado);
  const aplicados = [];
  for (const [chave, valor] of Object.entries(conf)) {
    const atual = lerVar(texto, chave);
    if (atual === valor) { jaAplicado[chave] = valor; continue; }
    if (atual && jaAplicado[chave] === valor) continue; // você mudou pelo painel depois: fica o do painel
    texto = definirVar(texto, chave, valor);
    jaAplicado[chave] = valor;
    aplicados.push(chave);
  }
  if (aplicados.length || !fs.existsSync(env)) fs.writeFileSync(env, texto);
  fs.mkdirSync(path.dirname(aplicado), { recursive: true });
  fs.writeFileSync(aplicado, JSON.stringify(jaAplicado, null, 2));
  return { arquivos: usados, aplicados };
}

// ---------- Gerar o promobotgt.conf a partir do que já está configurado ----------
const SECOES = [
  ['WhatsApp', ['WHATSAPP_CHANNEL_JID', 'WHATSAPP_CHANNEL_NOME']],
  ['Shopee (Afiliados > Open API)', ['SHOPEE_APP_ID', 'SHOPEE_SECRET']],
  ['AliExpress (Portals > API)', ['ALIEXPRESS_APP_KEY', 'ALIEXPRESS_APP_SECRET', 'ALIEXPRESS_TRACKING_ID']],
  ['Mercado Livre', ['MERCADOLIVRE_APP_ID', 'MERCADOLIVRE_SECRET', 'MERCADOLIVRE_REDIRECT_URI', 'MERCADOLIVRE_MODO', 'MERCADOLIVRE_MATT_WORD', 'MERCADOLIVRE_MATT_TOOL']],
  ['Lojas e busca', ['FONTES', 'LOJAS_TESTADAS', 'BUSCA_MODO', 'PALAVRAS_CHAVE', 'BUSCA_TEMAS', 'BUSCA_INTELIGENTE']],
  ['Ritmo e filtros', ['INTERVALO_MINUTOS', 'ESPERA_MIN_MINUTOS', 'ESPERA_MAX_MINUTOS', 'MAX_POR_RODADA', 'DESCONTO_MINIMO', 'PRECO_MAXIMO', 'NAO_REPETIR_HORAS']],
  ['Mensagens', ['CHAMADAS']],
  ['Horário de postar', ['HORARIO_ATIVO', 'HORARIO_INICIO', 'HORARIO_FIM']],
  ['Onde postar (canais, grupos e Telegram)', ['CANAL_FILTRO', 'DESTINOS', 'NUMEROS', 'NUMERO_PRINCIPAL_NOME', 'TELEGRAM_TOKEN', 'TELEGRAM_ATIVO']],
  ['Marca na foto', ['MARCA_ATIVA', 'MARCA_TEXTO', 'MARCA_POSICAO', 'MARCA_TAMANHO']],
];

/** Onde salvar: na pasta de usuário, e também em qualquer outro promobotgt.conf que já exista. */
export function destinosDoConf() {
  const [casa, ...outros] = caminhosDoConf();
  return [casa, ...outros.filter((a) => fs.existsSync(a))];
}

/** Salva o promobotgt.conf com tudo o que está no .env agora. Responde onde salvou. */
export function salvarConf({ destinos = destinosDoConf(), env = ARQUIVO_ENV, aplicado = ARQUIVO_APLICADO } = {}) {
  for (const destino of destinos) exportarConf({ destino, env, aplicado });
  return destinos;
}

export function exportarConf({ destino = path.resolve(NOME), env = ARQUIVO_ENV, aplicado = ARQUIVO_APLICADO } = {}) {
  const texto = fs.existsSync(env) ? fs.readFileSync(env, 'utf8') : '';
  const jaAplicado = lerJson(aplicado);
  const partes = [
    '# promobotgt.conf: suas configurações do PromoBotGT (SÓ SUAS: tem senhas, não compartilhe).',
    '# O PromoBotGT atualiza este arquivo sozinho sempre que você salva algo no painel,',
    '# e lê ele de volta toda vez que abre. Não precisa editar à mão.',
    '# Atualizado em ' + new Date().toLocaleString('pt-BR') + '.',
  ];
  for (const [titulo, chaves] of SECOES) {
    partes.push('', `# ---------- ${titulo} ----------`);
    for (const chave of chaves) {
      const valor = lerVar(texto, chave);
      partes.push(`${chave}=${valor}`);
      if (valor) jaAplicado[chave] = valor;
    }
  }
  fs.writeFileSync(destino, `${partes.join('\n')}\n`);
  fs.mkdirSync(path.dirname(aplicado), { recursive: true });
  fs.writeFileSync(aplicado, JSON.stringify(jaAplicado, null, 2));
  return destino;
}

// Roda ao importar: aplica o conf e carrega o .env (antes de qualquer outro módulo ler process.env).
try {
  migrarNomeAntigo();
  Object.assign(confPessoal, aplicarConf());
} catch (e) {
  confPessoal.erro = e.message;
}
dotenv.config();
