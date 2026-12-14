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

## Como funciona

A cada X minutos (padrão: 30) o bot faz uma **rodada**:

1. **Procura** ofertas nas lojas ligadas (Shopee, Mercado Livre...) usando as suas palavras-chave, por exemplo "fone bluetooth".
2. **Filtra**: só ficam ofertas com o desconto mínimo que você escolheu, abaixo do preço máximo e que **não foram enviadas** nos últimos dias. As de maior desconto vão primeiro, no máximo 5 por rodada.
3. **Escreve** a mensagem com título, preço "de/por", % de desconto e o seu **link de afiliado**.
4. **Publica** no seu Canal do WhatsApp, com uma pausa entre uma mensagem e outra.

Exemplo de mensagem:

```
🔥 *Fone de Ouvido Bluetooth TWS com Cancelamento de Ruído*

De ~R$ 199,90~
💰 Por *R$ 79,90* (60% OFF)
🏬 Shopee

🛒 https://s.shopee.com.br/seu-link

_Preço sujeito a alteração a qualquer momento._
```

Enquanto você não for afiliado, o bot usa **ofertas de exemplo** e fica em **modo teste** (mostra as mensagens na tela e não envia nada).

---

## O que você precisa

- Um computador (Windows, Mac ou Linux) com internet. O instalador baixa o **Node.js** se faltar.
- Um **número de WhatsApp só para o bot** e o celular com esse número (para ler o QR Code uma vez).
- Um **Canal do WhatsApp** em que esse número seja **dono ou admin**.
- Depois: conta de **afiliado Shopee** (e/ou Mercado Livre) para ofertas reais e comissão.

---

## Instalação (um clique)

1. Baixe o projeto: no GitHub, botão verde **Code > Download ZIP**, e extraia a pasta.
   (Se você usa git: `git clone https://github.com/TheGusXdev/bot-de-promo-es.git`.)
2. Rode o instalador:
   - **Windows:** dê dois cliques em **`instalar.bat`**.
     Se ele instalar o Node.js, feche a janela e dê dois cliques de novo.
   - **Mac/Linux:** abra o Terminal na pasta e rode `./instalar.sh`.
3. Responda as perguntas do assistente:
   - o que buscar (palavras-chave), desconto mínimo e de quanto em quanto tempo buscar;
   - se já tem as chaves da Shopee (pode responder "n" por enquanto);
   - se quer conectar o WhatsApp agora. Se sim, cole o link do canal
     (no canal: **Compartilhar > copiar link**) e leia o QR Code que aparece:
     no celular do bot, **Configurações > Aparelhos conectados > Conectar um aparelho**.

Pronto. Para mudar alguma resposta depois, rode o instalador de novo (ou `npm run configurar`).

---

## Como usar

| Quero... | Windows | Mac/Linux |
|---|---|---|
| Ligar o bot | dois cliques em **`iniciar.bat`** | `./iniciar.sh` |
| Desligar o bot | fechar a janela (ou Ctrl+C) | Ctrl+C |
| Ver uma rodada sem enviar nada | `npm run teste-seco` | `npm run teste-seco` |
| Mudar configurações | rodar `instalar.bat` de novo | `npm run configurar` |

Enquanto o bot está ligado, a janela mostra o que ele está fazendo: quantas ofertas achou, quantas passaram no filtro e quais foram enviadas.

Dica: crie o canal e teste primeiro com **poucos seguidores** (só você), para ver se as mensagens estão do jeito que você quer.

---

## Posso deixar rodando no meu computador?

Sim. Funciona bem para começar. Só precisa:

- **Deixar o computador ligado e a janela do bot aberta.** Fechou a janela ou desligou o PC, o bot para (e volta de onde parou quando você ligar de novo; ele lembra o que já enviou).
- **Impedir que o PC durma:** no Windows, *Configurações > Sistema > Energia > Suspensão: Nunca* (quando ligado na tomada). No Mac, *Ajustes > Bateria/Energia > Impedir repouso automático*.
- **Internet estável.** Se a conexão cair, o bot reconecta sozinho.

Quando quiser que ele rode 24h sem depender do seu PC, veja "Deixar rodando 24h em um servidor" mais abaixo.

> ⚠️ A pasta `auth/` guarda o login do WhatsApp do bot. Não envie para ninguém e não suba para o GitHub (ela já está no `.gitignore`).

---

## Instalação manual (se preferir)

```bash
npm install
cp .env.example .env     # depois edite o .env
npm run teste-seco       # testa sem enviar
npm run descobrir-canal -- https://whatsapp.com/channel/SEU_CODIGO   # QR Code + ID do canal
npm start                # liga (com DRY_RUN=false no .env)
```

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
3. Rode o instalador de novo e responda "s" na pergunta da Shopee. Ou edite o `.env` direto:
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

## Deixar rodando 24h em um servidor

Para o bot não depender do seu PC, use uma **VPS** (ex.: Oracle Cloud tem plano gratuito; outras saem por ~R$ 20 a 40/mês) e rode `./instalar.sh` nela.

Para manter rodando e reiniciar sozinho se cair, use o **pm2**:

```bash
npm install -g pm2
pm2 start src/index.js --name bot-promocoes
pm2 save
pm2 startup   # faz o bot voltar quando o servidor reiniciar
pm2 logs bot-promocoes   # ver o que está acontecendo
```

Leia o QR Code **no próprio servidor** (pelo instalador), ou copie a pasta `auth/` do seu PC para lá.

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
  configurar.js       assistente de configuração (o instalador chama ele)
  descobrir-canal.js  conecta e mostra o ID do canal
  teste-seco.js       uma rodada sem enviar
instalar.bat / instalar.sh   instaladores (Windows / Mac e Linux)
iniciar.bat / iniciar.sh     ligam o bot
test/               testes (npm test)
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run configurar` | Assistente de configuração (perguntas) |
| `npm run teste-seco` | Uma rodada só mostrando no terminal |
| `npm run descobrir-canal -- <link>` | Conecta no WhatsApp e mostra o ID do canal |
| `npm start` | Liga o bot |
| `npm test` | Roda os testes |

## Problemas comuns

- **"Sessão desconectada pelo celular"**: apague a pasta `auth/` e rode o instalador de novo e conecte o WhatsApp.
- **Não posta no canal**: confira se o número do bot é dono/admin do canal e se o `WHATSAPP_CHANNEL_JID` termina em `@newsletter`.
- **Shopee retorna erro de assinatura**: confira `SHOPEE_APP_ID` e `SHOPEE_SECRET` e se o relógio do computador está certo.
