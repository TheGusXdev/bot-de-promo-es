# PromoBotGT-Setup.exe

O instalador do PromoBotGT. Ele leva dentro o `instalador.ps1` (a janela de instalação) e o `promobotgt.ico`.

O que ele faz no computador da pessoa:
1. Baixa a versão mais nova publicada (GitHub Releases) e um Node.js próprio (nodejs.org), sem precisar instalar nada antes.
2. Instala em `%LOCALAPPDATA%\Programs\PromoBotGT` (pasta `app` e pasta `node`), sem pedir administrador.
3. Se achar um PromoBotGT antigo (aberto, no "abrir com o Windows" ou em Downloads/Área de Trabalho/Documentos), traz o `.env`, a sessão do WhatsApp (`auth`) e o histórico (`data`).
4. Cria os atalhos (Menu Iniciar e Área de Trabalho) e o registro em "Aplicativos instalados", com Desinstalar (`PromoBotGT.exe --desinstalar`, que usa `scripts/desinstalar.ps1`).

Para gerar de novo (Go 1.22+ e windres do pacote binutils-mingw-w64):

```sh
cd instalador
cp ../assets/promobotgt.ico .
x86_64-w64-mingw32-windres --preprocessor=cpp -c 65001 -i recursos.rc -O coff -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H=windowsgui -s -w -buildid=" -o PromoBotGT-Setup.exe .
```

O `PromoBotGT-Setup.exe` vai anexado a cada versão publicada em Releases.
