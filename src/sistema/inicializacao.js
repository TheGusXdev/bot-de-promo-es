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

function caminhoAtalho() {
  const pasta = pastaInicializar();
  return pasta && path.join(pasta, 'PromoZap.cmd');
}

// Atalho criado por versões antigas (antes do nome PromoZap)
function atalhoAntigo() {
  const pasta = pastaInicializar();
  return pasta && path.join(pasta, 'Bot de Promocoes.cmd');
}

export function estadoInicializacao() {
  const atalho = caminhoAtalho();
  const ligado = Boolean(atalho && (fs.existsSync(atalho) || fs.existsSync(atalhoAntigo())));
  return { disponivel: Boolean(atalho), ligado };
}

export function definirInicializacao(ligar) {
  const atalho = caminhoAtalho();
  if (!atalho) throw new Error('Disponível só no Windows. No Mac/Linux, veja "Deixar rodando 24h" no README.');
  fs.rmSync(atalhoAntigo(), { force: true });
  if (ligar) {
    fs.writeFileSync(
      atalho,
      ['@echo off', `cd /d "${RAIZ}"`, 'set ABRIR_NAVEGADOR=false', 'start "PromoZap" /min cmd /c iniciar.bat', ''].join('\r\n'),
    );
  } else {
    fs.rmSync(atalho, { force: true });
  }
  return estadoInicializacao();
}
