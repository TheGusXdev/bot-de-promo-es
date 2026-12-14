import fs from 'node:fs';
import path from 'node:path';

/**
 * "Abrir junto com o Windows": cria um atalho na pasta Inicializar do Windows
 * que abre o bot minimizado (sem abrir o navegador) quando o computador liga.
 */
const RAIZ = process.cwd();

function caminhoAtalho() {
  if (process.platform !== 'win32' || !process.env.APPDATA) return null;
  return path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Bot de Promocoes.cmd');
}

export function estadoInicializacao() {
  const atalho = caminhoAtalho();
  return { disponivel: Boolean(atalho), ligado: Boolean(atalho && fs.existsSync(atalho)) };
}

export function definirInicializacao(ligar) {
  const atalho = caminhoAtalho();
  if (!atalho) throw new Error('Disponível só no Windows. No Mac/Linux, veja "Deixar rodando 24h" no README.');
  if (ligar) {
    fs.writeFileSync(
      atalho,
      ['@echo off', `cd /d "${RAIZ}"`, 'set ABRIR_NAVEGADOR=false', 'start "Bot de Promocoes" /min cmd /c iniciar.bat', ''].join('\r\n'),
    );
  } else {
    fs.rmSync(atalho, { force: true });
  }
  return estadoInicializacao();
}
