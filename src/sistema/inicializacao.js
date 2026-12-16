import fs from 'node:fs';
import path from 'node:path';

/**
 * "Abrir junto com o Windows": cria um atalho na pasta Inicializar do Windows
 * que abre o bot minimizado (sem abrir o navegador) quando o computador liga.
 */
const RAIZ = process.cwd();

function pastaInicializar() {
  if (process.platform !== 'win32' || !process.env.APPDATA) return null;
  return path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
}

const EXE = path.join(RAIZ, 'PromoBotGT.exe');

// Com o PromoBotGT.exe: um .vbs (abre sem piscar janela nenhuma). Sem ele: o .cmd de antes.
function caminhoAtalho() {
  const pasta = pastaInicializar();
  return pasta && path.join(pasta, fs.existsSync(EXE) ? 'PromoBotGT.vbs' : 'PromoBotGT.cmd');
}

// Atalhos criados por versões antigas (nomes anteriores do app, ou o outro tipo de atalho)
function atalhosAntigos() {
  const pasta = pastaInicializar();
  if (!pasta) return [];
  return ['Bot de Promocoes.cmd', 'PromoZap.cmd', 'PromoBotGT.cmd', 'PromoBotGT.vbs']
    .map((n) => path.join(pasta, n))
    .filter((a) => a !== caminhoAtalho());
}

/** Quem tinha um atalho antigo ganha o atalho novo (continua abrindo junto com o Windows). */
export function migrarAtalhoAntigo() {
  const atalho = caminhoAtalho();
  if (!atalho || fs.existsSync(atalho)) return;
  if (atalhosAntigos().some((a) => fs.existsSync(a))) definirInicializacao(true);
}

export function estadoInicializacao() {
  const atalho = caminhoAtalho();
  const ligado = Boolean(atalho && (fs.existsSync(atalho) || atalhosAntigos().some((a) => fs.existsSync(a))));
  return { disponivel: Boolean(atalho), ligado };
}

export function definirInicializacao(ligar) {
  const atalho = caminhoAtalho();
  if (!atalho) throw new Error('Disponível só no Windows. No Mac/Linux, veja "Deixar rodando 24h" no README.');
  for (const a of atalhosAntigos()) fs.rmSync(a, { force: true });
  if (ligar) {
    const conteudo = atalho.endsWith('.vbs')
      ? // ícone na bandeja, sem navegador e sem nenhuma janela
        ['Set shell = CreateObject("WScript.Shell")', `shell.CurrentDirectory = "${RAIZ}"`, `shell.Run """${EXE}"" --inicio", 0, False`, '']
      : ['@echo off', `cd /d "${RAIZ}"`, 'set ABRIR_NAVEGADOR=false', 'start "PromoBotGT" /min cmd /c iniciar.bat', ''];
    const texto = conteudo.join('\r\n');
    // .vbs em UTF-16 (com BOM) para funcionar com acentos no caminho (ex.: C:\\Users\\João).
    fs.writeFileSync(atalho, atalho.endsWith('.vbs') ? Buffer.from(`\ufeff${texto}`, 'utf16le') : texto);
  } else {
    fs.rmSync(atalho, { force: true });
  }
  return estadoInicializacao();
}
