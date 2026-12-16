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

## ⚡ Configurar rápido com o promozap.conf

Cada pessoa pode ter o seu próprio **promozap.conf**: um arquivo com as suas chaves de API, IDs de afiliado, canal e preferências. Numa instalação nova (ou em outro computador), é só colocar ele na pasta do PromoZap e abrir: tudo já vem preenchido.

- **Jeito fácil:** configure tudo pelo painel e clique em **Configurações › Automático › Salvar no promozap.conf**. Guarde esse arquivo num lugar seguro.
- **Jeito manual:** copie o [promozap.conf.example](promozap.conf.example), renomeie para `promozap.conf` e preencha.
- Ele pode ficar na pasta do PromoZap ou na sua pasta de usuário (ex.: `C:\Users\voce\promozap.conf`).
- O que você mudar depois pelo painel continua valendo. Se você mudar um valor no promozap.conf, ele passa por cima na próxima vez que abrir.

> 🔒 O promozap.conf tem as suas senhas: ele nunca vai para o GitHub e você não deve compartilhar com ninguém.

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoZap já está aberto em outra janela.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o modo teste está desligado e se o número é dono ou admin do canal.
