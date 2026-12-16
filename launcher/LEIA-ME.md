# PromoBotGT.exe

Código do `PromoBotGT.exe` (o atalho com ícone que abre o PromoBotGT sem janela preta).
Ele só abre o `scripts/bandeja.ps1` (ou o `iniciar.bat` na primeira vez); o bot continua sendo o mesmo.

Para gerar de novo (precisa do Go 1.22+, em qualquer sistema):

```sh
cd launcher
# Ícone, versão e manifesto do .exe (windres vem no pacote binutils-mingw-w64)
x86_64-w64-mingw32-windres --preprocessor=cpp -c 65001 -i recursos.rc -O coff -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H=windowsgui -s -w -buildid=" -o ../PromoBotGT.exe .
```
