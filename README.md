# ⚡ PromoBotGT

**Encontra promoções na Shopee, no AliExpress e no Mercado Livre e publica sozinho no seu Canal do WhatsApp**, com seu link de afiliado e mensagens caprichadas. Tudo controlado por um painel no navegador.

## ⬇️ Baixar e abrir

O PromoBotGT é **portátil**: não instala nada no computador. Ele baixa o que precisa (inclusive um Node.js só dele) para uma pasta, e para remover é só apagar essa pasta.

### 🪟 Windows

**[👉 Baixar o PromoBotGT (Windows, .zip)](https://github.com/TheGusXdev/promobotgt/raw/main/PromoBotGT-Windows.zip)**

1. Abra o .zip, arraste o **PromoBotGT.exe** para uma pasta que você vai manter (ex.: Documentos) e dê dois cliques.

> 🛡️ O PromoBotGT ainda não tem assinatura digital (ela é paga), então o navegador e o Windows podem desconfiar dele por ser novo:
> - **Chrome bloqueou o download**: abra os downloads (Ctrl+J) e clique em **Manter** (ou em ⋮ › **Fazer o download do arquivo não verificado**). O .zip costuma ser menos barrado que o .exe solto.
> - **"O Windows protegeu o computador"**: clique em **Mais informações › Executar assim mesmo**. Só aparece na primeira vez.
>
> Também dá para baixar o [.exe direto](https://github.com/TheGusXdev/promobotgt/raw/main/PromoBotGT.exe).

2. Na primeira vez ele baixa tudo sozinho para a pasta **PromoBotGT-arquivos**, ao lado dele. Depois abre o **painel no navegador**.
3. Ele fica no **ícone ⚡ perto do relógio** (sem janela preta). Clique com o botão direito no ícone para:
   - **Abrir painel** (ou dê dois cliques no ícone)
   - **Procurar atualizações**: mostra o que mudou e pergunta se você quer instalar
   - **Encerrar**: pergunta se quer desconectar o WhatsApp ou manter conectado

Para abrir outro dia, é o mesmo **PromoBotGT.exe**. Já usava o PromoBotGT numa pasta (ZIP)? Na primeira vez, o .exe traz o seu WhatsApp conectado e as suas configurações sozinho.

### 🍎 Mac

Abra o **Terminal** (Aplicativos › Utilitários › Terminal), cole a linha abaixo e aperte Enter:

```sh
curl -fsSL https://raw.githubusercontent.com/TheGusXdev/promobotgt/main/scripts/baixar.sh | bash
```

Ele baixa tudo para a pasta **PromoBotGT** (na sua pasta de usuário), cria o atalho **PromoBotGT.command** na Mesa e já abre. Para abrir outro dia, dê dois cliques nesse atalho e deixe a janela do Terminal aberta enquanto o bot roda.

### 🐧 Linux

No terminal:

```sh
curl -fsSL https://raw.githubusercontent.com/TheGusXdev/promobotgt/main/scripts/baixar.sh | bash
```

Ele baixa tudo para `~/PromoBotGT`, cria o atalho **PromoBotGT** no menu de aplicativos e já abre. Para abrir outro dia, use o atalho ou rode `~/PromoBotGT/app/iniciar.sh`.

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

### Extras (opcionais)

- **Horário de postar** (Configurações › Busca e filtros): ex.: só das 08:00 às 23:00. Fora dele a fila espera.
- **Onde postar** (Configurações › Onde postar): poste em mais canais e grupos do WhatsApp e no Telegram. Cada destino pode receber só alguns temas (ex.: um canal só de Informática, outro só de Roupas). Sem tema, recebe de tudo.
- **Telegram**: crie um bot no [@BotFather](https://t.me/BotFather), cole o token em Onde postar, coloque o bot como administrador do canal e adicione o @ do canal.
- **Marca na foto** (Configurações › Marca na foto): ligue a chave, envie a sua logo e escreva o seu @. O bot coloca um selo num canto da foto de cada oferta. A logo fica salva (também na sua pasta de usuário, como `promobotgt-logo.png`).

> ⚠️ Use um **número de WhatsApp só para o bot**. O PromoBotGT se conecta como o WhatsApp Web, e o WhatsApp pode bloquear números que enviam mensagens demais.

## 💾 Suas configurações ficam guardadas

Tudo o que você salva no painel (chaves da Shopee, AliExpress e Mercado Livre, canal, filtros e chamadas) fica guardado sozinho no arquivo **promobotgt.conf**, na sua pasta de usuário (ex.: `C:\Users\voce\promobotgt.conf`). Quando você abre o PromoBotGT, ele lê esse arquivo e já vem tudo preenchido.

- Funciona para qualquer pessoa: cada um tem o seu próprio arquivo, no próprio computador.
- Não se perde ao atualizar nem ao baixar o PromoBotGT de novo.
- Para levar para outro computador, copie o seu promobotgt.conf para a pasta de usuário de lá (o botão **Configurações › Automático › Mostrar o arquivo** mostra onde ele está).
- O [promobotgt.conf.example](promobotgt.conf.example) mostra os campos, caso queira preencher à mão.

> 🔒 O promobotgt.conf tem as suas senhas: ele nunca vai para o GitHub e você não deve compartilhar com ninguém.

Ideias para as próximas versões: [ROADMAP.md](ROADMAP.md).

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoBotGT já está aberto (veja o ícone perto do relógio; ele pode estar na setinha ^ dos ícones escondidos).
- **Dei dois cliques no .exe e nada aconteceu**: o Windows pode ter barrado. Se aparecer "O Windows protegeu o computador", clique em **Mais informações › Executar assim mesmo**. Se o antivírus apagou o arquivo, libere o PromoBotGT.exe nele. Se der erro ao abrir, o .exe mostra o motivo; os detalhes ficam em `PromoBotGT-arquivos\app\data\abrir.log`.
- **O ícone sumiu de repente**: o PromoBotGT parou. Abra o `PromoBotGT.exe` de novo; os detalhes do erro ficam em `PromoBotGT-arquivos\app\data\bandeja.log`.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o modo teste está desligado e se o número é dono ou admin do canal.

---

Desenvolvido por **GT** ([@TheGusXdev](https://github.com/TheGusXdev)).
