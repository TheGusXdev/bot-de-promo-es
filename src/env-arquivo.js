/** Funções pequenas para ler/alterar uma variável no texto do arquivo .env. */
const regex = (chave) => new RegExp(`^${chave}=.*$`, 'm');

export function lerVariavel(texto, chave) {
  const m = texto.match(new RegExp(`^${chave}=(.*)$`, 'm'));
  return m ? m[1].trim() : '';
}

export function definirVariavel(texto, chave, valor) {
  const linha = `${chave}=${valor}`;
  return regex(chave).test(texto) ? texto.replace(regex(chave), linha) : `${texto.trimEnd()}\n${linha}\n`;
}
