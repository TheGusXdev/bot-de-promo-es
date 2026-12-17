# PromoBotGT.exe

Código do `PromoBotGT.exe`, que abre o PromoBotGT com dois cliques, sem janela preta. Ele fica **dentro da pasta do bot** (a do ZIP) e só abre o ícone da bandeja (`scripts\bandeja.ps1`). Se faltar o Node.js, abre o `iniciar.bat`, que instala e mostra o andamento.

O .exe da raiz é exatamente o mesmo arquivo que já funcionava (sem ser barrado pelo antivírus). Por isso ele não é gerado de novo a cada mudança: um .exe novo, sem assinatura digital, pode ser marcado como vírus pelo Windows Defender. Só mude ele se for preciso, e teste antes no Windows.

O `preparar.ps1` desta pasta é a janela de preparação usada pelo `scripts\baixar.ps1` (instalação pelo comando do PowerShell).

Para gerar de novo (precisa do Go 1.22+, em qualquer sistema):

```sh
cd launcher
# Ícone, versão e manifesto do .exe (windres vem no pacote binutils-mingw-w64)
x86_64-w64-mingw32-windres --preprocessor=cpp -c 65001 -i recursos.rc -O coff -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H=windowsgui -s -w -buildid=" -o ../PromoBotGT.exe .
```
