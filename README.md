# Bot de Promoções para Canal do WhatsApp

Bot que busca promoções (Shopee, Mercado Livre e outras lojas que você quiser adicionar), filtra as melhores e publica automaticamente num **Canal do WhatsApp**.

```
 Fontes de ofertas  ──►  Filtro  ──►  Mensagem formatada  ──►  Canal do WhatsApp
 (Shopee, ML...)        (desconto mínimo,                        (via Baileys)
                         sem repetidos)
```

> ⚠️ **Leia antes:** a API oficial do WhatsApp (Cloud API) **não publica em Canais**. Este bot usa o [Baileys](https://baileys.wiki), uma biblioteca **não oficial** que se conecta como se fosse o WhatsApp Web. Funciona, mas o WhatsApp pode bloquear o número. Por isso:
> - use um **número dedicado** para o bot (um chip só para isso), nunca o seu pessoal;
> - não exagere na quantidade de mensagens (o padrão é no máximo 5 por rodada, com 20 s entre elas).

---

## O que você precisa

| Item | Para quê |
|---|---|
| Computador com **Node.js 20 ou mais novo** | Rodar o bot ([baixar Node.js](https://nodejs.org)) |
| Um **número de WhatsApp só para o bot** | É ele que vai postar no canal |
| Um **Canal do WhatsApp** | Onde as promoções aparecem. O número do bot precisa ser **dono ou admin** |
| Conta de **afiliado Shopee** (depois) | Para ganhar comissão e buscar ofertas pela API |
| Conta de **afiliado Mercado Livre** (opcional) | Idem |
| Um lugar ligado 24h (depois) | VPS ou um PC que fique ligado (ver "Deixar rodando 24h") |

Dá para começar **sem** ser afiliado: o bot vem com uma fonte de `exemplo` para você testar tudo.

---

## Passo a passo

### 1. Baixar e instalar

```bash
git clone https://github.com/TheGusXdev/bot-de-promo-es.git
cd bot-de-promo-es
npm install
cp .env.example .env
```

(No Windows, se o `cp` não funcionar, copie o arquivo `.env.example` e renomeie a cópia para `.env`.)

### 2. Testar sem enviar nada

```bash
npm run teste-seco
```

Você vai ver no terminal as mensagens que *seriam* enviadas, usando as ofertas de exemplo. Nada vai para o WhatsApp.

### 3. Criar o canal

No celular do **número do bot**: WhatsApp > aba **Atualizações** > **+** > **Criar canal**. Depois abra o canal > **Compartilhar** > copie o link (algo como `https://whatsapp.com/channel/0029Va...`).

Se preferir criar o canal no seu número pessoal, adicione o número do bot como **admin** do canal.

### 4. Conectar o bot ao WhatsApp e descobrir o ID do canal

```bash
npm run descobrir-canal -- https://whatsapp.com/channel/SEU_CODIGO
```

1. Vai aparecer um **QR Code** no terminal.
2. No celular do número do bot: **Configurações > Aparelhos conectados > Conectar um aparelho** e leia o QR.
3. O script mostra algo como `WHATSAPP_CHANNEL_JID=120363xxxxxxxx@newsletter`.
4. Cole essa linha no seu `.env`.

A sessão fica salva na pasta `auth/` e não precisa ler o QR de novo. **Nunca compartilhe nem suba essa pasta para o GitHub** (ela já está no `.gitignore`): quem tiver ela consegue usar o seu WhatsApp.

### 5. Ligar de verdade

No `.env`, troque `DRY_RUN=true` para `DRY_RUN=false` e rode:

```bash
npm start
```

O bot busca ofertas agora e depois a cada `INTERVALO_MINUTOS`.

---

## Configurações (`.env`)

| Variável | Padrão | O que faz |
|---|---|---|
| `WHATSAPP_CHANNEL_JID` | — | ID do canal (termina em `@newsletter`) |
| `DRY_RUN` | `true` | `true` só mostra no terminal; `false` envia de verdade |
| `INTERVALO_MINUTOS` | `30` | De quanto em quanto tempo busca ofertas |
| `MAX_POR_RODADA` | `5` | Máximo de posts por rodada |
| `ESPERA_ENTRE_ENVIOS_SEGUNDOS` | `20` | Pausa entre um post e outro |
| `DESCONTO_MINIMO` | `20` | Só publica ofertas com pelo menos X% de desconto |
| `PRECO_MAXIMO` | `0` | Preço máximo (0 = sem limite) |
| `NAO_REPETIR_HORAS` | `72` | Não repete o mesmo produto nesse período |
| `FONTES` | `exemplo` | Fontes usadas: `exemplo`, `shopee`, `mercadolivre` |
| `PALAVRAS_CHAVE` | — | O que buscar nas lojas, separado por vírgula |

---

## Ligando as lojas (quando você for afiliado)

### Shopee

1. Cadastre-se em <https://affiliate.shopee.com.br> e espere a aprovação.
2. No painel, procure **Open API** e gere seu **App ID** e **Secret**.
3. No `.env`:
   ```
   FONTES=shopee
   SHOPEE_APP_ID=seu_app_id
   SHOPEE_SECRET=seu_secret
   PALAVRAS_CHAVE=fone bluetooth,air fryer,smartwatch
   ```

A API da Shopee já devolve o link com o **seu código de afiliado**, então toda venda pelo canal conta para você.

### Mercado Livre (experimental)

1. Cadastre-se no programa de afiliados do Mercado Livre.
2. Crie um app em <https://developers.mercadolivre.com.br> e gere um **access token**.
3. No `.env`:
   ```
   FONTES=shopee,mercadolivre
   MERCADOLIVRE_ACCESS_TOKEN=seu_token
   MERCADOLIVRE_TAG_AFILIADO=sua_etiqueta
   ```

O Mercado Livre **não tem API pública para gerar link de afiliado**. O bot adiciona sua etiqueta ao link, mas confirme no painel de afiliados do ML se o formato do link está certo para a sua conta. O token do ML também expira (a cada ~6 h); renovar automaticamente é um próximo passo.

### Adicionar outra loja

Crie um arquivo em `src/sources/` que exporte `nome` e `buscarOfertas()` (veja o formato da oferta em `src/sources/exemplo.js`) e registre em `src/sources/index.js`.

---

## Deixar rodando 24h

O bot precisa ficar ligado. Opções:

- **VPS barata** (ex.: Oracle Cloud tem plano gratuito; outras saem por ~R$ 20 a 40/mês). Recomendado.
- **Seu próprio PC** ligado direto (funciona para começar).

Para manter rodando e reiniciar sozinho se cair, use o **pm2**:

```bash
npm install -g pm2
pm2 start src/index.js --name bot-promocoes
pm2 save
pm2 startup   # faz o bot voltar quando o servidor reiniciar
pm2 logs bot-promocoes   # ver o que está acontecendo
```

Faça o passo 4 (QR Code) **no próprio servidor**, ou copie a pasta `auth/` para lá.

---

## Estrutura do projeto

```
src/
  index.js          rotina principal (busca → filtra → envia, em loop)
  config.js         lê as configurações do .env
  filter.js         regras de filtro (desconto, preço, repetidos)
  format.js         texto da mensagem
  store.js          histórico do que já foi enviado (data/enviados.json)
  whatsapp.js       conexão com o WhatsApp (Baileys) e envio
  sources/
    exemplo.js      ofertas falsas para teste
    shopee.js       API de afiliados da Shopee
    mercadolivre.js busca do Mercado Livre (experimental)
scripts/
  descobrir-canal.js  conecta e mostra o ID do canal
test/               testes (npm test)
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run teste-seco` | Uma rodada só mostrando no terminal |
| `npm run descobrir-canal -- <link>` | Conecta no WhatsApp e mostra o ID do canal |
| `npm start` | Liga o bot |
| `npm test` | Roda os testes |

## Problemas comuns

- **"Sessão desconectada pelo celular"**: apague a pasta `auth/` e rode o passo 4 de novo.
- **Não posta no canal**: confira se o número do bot é dono/admin do canal e se o `WHATSAPP_CHANNEL_JID` termina em `@newsletter`.
- **Shopee retorna erro de assinatura**: confira `SHOPEE_APP_ID` e `SHOPEE_SECRET` e se o relógio do computador está certo.
