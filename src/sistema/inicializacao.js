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

const BANDEJA = path.join(RAIZ, 'scripts', 'bandeja.ps1');

// Um .vbs que abre o ícone da bandeja sem piscar janela nenhuma.
function caminhoAtalho() {
  const pasta = pastaInicializar();
  return pasta && path.join(pasta, 'PromoBotGT.vbs');
}

// Atalhos criados por versões antigas (nomes anteriores do app, ou o outro tipo de atalho)
function atalhosAntigos() {
  const pasta = pastaInicializar();
  if (!pasta) return [];
  return ['Bot de Promocoes.cmd', 'PromoZap.cmd', 'PromoBotGT.cmd', 'PromoBotGT.vbs']
    .map((n) => path.join(pasta, n))
    .filter((a) => a !== caminhoAtalho());
}

function lerAtalho(arquivo) {
  const b = fs.readFileSync(arquivo);
  return b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8');
}

/** Quem tinha um atalho antigo ganha o atalho novo (continua abrindo junto com o Windows). */
export function migrarAtalhoAntigo() {
  const atalho = caminhoAtalho();
  if (!atalho) return;
  if (fs.existsSync(atalho)) {
    // Atalho de versões antigas, que abria o PromoBotGT.exe (que não existe mais): refaz.
    if (!lerAtalho(atalho).includes('bandeja.ps1')) definirInicializacao(true);
    return;
  }
  if (atalhosAntigos().some((a) => fs.existsSync(a))) definirInicializacao(true);
}

export function estadoInicializacao() {
  const atalho = caminhoAtalho();
  const ligado = Boolean(atalho && (fs.existsSync(atalho) || atalhosAntigos().some((a) => fs.existsSync(a))));
  return { disponivel: Boolean(atalho), ligado };
}

export function definirInicializacao(ligar) {
  const atalho = caminhoAtalho();
  if (!atalho) throw new Error('Disponível só no Windows. No Mac/Linux, abra pelo atalho do PromoBotGT.');
  for (const a of atalhosAntigos()) fs.rmSync(a, { force: true });
  if (ligar) {
    // Ícone na bandeja, sem navegador e sem nenhuma janela.
    const texto = [
      'Set shell = CreateObject("WScript.Shell")',
      `shell.CurrentDirectory = "${RAIZ}"`,
      `shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""${BANDEJA}"" -Inicio", 0, False`,
      '',
    ].join('\r\n');
    // .vbs em UTF-16 (com BOM) para funcionar com acentos no caminho (ex.: C:\\Users\\João).
    fs.writeFileSync(atalho, Buffer.from(`\ufeff${texto}`, 'utf16le'));
  } else {
    fs.rmSync(atalho, { force: true });
  }
  return estadoInicializacao();
}
