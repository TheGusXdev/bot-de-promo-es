/** Extrai o código do link do canal e devolve { id, name } do canal. */
export async function descobrirCanal(sock, link) {
  const codigo = link.trim().replace(/\/+$/, '').split('/').pop().split('?')[0];
  const meta = await sock.newsletterMetadata('invite', codigo);
  if (!meta) throw new Error('Canal não encontrado. Confira o link.');
  return { id: meta.id, nome: meta.name };
}
