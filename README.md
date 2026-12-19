# ⚡ PromoBotGT

**Encontra promoções na Shopee, no AliExpress e no Mercado Livre e publica sozinho no seu Canal do WhatsApp**, com seu link de afiliado e mensagens caprichadas. Tudo controlado por um painel no navegador.

## ⬇️ Baixar e abrir

O PromoBotGT é **portátil**: não instala nada no computador. Ele baixa o que precisa (inclusive um Node.js só dele) para uma pasta, e para remover é só apagar essa pasta.

### 🪟 Windows

**[👉 Baixar o PromoBotGT (ZIP)](https://github.com/TheGusXdev/promobotgt/archive/refs/heads/main.zip)**

1. Extraia o ZIP (botão direito › **Extrair tudo**) numa pasta que você vai manter (ex.: Documentos).
2. Abra a pasta e dê dois cliques em **`PromoBotGT.exe`** (o ícone verde com o raio). Ele precisa ficar **dentro** da pasta.
3. Na primeira vez ele instala tudo sozinho. Depois abre o **painel no navegador**.
4. Ele fica no **ícone ⚡ perto do relógio** (sem janela preta). Clique com o botão direito no ícone para:
   - **Abrir painel** (ou dê dois cliques no ícone)
   - **Procurar atualizações**: mostra o que mudou e pergunta se você quer instalar
   - **Encerrar**: pergunta se quer desconectar o WhatsApp ou manter conectado

Para abrir outro dia, é o mesmo `PromoBotGT.exe`. As atualizações ficam sempre na mesma pasta.

> Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações › Executar assim mesmo**.

**Outro jeito, sem baixar nada pelo navegador:** aperte a tecla **Windows**, digite **PowerShell**, aperte **Enter**, cole o comando abaixo e aperte **Enter**. Ele prepara tudo na pasta **PromoBotGT** (na sua pasta de usuário) e cria o atalho **PromoBotGT** na Área de Trabalho.

```powershell
irm https://raw.githubusercontent.com/TheGusXdev/promobotgt/main/scripts/baixar.ps1 | iex
```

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
3. **Lojas**: em **Configurações › Configurar lojas**, cole suas chaves da Shopee, do AliExpress ou do Mercado Livre e clique em **Salvar** (ele já confere se as chaves funcionam).
4. **Modo teste**: o PromoBotGT começa em modo teste (nada vai para o canal). Quando estiver tudo ✅, desligue a chave **Modo teste** no topo e confirme.

Deixe o computador ligado e o PromoBotGT aberto (o ícone perto do relógio). Ele busca e publica sozinho.

**Mercado Livre:** como o ML não tem API para gerar link de afiliado, as ofertas dele vão para a aba **Aprovar ML**. Você gera o link no Gerador de links do ML, cola e clica em **Aprovar e enviar**. A Shopee e o AliExpress são 100% automáticos.

### Extras (opcionais)

- **Horário de postar** (Configurações › Gerenciamento de posts): ex.: só das 08:00 às 23:00. Fora dele a fila espera.
- **Canais e grupos** (Configurações › Canais e grupos): divulgue em canais e grupos do WhatsApp e no Telegram, cada tipo na sua parte da tela. Cada destino pode receber só alguns temas (ex.: um canal só de Informática, outro só de Roupas). Sem tema, recebe de tudo.
- **Vários números** (Configurações › Gerenciar números): conecte até 5 números extras, cada um com o próprio QR Code e um nome, e escolha por qual número cada canal ou grupo recebe. Os envios ficam divididos. Mais números não evitam bloqueio: poste com calma em cada um.
- **Telegram**: crie um bot no [@BotFather](https://t.me/BotFather), cole o token em Onde postar, coloque o bot como administrador do canal e adicione o @ do canal.
- **Marca na foto** (Configurações › Gerenciamento de posts): ligue a chave, envie a sua logo e escreva o seu @. O bot coloca um selo num canto da foto de cada oferta. A logo fica salva (também na sua pasta de usuário, como `promobotgt-logo.png`).

> ⚠️ Use um **número de WhatsApp só para o bot**. O PromoBotGT se conecta como o WhatsApp Web, e o WhatsApp pode bloquear números que enviam mensagens demais.

## 💾 Suas configurações ficam guardadas

Tudo o que você salva no painel (chaves da Shopee, AliExpress e Mercado Livre, canal, filtros e chamadas) fica guardado sozinho no arquivo **promobotgt.conf**, na sua pasta de usuário (ex.: `C:\Users\voce\promobotgt.conf`). Quando você abre o PromoBotGT, ele lê esse arquivo e já vem tudo preenchido.

- Funciona para qualquer pessoa: cada um tem o seu próprio arquivo, no próprio computador.
- Não se perde ao atualizar nem ao baixar o PromoBotGT de novo.
- Para levar para outro computador, copie o seu promobotgt.conf para a pasta de usuário de lá (o botão **Configurações › Inicialização › Mostrar o arquivo** mostra onde ele está).
- O [promobotgt.conf.example](promobotgt.conf.example) mostra os campos, caso queira preencher à mão.

> 🔒 O promobotgt.conf tem as suas senhas: ele nunca vai para o GitHub e você não deve compartilhar com ninguém.

Ideias para as próximas versões: [ROADMAP.md](ROADMAP.md).

## Problemas comuns

- **O painel não abriu**: abra `http://localhost:3000` no navegador.
- **"A porta 3000 já está em uso"**: o PromoBotGT já está aberto (veja o ícone perto do relógio; ele pode estar na setinha ^ dos ícones escondidos).
- **O ícone sumiu de repente**: o PromoBotGT parou. Abra o PromoBotGT.exe (ou o atalho PromoBotGT) de novo; os detalhes do erro ficam em `data\bandeja.log`, dentro da pasta do PromoBotGT.
- **WhatsApp desconectado**: clique em **Conectar WhatsApp** e leia o QR de novo.
- **Não posta no canal**: confira se o modo teste está desligado e se o número é dono ou admin do canal.

---

Desenvolvido por **GT** ([@TheGusXdev](https://github.com/TheGusXdev)).
