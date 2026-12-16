# ⚡ PromoBotGT

**Encontra promoções na Shopee, no AliExpress e no Mercado Livre e publica sozinho no seu Canal do WhatsApp**, com seu link de afiliado e mensagens caprichadas. Tudo controlado por um painel no navegador.

## ⬇️ Baixar e instalar

### [👉 Baixar o instalador do PromoBotGT (Windows)](https://github.com/TheGusXdev/promobotgt/releases/latest/download/PromoBotGT-Setup.exe)

1. Abra o **PromoBotGT-Setup.exe** e clique em **Instalar**. Ele baixa tudo sozinho (não precisa instalar o Node.js nem nada antes).
2. No fim, o PromoBotGT abre e o **painel aparece no navegador**. Ele também cria atalhos na Área de Trabalho e no Menu Iniciar.
3. Para desinstalar: **Configurações do Windows › Aplicativos instalados › PromoBotGT › Desinstalar**.

Já usava o PromoBotGT numa pasta (ZIP)? O instalador traz o seu WhatsApp conectado e as suas configurações sozinho. Depois é só apagar a pasta antiga.

<details><summary>Sem instalador (ZIP, ou no Mac/Linux)</summary>

[Baixe o ZIP](https://github.com/TheGusXdev/promobotgt/archive/refs/heads/main.zip), extraia e dê dois cliques em **`PromoBotGT.exe`** (no Mac/Linux: `./iniciar.sh`). Na primeira vez ele instala o que falta.

</details>

Para abrir outro dia, use o atalho **PromoBotGT**. Quando sair uma versão nova, ele mostra o que mudou e pergunta se você quer atualizar.

> Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações > Executar assim mesmo**.

![Painel do PromoBotGT](docs/painel.png)

## Como usar

O painel guia você em 4 passos:

1. **Número do WhatsApp**: clique em **Conectar WhatsApp** e leia o QR Code com o celular do bot.
2. **Canal**: cole o link do seu canal e envie uma mensagem de teste.
3. **Lojas**: em **Configurações › Lojas e afiliados**, cole suas chaves da Shopee, do AliExpress ou do Mercado Livre e clique em **Salvar** (ele já confere se as chaves funcionam).
4. **Modo teste**: o PromoBotGT começa em modo teste (nada vai para o canal). Quando estiver tudo ✅, desligue a chave **Modo teste** no topo e confirme.

Deixe o computador ligado e o PromoBotGT aberto (o ícone perto do relógio). Ele busca e publica sozinho.

**Mercado Livre:** como o ML não tem API para gerar link de afiliado, as ofertas dele vão para a aba **Aprovar ML**. Você gera o link no Gerador de links do ML, cola e clica em **Aprovar e enviar**. A Shopee e o AliExpress são 100% automáticos.

> ⚠️ Use um **número de WhatsApp só para o bot**. O PromoBotGT se conecta como o WhatsApp Web, e o WhatsApp pode bloquear números que enviam mensagens demais.

## 💾 Suas configurações ficam guardadas

Tudo o que você salva no painel (chaves da Shopee, AliExpress e Mercado Livre, canal, filtros e chamadas) fica guardado sozinho no arquivo **promobotgt.conf**, na sua pasta de usuário (ex.: `C:\Users\voce\promobotgt.conf`). Quando você abre o PromoBotGT, ele lê esse arquivo e já vem tudo preenchido.

- Funciona para qualquer pessoa: cada um tem o seu próprio arquivo, no próprio computador.
- Não se perde ao atualizar nem ao baixar o PromoBotGT de novo.
- Para levar para outro computador, copie o seu promobotgt.conf para a pasta de usuário de lá (o botão **Configurações › Automático › Mostrar o arquivo** mostra onde ele está).
- O [promobotgt.conf.example](promobotgt.conf.example) mostra os campos, caso queira preencher à mão.

> 🔒 O promobotgt.conf tem as suas senhas: ele nunca vai para o GitHub e você não deve compartilhar com ninguém.

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoBotGT já está aberto (veja o ícone perto do relógio; ele pode estar na setinha ^ dos ícones escondidos).
- **O ícone sumiu de repente**: o PromoBotGT parou. Abra o `PromoBotGT.exe` de novo; os detalhes do erro ficam em `data\bandeja.log`.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o modo teste está desligado e se o número é dono ou admin do canal.

---

Desenvolvido por **GT** ([@TheGusXdev](https://github.com/TheGusXdev)).
