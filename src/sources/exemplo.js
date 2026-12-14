/**
 * Fonte de EXEMPLO: devolve ofertas fixas, só para testar o bot de ponta a ponta
 * sem precisar de conta de afiliado. Troque por "shopee" e/ou "mercadolivre" no .env
 * quando tiver as credenciais.
 *
 * Toda fonte deve devolver uma lista de ofertas neste formato:
 * {
 *   id:            string  identificador único (ex.: "shopee:123")
 *   loja:          string  "Shopee", "Mercado Livre"...
 *   titulo:        string
 *   preco:         number  preço atual em reais
 *   precoOriginal: number  preço "de" (sem desconto), opcional
 *   desconto:      number  % de desconto (0 a 100)
 *   link:          string  link (de afiliado, de preferência)
 *   imagem:        string  URL da imagem, opcional
 *   marca:         string  marca do produto, opcional (usada nas chamadas, ex.: "PREÇÃO NESSA WAP")
 *   parcelas:      { quantidade, valor, semJuros }, opcional
 *   avisos:        string[] linhas extras, opcional (ex.: "⚠ Use o cupom BEMVINDO")
 * }
 */
export const nome = 'exemplo';

export async function buscarOfertas() {
  return [
    {
      id: 'exemplo:1',
      loja: 'Loja Exemplo',
      titulo: 'Fone de Ouvido Bluetooth JBL Tune 520BT',
      marca: 'JBL',
      preco: 199.9,
      precoOriginal: 399.9,
      desconto: 50,
      parcelas: { quantidade: 5, valor: 39.98, semJuros: true },
      avisos: ['🚚 Frete grátis'],
      link: 'https://example.com/fone',
      imagem: '',
    },
    {
      id: 'exemplo:2',
      loja: 'Loja Exemplo',
      titulo: 'Air Fryer 4L Antiaderente 1500W',
      preco: 299.9,
      precoOriginal: 349.9,
      desconto: 14, // fica de fora com o filtro padrão de 20%
      link: 'https://example.com/airfryer',
      imagem: '',
    },
    {
      id: 'exemplo:3',
      titulo: 'Lavadora e Desobstruidora De Alta Pressão Wap Ousada Ultra 110V',
      marca: 'Wap',
      loja: 'Loja Oficial do ML',
      preco: 509,
      precoOriginal: 978,
      desconto: 48,
      parcelas: { quantidade: 8, valor: 63.63, semJuros: true },
      avisos: ['⚠ Oferta exclusiva Meli+'],
      link: 'https://example.com/lavadora',
      imagem: '',
    },
  ];
}
