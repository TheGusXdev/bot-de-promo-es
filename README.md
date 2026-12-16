# ⚡ PromoZap

**Encontra promoções na Shopee, no AliExpress e no Mercado Livre e publica sozinho no seu Canal do WhatsApp**, com seu link de afiliado e mensagens caprichadas. Tudo controlado por um painel no navegador.

## ⬇️ Baixar e abrir

### [👉 Clique aqui para baixar o PromoZap (ZIP)](https://github.com/TheGusXdev/promozap/archive/refs/heads/main.zip)

1. Extraia o ZIP (botão direito > **Extrair tudo**).
2. Abra a pasta e dê dois cliques em **`iniciar.bat`** (no Mac/Linux: `./iniciar.sh`).
3. Na primeira vez ele instala tudo sozinho. Depois abre o **painel no navegador**.

Para abrir outro dia, é o mesmo arquivo. Ele também se atualiza sozinho.

> Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações > Executar assim mesmo**.

![Painel do PromoZap](docs/painel.png)

## Como usar

O painel guia você em 4 passos:

1. **Número do WhatsApp**: clique em **Conectar WhatsApp** e leia o QR Code com o celular do bot.
2. **Canal**: cole o link do seu canal e envie uma mensagem de teste.
3. **Lojas**: em **Configurações › Lojas e afiliados**, cole suas chaves da Shopee, do AliExpress ou do Mercado Livre e clique em **Salvar** (ele já confere se as chaves funcionam).
4. **Modo teste**: o PromoZap começa em modo teste (nada vai para o canal). Quando estiver tudo ✅, desligue a chave **Modo teste** no topo e confirme.

Deixe o computador ligado e a janela do PromoZap aberta. Ele busca e publica sozinho.

**Mercado Livre:** como o ML não tem API para gerar link de afiliado, as ofertas dele vão para a aba **Aprovar ML**. Você gera o link no Gerador de links do ML, cola e clica em **Aprovar e enviar**. A Shopee e o AliExpress são 100% automáticos.

> ⚠️ Use um **número de WhatsApp só para o bot**. O PromoZap se conecta como o WhatsApp Web, e o WhatsApp pode bloquear números que enviam mensagens demais.

## 💾 Suas configurações ficam guardadas

Tudo o que você salva no painel (chaves da Shopee, AliExpress e Mercado Livre, canal, filtros e chamadas) fica guardado sozinho no arquivo **promozap.conf**, na sua pasta de usuário (ex.: `C:\Users\voce\promozap.conf`). Quando você abre o PromoZap, ele lê esse arquivo e já vem tudo preenchido.

- Funciona para qualquer pessoa: cada um tem o seu próprio arquivo, no próprio computador.
- Não se perde ao atualizar nem ao baixar o PromoZap de novo.
- Para levar para outro computador, copie o seu promozap.conf para a pasta de usuário de lá (o botão **Configurações › Automático › Mostrar o arquivo** mostra onde ele está).
- O [promozap.conf.example](promozap.conf.example) mostra os campos, caso queira preencher à mão.

> 🔒 O promozap.conf tem as suas senhas: ele nunca vai para o GitHub e você não deve compartilhar com ninguém.

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoZap já está aberto em outra janela.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o modo teste está desligado e se o número é dono ou admin do canal.
