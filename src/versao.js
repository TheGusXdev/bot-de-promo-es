import fs from 'node:fs';

/** Versão instalada (gravada pela atualização automática). */
export function lerVersao() {
  try {
    const { sha, quando } = JSON.parse(fs.readFileSync('data/versao.json', 'utf8'));
    return { sha: sha.slice(0, 7), quando };
  } catch {
    return null;
  }
}
