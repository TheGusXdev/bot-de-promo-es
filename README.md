# ⚡ PromoZap

**Encontra promoções na Shopee e no Mercado Livre e publica sozinho no seu Canal do WhatsApp**, com seu link de afiliado, mensagens caprichadas e um painel no navegador para controlar tudo.

## ⬇️ Baixar e abrir

### [👉 Clique aqui para baixar o PromoZap (ZIP)](https://github.com/TheGusXdev/bot-de-promo-es/archive/refs/heads/main.zip)

1. Extraia o ZIP (botão direito > **Extrair tudo**).
2. Abra a pasta e dê dois cliques em **`iniciar.bat`** (no Mac/Linux: `./iniciar.sh`).
3. Na primeira vez ele instala tudo sozinho. Depois abre o **painel no navegador**.

É sempre o mesmo arquivo: para abrir outro dia, dois cliques no `iniciar.bat`. Ele também **se atualiza sozinho**.

> Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações > Executar assim mesmo**. Isso aparece para qualquer arquivo baixado da internet que não seja de uma empresa conhecida.

![Painel do PromoZap](docs/painel.png)

> ⚠️ A API oficial do WhatsApp **não publica em Canais**. O PromoZap usa o [Baileys](https://baileys.wiki), uma biblioteca **não oficial** que se conecta como o WhatsApp Web. Funciona, mas o WhatsApp pode bloquear o número. Use um **número só para o bot** e não exagere na quantidade de mensagens (o padrão é no máximo 5 por rodada, com 20 s entre elas).

---

## Primeiros passos no painel

O painel guia você em 4 passos (coluna da esquerda):

1. **Número do WhatsApp**: clique em **Conectar WhatsApp** e leia o QR Code no celular do bot (*Configurações > Aparelhos conectados > Conectar um aparelho*). Não consegue ler? Use "Conecte pelo número" e digite o código que aparecer.
2. **Canal**: cole o link do canal (*abra o canal > nome > Compartilhar > Copiar link*), clique em **Salvar canal** e depois em **Enviar mensagem de teste**.
3. **Lojas**: na aba **Lojas e afiliados**, cole suas chaves e clique em **Testar busca**. Você vê os produtos que chegaram, o preço, os selos, o link de afiliado e como a mensagem vai ficar. Se veio produto, a loja fica marcada como testada e é ligada nas buscas.
4. **Liberar envio**: o PromoZap começa em **modo teste** (nada vai para o WhatsApp). Quando os 3 passos acima estiverem ✅, clique em **🚀 Liberar envio**. Dá para voltar ao modo teste quando quiser.

No topo: **Ligar/Pausar bot** e **Rodar agora** (busca na hora). À direita: mensagens enviadas, erros e tudo o que o bot está fazendo.

### Abas

| Aba | Para quê |
|---|---|
| **Painel** | Conectar, escolher canal, liberar envio, o que buscar (palavras, desconto mínimo, preço máximo, intervalo) e acompanhar |
| **Lojas e afiliados** | Colar as chaves da Shopee e do Mercado Livre, testar e ver os produtos antes de liberar |
| **Texto das mensagens** | Editar as chamadas e uma linha extra no fim, com prévia de como fica no WhatsApp |

---

## Como funciona

A cada X minutos (padrão: 30) o PromoZap:

1. **Procura** ofertas nas lojas ligadas, com as suas palavras-chave.
2. **Filtra**: desconto mínimo, preço máximo, sem repetir o que já foi enviado. Maiores descontos primeiro.
3. **Escreve** a mensagem com chamada, preço DE/POR, parcelamento, selos e seu link de afiliado.
4. **Publica** no canal, com uma pausa entre uma mensagem e outra.

Exemplo:

```
*PREÇÃO PARCELADO NESSA WAP*

✅ Lavadora e Desobstruidora De Alta Pressão Wap Ousada Ultra 110V

DE ~R$ 978,00~
🔥*POR R$ 509,00* em até 8x de R$ 63,63 sem juros 🔥

📉 Menor preço que já vimos
⚡ Enviado pelo FULL (chega rápido)

🔗 https://mercadolivre.com/sec/seu-link
Loja Oficial do ML
```

## O que é automático

- **Busca e publica sozinho** no intervalo escolhido, sem repetir ofertas.
- **Selos** a partir dos dados da loja: 📉 menor preço que já vimos, 🚚 frete grátis, ⚡ FULL, 🏅 loja oficial, 🛍️ Shopee Mall, 🔥 +X mil vendidos, ⭐ nota.
- **Chamada diferente** em cada mensagem, usando marca, desconto e parcelamento.
- **Reconecta o WhatsApp** se a internet cair e **volta ligado** quando você abre de novo.
- **Abre junto com o Windows** (botão no quadro "Automático").
- **Atualiza sozinho** a cada abertura, sem mexer nas suas configurações (`.env`), no login do WhatsApp (`auth/`) e no histórico (`data/`). Para desligar: `ATUALIZACAO_AUTOMATICA=false` no `.env`.

---

## Chaves de afiliado

### Shopee

1. Cadastre-se em <https://affiliate.shopee.com.br> e espere a aprovação.
2. No painel de afiliado, menu **Open API**: gere o **App ID** e o **Secret**.
3. No PromoZap, aba **Lojas e afiliados**: cole e clique em **Testar busca**.

Os links da Shopee já saem com a sua comissão.

### Mercado Livre (experimental)

1. Cadastre-se no programa de afiliados do Mercado Livre.
2. Crie um app em <https://developers.mercadolivre.com.br> e gere um **access token** (ele vence a cada ~6 h).
3. No PromoZap, aba **Lojas e afiliados**: cole o token e sua etiqueta de afiliado e clique em **Testar busca**.

O Mercado Livre não tem API pública para gerar link de afiliado: o PromoZap adiciona sua etiqueta ao link. Confira no painel de afiliados do ML se o formato está certo para a sua conta.

---

## Deixar rodando

**No seu computador:** deixe o PC ligado (sem suspensão) e a janela do PromoZap aberta. Pode fechar o navegador; o bot continua. No Windows: *Configurações > Sistema > Energia > Suspensão: Nunca*.

**Num servidor (24h):** configure tudo no seu PC e copie a pasta inteira, **incluindo `auth/` e `.env`**, para uma VPS (ex.: Oracle Cloud tem plano gratuito). Lá:

```bash
npm install
npm install -g pm2
ABRIR_NAVEGADOR=false pm2 start src/index.js --name promozap
pm2 save && pm2 startup
```

O painel só aceita acesso local. Para usar o do servidor: `ssh -L 3000:localhost:3000 usuario@ip-do-servidor` e abra `http://localhost:3000`.

> ⚠️ A pasta `auth/` é o login do WhatsApp do bot. Não envie para ninguém (ela já fica fora do GitHub pelo `.gitignore`).

---

## Estrutura do projeto

```
iniciar.bat / iniciar.sh   abrem o PromoZap (instalam e atualizam o que faltar)
src/
  index.js                 ponto de partida
  config.js                configurações (lê e grava o .env)
  bot/                     o motor
    motor.js               rodadas: busca → filtra → escreve → publica
    filtro.js              desconto mínimo, preço máximo, sem repetidos
    mensagem.js            texto da mensagem e chamadas
    selos.js               selos automáticos
    historico.js           o que já foi enviado e menor preço visto
  lojas/                   de onde vêm as ofertas
    shopee.js  mercadolivre.js  exemplo.js
  whatsapp/conexao.js      conexão com o WhatsApp (QR, código, canal, envio)
  painel/                  painel no navegador (servidor.js + index.html)
  sistema/                 abrir com o Windows e versão instalada
scripts/
  atualizar.js             atualização automática
  teste-seco.js            uma rodada no terminal, sem enviar
test/                      testes (npm test)
docs/                      imagens do README
.env.example               modelo de configurações
```

Criados ao usar (ficam fora do GitHub): `.env` (configurações), `auth/` (login do WhatsApp), `data/` (histórico).

### Adicionar outra loja

Crie um arquivo em `src/lojas/` que exporte `nome`, `titulo`, `configurada()` e `buscarPorPalavra(palavra)` (veja o formato da oferta em `src/lojas/exemplo.js`) e registre em `src/lojas/index.js`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | Abre o PromoZap e o painel (o mesmo que o `iniciar`) |
| `npm run teste-seco` | Uma rodada no terminal, sem painel e sem enviar |
| `npm test` | Roda os testes |

## Configurações (`.env`)

O painel grava tudo no `.env`; você não precisa mexer nele. Principais variáveis:

| Variável | Padrão | O que faz |
|---|---|---|
| `PAINEL_PORTA` | `3000` | Porta do painel |
| `DRY_RUN` | `true` | `true` = modo teste; `false` = envio liberado |
| `BOT_LIGADO` | `false` | Se o bot começa ligado ao abrir |
| `INTERVALO_MINUTOS` | `30` | De quanto em quanto tempo busca |
| `MAX_POR_RODADA` | `5` | Máximo de posts por rodada |
| `DESCONTO_MINIMO` | `20` | Desconto mínimo em % |
| `PRECO_MAXIMO` | `0` | Preço máximo (0 = sem limite) |
| `NAO_REPETIR_HORAS` | `72` | Não repete o mesmo produto nesse período |
| `PALAVRAS_CHAVE` | — | O que buscar, separado por vírgula |
| `FONTES` | `exemplo` | Lojas ligadas: `shopee`, `mercadolivre`, `exemplo` |
| `CHAMADAS` / `RODAPE` | — | Texto das mensagens (veja a aba no painel) |
| `ATUALIZACAO_AUTOMATICA` | `true` | Baixa a versão nova ao abrir |

## Problemas comuns

- **O painel não abriu sozinho**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoZap já está aberto em outra janela.
- **"O WhatsApp foi desconectado pelo celular"**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Teste da loja deu erro**: a mensagem diz o motivo (chave errada, token vencido, sem internet). Corrija na aba **Lojas e afiliados** e teste de novo.
- **Não posta no canal**: confira se o envio está liberado, se o número é dono/admin do canal e use **Enviar mensagem de teste**.
