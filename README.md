# Bot de Promoções para Canal do WhatsApp

Bot que busca promoções (Shopee, Mercado Livre e outras lojas que você quiser adicionar), filtra as melhores e publica automaticamente num **Canal do WhatsApp**. Tudo é controlado por um **painel no navegador**.

## ⬇️ Baixar e abrir

### [👉 Clique aqui para baixar o bot (ZIP)](https://github.com/TheGusXdev/bot-de-promo-es/archive/refs/heads/main.zip)

(Se o link não funcionar: aqui no topo da página, botão verde **Code > Download ZIP**. Como o repositório é privado, você precisa estar logado no GitHub.)

1. Extraia o ZIP (botão direito > **Extrair tudo**).
2. Abra a pasta e dê dois cliques em **`iniciar.bat`** (no Mac/Linux: `./iniciar.sh`).
3. Pronto: na primeira vez ele instala tudo sozinho e depois abre o **painel no navegador**.

É sempre o mesmo arquivo: para abrir o bot de novo outro dia, dois cliques no `iniciar.bat`.

> Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações > Executar assim mesmo**. Isso aparece para qualquer arquivo baixado da internet que não seja de uma empresa conhecida.

![Painel do bot](docs/painel.png)

> ⚠️ **Leia antes:** a API oficial do WhatsApp **não publica em Canais**. Este bot usa o [Baileys](https://baileys.wiki), uma biblioteca **não oficial** que se conecta como se fosse o WhatsApp Web. Funciona, mas o WhatsApp pode bloquear o número. Por isso:
> - use um **número dedicado** para o bot (um chip só para isso), nunca o seu pessoal;
> - não exagere na quantidade de mensagens (o padrão é no máximo 5 por rodada, com 20 s entre elas).

---

## Como funciona

A cada X minutos (padrão: 30) o bot faz uma **rodada**:

1. **Procura** ofertas nas lojas marcadas (Shopee, Mercado Livre...) usando as suas palavras-chave, por exemplo "fone bluetooth".
2. **Filtra**: só ficam ofertas com o desconto mínimo que você escolheu, abaixo do preço máximo e que **não foram enviadas** nos últimos dias. As de maior desconto vão primeiro, no máximo 5 por rodada.
3. **Escreve** a mensagem com título, preço "de/por", % de desconto e o seu **link de afiliado**.
4. **Publica** no seu Canal do WhatsApp, com uma pausa entre uma mensagem e outra.

Exemplo de mensagem:

```
*PREÇÃO PARCELADO NESSA WAP*

✅ Lavadora e Desobstruidora De Alta Pressão Wap Ousada Ultra 110V

DE ~R$ 978,00~
🔥*POR R$ 509,00* em até 8x de R$ 63,63 sem juros 🔥

⚠ Oferta exclusiva Meli+

🔗 https://mercadolivre.com/sec/seu-link
Loja Oficial do ML
```

No WhatsApp os `*asteriscos*` viram **negrito** e os `~tis~` viram ~~riscado~~.

- A **chamada** do topo muda a cada oferta (ex.: "PREÇÃO PARCELADO NESSA WAP", "50% OFF, CORRE! 🏃", "ACHADINHO DO DIA 👀"). Ela usa a marca, o desconto e o parcelamento quando a loja informa.
- **Parcelamento**, **frete grátis** e **Loja Oficial** aparecem quando a loja informa (hoje o Mercado Livre informa; a API da Shopee não traz parcelas nem marca).
- Você troca as chamadas e coloca uma linha extra no fim de toda mensagem no painel, em **Configurações > Texto das mensagens**, com o botão **Ver exemplo** para conferir antes.

Enquanto você não for afiliado, use a loja **Exemplo** (ofertas falsas) com o **modo teste** ligado: as mensagens aparecem no painel e nada vai para o WhatsApp. Ofertas de exemplo nunca são enviadas ao canal de verdade.

---

## O que você precisa

- Um computador (Windows, Mac ou Linux) com internet. O instalador baixa o **Node.js** se faltar.
- Um **número de WhatsApp só para o bot**, com o celular por perto para conectar uma vez.
- Um **Canal do WhatsApp** em que esse número seja **dono ou admin**.
- Depois: conta de **afiliado Shopee** (e/ou Mercado Livre) para ofertas reais e comissão.

---

## O que o `iniciar.bat` faz

Um arquivo só faz tudo, e é seguro abrir quantas vezes quiser:

1. Se faltar o **Node.js**, instala (no Windows pelo `winget`; se não der, abre o site para você baixar).
2. Instala ou atualiza as dependências do bot (na primeira vez leva 1 ou 2 minutos; depois é rápido).
3. Cria o arquivo de configurações `.env` se ainda não existir.
4. Liga o bot e abre o **painel** no navegador (`http://localhost:3000`).

Se você usa git: `git clone https://github.com/TheGusXdev/bot-de-promo-es.git` e rode o `iniciar` da pasta.

---

## O que é automático

Depois de conectar o número e escolher o canal, você não precisa fazer mais nada:

- **Busca e publica sozinho** no intervalo escolhido, sem repetir ofertas.
- **Selos automáticos** na mensagem, a partir dos dados da loja: 📉 menor preço que já vimos (o bot guarda o histórico de preços), 🚚 frete grátis, ⚡ FULL, 🏅 loja oficial, 🛍️ Shopee Mall, 🔥 +X mil vendidos, ⭐ nota.
- **Chamada diferente** em cada mensagem, usando marca, desconto e parcelamento.
- **Reconecta o WhatsApp** sozinho se a internet cair.
- **Volta ligado** quando você abre de novo (se estava ligado quando fechou).
- **Abre junto com o Windows**: ative no painel, no quadro "Automático".
- **Atualiza sozinho**: toda vez que você abre o `iniciar.bat`, ele baixa a versão nova do bot (se tiver), sem mexer nas suas configurações (`.env`), no login do WhatsApp (`auth/`) e no histórico (`data/`).

### Atualização automática com repositório privado

Se o repositório do bot for **privado**, o GitHub só deixa baixar com um token:

1. No GitHub: foto do perfil > **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Em **Repository access**, escolha **Only select repositories** e marque `bot-de-promo-es`.
3. Em **Permissions > Contents**, escolha **Read-only**. Gere e copie o token.
4. No arquivo `.env` da pasta do bot, coloque: `GITHUB_TOKEN=o_token_que_você_copiou`

Se o repositório for público, nada disso é necessário. Para desligar a atualização: `ATUALIZACAO_AUTOMATICA=false` no `.env`.

---

## Como usar o painel

Siga os passos numerados na coluna da esquerda:

**1. Número do WhatsApp**
Clique em **Conectar WhatsApp**. Aparece um QR Code: no celular do bot, vá em **Configurações > Aparelhos conectados > Conectar um aparelho** e leia o QR.
Não consegue ler o QR? Abra "Conecte pelo número", digite o número do bot com DDI e DDD (ex.: `55 11 91234-5678`) e clique em **Gerar código**. No celular, escolha **Conectar com número de telefone** e digite o código que aparecer.
Isso só precisa ser feito uma vez: depois o bot reconecta sozinho.

**2. Canal**
No WhatsApp, abra o canal > toque no nome dele > **Compartilhar** > **Copiar link**. Cole no painel e clique em **Salvar canal**. Depois clique em **Enviar mensagem de teste** e confira se ela chegou no canal.

**3. Configurações**
- **Enviar de verdade para o canal**: desmarcado = modo teste.
- **O que buscar**, **desconto mínimo**, **preço máximo**, **de quanto em quanto tempo** e **quantas por rodada**.
- **Lojas**: marque Shopee e/ou Mercado Livre quando tiver as chaves (em "Chaves de afiliado").
- **Texto das mensagens**: as chamadas (uma por linha) e uma linha extra opcional para o fim. Clique em **Ver exemplo** para ver como fica.
- Clique em **Salvar configurações**. Vale na hora, sem reiniciar.

**Controles no topo**
- **Ligar bot / Pausar bot**: liga ou pausa as buscas automáticas. Se você fechar o programa com o bot ligado, ele volta ligado quando você abrir de novo.
- **Rodar agora**: faz uma busca na hora, sem esperar o intervalo.

**Coluna da direita**
- Totais de mensagens enviadas e erros, horário da última e da próxima busca.
- **Mensagens**: tudo o que foi enviado (ou gerado no modo teste), com o texto completo.
- **Atividade**: o que o bot está fazendo, passo a passo.

O painel só abre no seu próprio computador: ninguém na internet consegue acessar.

---

## Posso deixar rodando no meu computador?

Sim. Funciona bem para começar. Só precisa:

- **Deixar o computador ligado e a janela preta do bot aberta.** Pode fechar o navegador; o bot continua. Fechou a janela ou desligou o PC, o bot para (e quando você abrir de novo ele lembra o que já enviou).
- **Impedir que o PC durma:** no Windows, *Configurações > Sistema > Energia > Suspensão: Nunca* (quando ligado na tomada). No Mac, *Ajustes > Bateria/Energia > Impedir repouso automático*.
- **Internet estável.** Se a conexão cair, o bot reconecta sozinho.

Quando quiser que ele rode 24h sem depender do seu PC, veja "Deixar rodando 24h em um servidor" mais abaixo.

> ⚠️ A pasta `auth/` guarda o login do WhatsApp do bot. Não envie para ninguém e não suba para o GitHub (ela já está no `.gitignore`).

---

## Ligando as lojas (quando você for afiliado)

### Shopee

1. Cadastre-se em <https://affiliate.shopee.com.br> e espere a aprovação.
2. No painel de afiliado da Shopee, procure **Open API** e gere seu **App ID** e **Secret**.
3. No painel do bot: **Configurações > Chaves de afiliado**, cole os dois, marque a loja **Shopee**, desmarque **Exemplo** e salve.

A API da Shopee já devolve o link com o **seu código de afiliado**, então toda venda pelo canal conta para você.

### Mercado Livre (experimental)

1. Cadastre-se no programa de afiliados do Mercado Livre.
2. Crie um app em <https://developers.mercadolivre.com.br> e gere um **access token**.
3. No painel do bot: cole o token e sua etiqueta de afiliado em **Chaves de afiliado** e marque a loja **Mercado Livre**.

O Mercado Livre **não tem API pública para gerar link de afiliado**. O bot adiciona sua etiqueta ao link, mas confirme no painel de afiliados do ML se o formato do link está certo para a sua conta. O token do ML também expira (a cada ~6 h); renovar automaticamente é um próximo passo.

### Adicionar outra loja

Crie um arquivo em `src/sources/` que exporte `nome` e `buscarOfertas()` (veja o formato da oferta em `src/sources/exemplo.js`), registre em `src/sources/index.js` e adicione a caixinha em `src/painel/index.html`.

---

## Deixar rodando 24h em um servidor

Para o bot não depender do seu PC, use uma **VPS** (ex.: Oracle Cloud tem plano gratuito; outras saem por ~R$ 20 a 40/mês).

O jeito mais simples: configure tudo no seu PC pelo painel (número, canal, lojas) e depois copie a pasta do projeto, **incluindo `auth/` e `.env`**, para o servidor. Lá, rode:

```bash
npm install
npm install -g pm2
ABRIR_NAVEGADOR=false pm2 start src/index.js --name bot-promocoes
pm2 save
pm2 startup   # faz o bot voltar quando o servidor reiniciar
pm2 logs bot-promocoes   # ver o que está acontecendo
```

O painel do servidor só aceita acesso local. Para usá-lo do seu PC, abra um túnel SSH: `ssh -L 3000:localhost:3000 usuario@ip-do-servidor` e acesse `http://localhost:3000`.

---

## Configurações avançadas (`.env`)

O painel grava tudo no arquivo `.env`. Você não precisa mexer nele, mas pode:

| Variável | Padrão | O que faz |
|---|---|---|
| `PAINEL_PORTA` | `3000` | Porta do painel |
| `BOT_LIGADO` | `false` | Se o bot começa ligado ao abrir |
| `WHATSAPP_CHANNEL_JID` | — | ID do canal (termina em `@newsletter`) |
| `DRY_RUN` | `true` | `true` = modo teste; `false` envia de verdade |
| `INTERVALO_MINUTOS` | `30` | De quanto em quanto tempo busca ofertas |
| `MAX_POR_RODADA` | `5` | Máximo de posts por rodada |
| `ESPERA_ENTRE_ENVIOS_SEGUNDOS` | `20` | Pausa entre um post e outro |
| `DESCONTO_MINIMO` | `20` | Só publica ofertas com pelo menos X% de desconto |
| `PRECO_MAXIMO` | `0` | Preço máximo (0 = sem limite) |
| `NAO_REPETIR_HORAS` | `72` | Não repete o mesmo produto nesse período |
| `FONTES` | `exemplo` | Lojas: `exemplo`, `shopee`, `mercadolivre` |
| `PALAVRAS_CHAVE` | — | O que buscar, separado por vírgula |
| `ATUALIZACAO_AUTOMATICA` | `true` | Baixa a versão nova ao abrir |
| `GITHUB_TOKEN` | — | Só para atualizar com repositório privado |
| `CHAMADAS` | (padrão) | Chamadas das mensagens, separadas por `\|`. Marcadores: `{MARCA}` `{DESCONTO}` `{PARCELADO}` `{PARCELAS}` |
| `RODAPE` | — | Linha extra no fim de toda mensagem |

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | Abre o bot e o painel (o mesmo que `iniciar.bat`/`iniciar.sh`) |
| `npm run teste-seco` | Uma rodada no terminal, sem painel e sem enviar nada |
| `npm test` | Roda os testes |

## Estrutura do projeto

```
src/
  index.js          ponto de partida: abre o painel e conecta o WhatsApp
  bot.js            motor: rodadas (busca → filtra → escreve → publica), ligar/pausar, histórico
  config.js         configurações (lê e grava o .env)
  filter.js         regras de filtro (desconto, preço, repetidos)
  format.js         texto da mensagem
  store.js          o que já foi enviado (data/enviados.json)
  whatsapp.js       conexão com o WhatsApp (Baileys): QR, código, canal, envio
  selos.js          selos automáticos (frete grátis, FULL, menor preço...)
  inicializacao.js  "abrir junto com o Windows"
  painel/
    servidor.js     servidor local do painel e sua API
    index.html      a página do painel
  sources/
    exemplo.js      ofertas falsas para teste
    shopee.js       API de afiliados da Shopee
    mercadolivre.js busca do Mercado Livre (experimental)
scripts/
  atualizar.js      atualização automática (roda ao abrir)
  teste-seco.js     uma rodada no terminal, sem enviar
data/               histórico de envios, preços e mensagens (criado automaticamente)
iniciar.bat / iniciar.sh     instalam o que faltar e abrem o bot e o painel (Windows / Mac e Linux)
```

## Problemas comuns

- **O painel não abriu sozinho**: abra o navegador e vá em `http://localhost:3000`.
- **"A porta 3000 já está em uso"**: o bot já está aberto em outra janela. Feche a outra ou use essa.
- **"O WhatsApp foi desconectado pelo celular"**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o número do bot é dono/admin do canal, se "Enviar de verdade" está marcado e use **Enviar mensagem de teste**.
- **"Só a loja Exemplo está marcada"**: as ofertas de exemplo só funcionam no modo teste. Marque Shopee ou Mercado Livre para enviar de verdade.
- **Shopee retorna erro de assinatura**: confira App ID e Secret e se o relógio do computador está certo.
