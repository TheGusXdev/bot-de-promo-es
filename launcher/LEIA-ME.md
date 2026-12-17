# PromoBotGT.exe

> ⚠️ O .exe não é mais distribuído: sem assinatura digital, o Chrome e o Windows Defender barram ele como vírus. No Windows, o PromoBotGT é baixado pelo `scripts/baixar.ps1` (comando no README), que usa o mesmo `preparar.ps1` daqui. O código fica guardado para quando houver um certificado de assinatura.

Código do `PromoBotGT.exe`, o PromoBotGT **portátil** para Windows. É um arquivo só, que abre sem janela preta.

- **Sozinho em qualquer pasta:** na primeira vez, abre a janela do `preparar.ps1` (que vai dentro do .exe). Ela baixa a versão mais nova do PromoBotGT e um Node.js próprio para `PromoBotGT-arquivos\{app,node}`, ao lado do .exe, e traz o WhatsApp e as configurações de uma pasta antiga, se achar uma. Depois disso, ele só abre.
- **Dentro da pasta do bot** (ZIP/git): abre direto o `scripts/bandeja.ps1` (ícone perto do relógio).

O bot continua sendo o mesmo. Nada é instalado no Windows, e para remover é só apagar o .exe e a pasta `PromoBotGT-arquivos`.

Para gerar de novo (precisa do Go 1.22+, em qualquer sistema):

```sh
cd launcher
# Ícone, versão e manifesto do .exe (windres vem no pacote binutils-mingw-w64)
x86_64-w64-mingw32-windres --preprocessor=cpp -c 65001 -i recursos.rc -O coff -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H=windowsgui -s -w -buildid=" -o ../PromoBotGT.exe .
```

Depois de gerar o .exe, atualize também o .zip que o README usa para o download (o Chrome barra menos um .zip do que um .exe solto):

```sh
cd .. && rm -f PromoBotGT-Windows.zip && TZ=UTC touch -t 202612170000 PromoBotGT.exe && zip -X -9 PromoBotGT-Windows.zip PromoBotGT.exe
```

