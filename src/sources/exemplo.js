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
 * }
 */
export const nome = 'exemplo';

export async function buscarOfertas() {
  return [
    {
      id: 'exemplo:1',
      loja: 'Loja Exemplo',
      titulo: 'Fone de Ouvido Bluetooth TWS com Cancelamento de Ruído',
      preco: 79.9,
      precoOriginal: 199.9,
      desconto: 60,
      link: 'https://example.com/fone',
      imagem: '',
    },
    {
      id: 'exemplo:2',
      loja: 'Loja Exemplo',
      titulo: 'Air Fryer 4L Antiaderente 1500W',
      preco: 299.9,
      precoOriginal: 349.9,
      desconto: 14,
      link: 'https://example.com/airfryer',
      imagem: '',
    },
    {
      id: 'exemplo:3',
      loja: 'Loja Exemplo',
      titulo: 'Smartwatch Esportivo à Prova d\'Água',
      preco: 129.9,
      precoOriginal: 259.9,
      desconto: 50,
      link: 'https://example.com/smartwatch',
      imagem: '',
    },
  ];
}
