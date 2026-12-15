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
3. **Lojas**: em **Configurações › Lojas e afiliados**, cole suas chaves da Shopee, do AliExpress ou do Mercado Livre e clique em **Testar busca**.
4. **Liberar envio**: o PromoZap começa em modo teste. Quando estiver tudo ✅, clique em **🚀 Liberar envio**.

Deixe o computador ligado e a janela do PromoZap aberta. Ele busca e publica sozinho.

**Mercado Livre:** como o ML não tem API para gerar link de afiliado, as ofertas dele vão para a aba **Fila do ML**. Você gera o link no Gerador de links do ML, cola e clica em **Aprovar e enviar**. A Shopee e o AliExpress são 100% automáticos.

> ⚠️ Use um **número de WhatsApp só para o bot**. O PromoZap se conecta como o WhatsApp Web, e o WhatsApp pode bloquear números que enviam mensagens demais.

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoZap já está aberto em outra janela.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o envio está liberado e se o número é dono ou admin do canal.
