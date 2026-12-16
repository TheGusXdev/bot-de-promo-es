// "Sua marca na foto": cola o selo do canal (@ e logo, feito no painel) no canto
// da foto do produto antes de postar. Só com jpeg-js e pngjs (leves, sem nada nativo).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// As bibliotecas de imagem vêm no npm install. Se ainda não estiverem instaladas
// (ex.: logo depois de atualizar), o bot funciona normal, só sem a marca na foto.
let jpeg = null;
let PNG = null;
try {
  jpeg = (await import('jpeg-js')).default;
  ({ PNG } = await import('pngjs'));
} catch {
  jpeg = PNG = null;
}
const FALTA = 'Faltam arquivos para a marca na foto. Feche e abra o PromoBotGT de novo para ele instalar.';
import { config } from '../config.js';

let cache = { mtime: 0, selo: null };
export const ARQUIVO_SELO = 'data/marca.png'; // o selo pronto (logo + @), feito no painel
export const ARQUIVO_LOGO = 'data/marca-logo.png'; // a logo que você enviou
// Cópia na sua pasta de usuário (junto do promobotgt.conf): a logo não se perde ao baixar de novo.
const COPIAS = { [ARQUIVO_SELO]: 'promobotgt-selo.png', [ARQUIVO_LOGO]: 'promobotgt-logo.png' };
const copiaDe = (arquivo) => path.join(os.homedir(), COPIAS[arquivo]);

const ehPng = (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const deBase64 = (texto) => Buffer.from(String(texto ?? '').replace(/^data:image\/png;base64,/, ''), 'base64');

/** Guarda a logo e o selo (PNG em base64, vindos do painel) e a cópia na pasta de usuário. */
export function salvarMarca({ logo, selo }) {
  const arquivos = [];
  if (logo !== undefined) arquivos.push([ARQUIVO_LOGO, deBase64(logo)]);
  if (selo !== undefined) arquivos.push([ARQUIVO_SELO, deBase64(selo)]);
  if (!PNG) throw new Error(FALTA);
  for (const [, buffer] of arquivos) {
    if (!ehPng(buffer)) throw new Error('A imagem precisa ser PNG.');
    if (buffer.length > 5 * 1024 * 1024) throw new Error('Imagem grande demais (máximo 5 MB).');
    PNG.sync.read(buffer); // confere se abre
  }
  fs.mkdirSync('data', { recursive: true });
  for (const [arquivo, buffer] of arquivos) {
    fs.writeFileSync(arquivo, buffer);
    try {
      fs.writeFileSync(copiaDe(arquivo), buffer);
    } catch {
      /* sem permissão na pasta de usuário: fica só na pasta do bot */
    }
  }
}

/** Apaga a logo e o selo (daqui e da pasta de usuário). */
export function removerMarca() {
  for (const arquivo of [ARQUIVO_SELO, ARQUIVO_LOGO]) {
    for (const alvo of [arquivo, copiaDe(arquivo)]) fs.rmSync(alvo, { force: true });
  }
  cache = { mtime: 0, selo: null };
}

/** Ao abrir: se a pasta do bot está sem a logo (baixou de novo), traz a cópia da pasta de usuário. */
export function restaurarMarca() {
  for (const arquivo of [ARQUIVO_SELO, ARQUIVO_LOGO]) {
    try {
      if (!fs.existsSync(arquivo) && fs.existsSync(copiaDe(arquivo))) {
        fs.mkdirSync('data', { recursive: true });
        fs.copyFileSync(copiaDe(arquivo), arquivo);
      }
    } catch {
      /* segue sem */
    }
  }
}

/** A logo salva, para o painel mostrar (data URL) ou null. */
export function logoSalva() {
  try {
    return `data:image/png;base64,${fs.readFileSync(ARQUIVO_LOGO).toString('base64')}`;
  } catch {
    return null;
  }
}

export const temSelo = () => fs.existsSync(ARQUIVO_SELO);

function lerSelo() {
  if (!PNG) return null;
  try {
    const { mtimeMs } = fs.statSync(ARQUIVO_SELO);
    if (cache.mtime !== mtimeMs) cache = { mtime: mtimeMs, selo: PNG.sync.read(fs.readFileSync(ARQUIVO_SELO)) };
    return cache.selo;
  } catch {
    return null;
  }
}

/** Decodifica JPEG ou PNG (outros formatos: null). Devolve { width, height, data RGBA }. */
export function decodificar(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 512 });
  if (buffer[0] === 0x89 && buffer[1] === 0x50) return PNG.sync.read(buffer);
  return null;
}

/** Reduz a imagem (média dos pixels da área), para o selo ficar nítido em qualquer tamanho. */
export function reduzir(img, largura) {
  const escala = img.width / largura;
  const altura = Math.max(1, Math.round(img.height / escala));
  if (escala <= 1) return img;
  const data = new Uint8ClampedArray(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const y0 = Math.floor(y * escala);
    const y1 = Math.min(img.height, Math.max(y0 + 1, Math.floor((y + 1) * escala)));
    for (let x = 0; x < largura; x++) {
      const x0 = Math.floor(x * escala);
      const x1 = Math.min(img.width, Math.max(x0 + 1, Math.floor((x + 1) * escala)));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * img.width + xx) * 4;
          const al = img.data[i + 3];
          r += img.data[i] * al; g += img.data[i + 1] * al; b += img.data[i + 2] * al; a += al; n++;
        }
      }
      const o = (y * largura + x) * 4;
      if (a) { data[o] = r / a; data[o + 1] = g / a; data[o + 2] = b / a; }
      data[o + 3] = a / n;
    }
  }
  return { width: largura, height: altura, data };
}

/** Cola o selo na foto (canto escolhido) e devolve um JPEG. */
export function colarSelo(foto, selo, posicao = 'inferior-direito', tamanho = 42) {
  const fracao = Math.min(80, Math.max(15, Number(tamanho) || 42)) / 100;
  const largura = Math.max(60, Math.round(Math.min(foto.width, foto.height) * fracao));
  const s = reduzir(selo, Math.min(largura, selo.width));
  const margem = Math.round(Math.min(foto.width, foto.height) * 0.03);
  const x0 = posicao.endsWith('esquerdo') ? margem : foto.width - s.width - margem;
  const y0 = posicao.startsWith('superior') ? margem : foto.height - s.height - margem;
  const saida = Buffer.from(foto.data);
  for (let y = 0; y < s.height; y++) {
    const fy = y0 + y;
    if (fy < 0 || fy >= foto.height) continue;
    for (let x = 0; x < s.width; x++) {
      const fx = x0 + x;
      if (fx < 0 || fx >= foto.width) continue;
      const i = (y * s.width + x) * 4;
      const al = s.data[i + 3] / 255;
      if (!al) continue;
      const o = (fy * foto.width + fx) * 4;
      for (let c = 0; c < 3; c++) saida[o + c] = Math.round(s.data[i + c] * al + saida[o + c] * (1 - al));
      saida[o + 3] = 255;
    }
  }
  return jpeg.encode({ width: foto.width, height: foto.height, data: saida }, 88).data;
}

/**
 * Baixa a foto do produto e devolve ela com o selo (Buffer JPEG).
 * Sem selo, desligado ou formato diferente de JPEG/PNG: null (posta a foto original).
 */
export async function fotoComMarca(url) {
  if (!config.marcaAtiva || !url) return null;
  if (!jpeg || !PNG) throw new Error(FALTA);
  const selo = lerSelo();
  if (!selo) return null;
  const resp = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!resp.ok) throw new Error(`foto não baixou (HTTP ${resp.status})`);
  const foto = decodificar(Buffer.from(await resp.arrayBuffer()));
  if (!foto) return null;
  // Fotos enormes: reduz para 1280 px (mais leve para enviar).
  const base = foto.width > 1280 ? reduzir(foto, 1280) : foto;
  return colarSelo(base, selo, config.marcaPosicao, config.marcaTamanho);
}
