#!/usr/bin/env bash
# PromoBotGT para Mac e Linux (portátil).
# Baixa o PromoBotGT e um Node.js próprio para uma pasta só (padrão: ~/PromoBotGT),
# cria um atalho para abrir e já abre. Nada é instalado no sistema.
# Para remover, é só apagar a pasta (e o atalho).
#
# Uso (cole no Terminal):
#   curl -fsSL https://raw.githubusercontent.com/TheGusXdev/promobotgt/main/scripts/baixar.sh | bash
# Outra pasta: ... | PROMOBOTGT_PASTA="$HOME/Apps/PromoBotGT" bash
set -euo pipefail

REPO="${PROMOBOTGT_REPO:-TheGusXdev/promobotgt}"
DESTINO="${PROMOBOTGT_PASTA:-$HOME/PromoBotGT}"
ok() { printf '  \033[32m✓\033[0m %s\n' "$1"; }
passo() { printf '  \033[36m●\033[0m %s\n' "$1"; }
erro() { printf '  \033[31m!\033[0m %s\n' "$1"; exit 1; }

case "$(uname -s)" in
  Darwin) so=darwin ;;
  Linux) so=linux ;;
  *) erro "Sistema não suportado: $(uname -s). No Windows, use o comando do README (PowerShell)." ;;
esac
case "$(uname -m)" in
  x86_64 | amd64) arq=x64 ;;
  arm64 | aarch64) arq=arm64 ;;
  *) erro "Processador não suportado: $(uname -m)." ;;
esac
command -v curl >/dev/null || erro "Precisa do curl instalado."
command -v tar >/dev/null || erro "Precisa do tar instalado."

printf '\n  \033[32m⚡\033[0m \033[1mPromoBotGT\033[0m  \033[2m· desenvolvido por GT\033[0m\n'
printf '  \033[2m%s\033[0m\n' "──────────────────────────────────────────────"
passo "Pasta: $DESTINO"
mkdir -p "$DESTINO"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# 1. Node.js próprio (só na primeira vez)
if [ ! -x "$DESTINO/node/bin/node" ]; then
  passo "Baixando o Node.js..."
  curl -fsSL https://nodejs.org/dist/index.json -o "$tmp/index.json" || erro "Não deu para falar com o nodejs.org. Confira a internet."
  versao="$(grep -o '{"version":"v[0-9.]*"[^{}]*"lts":"[^"]*"' "$tmp/index.json" | head -1 | sed -E 's/.*"version":"(v[0-9.]+)".*/\1/' || true)"
  [ -n "$versao" ] || erro "Não achei a versão do Node.js. Confira a internet."
  curl -fL# "https://nodejs.org/dist/$versao/node-$versao-$so-$arq.tar.gz" -o "$tmp/node.tar.gz"
  mkdir -p "$tmp/node"
  tar -xzf "$tmp/node.tar.gz" -C "$tmp/node" --strip-components=1
  rm -rf "$DESTINO/node"
  mv "$tmp/node" "$DESTINO/node"
  ok "Node.js $versao"
fi
export PATH="$DESTINO/node/bin:$PATH"

# 2. PromoBotGT (versão mais nova publicada; sem nenhuma, a main)
passo "Baixando o PromoBotGT..."
tag="$(curl -fsSI "https://github.com/$REPO/releases/latest" | tr -d '\r' | sed -n 's|^[Ll]ocation: .*/releases/tag/||p' || true)"
ref="refs/heads/main"
[ -n "$tag" ] && ref="refs/tags/$tag"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$ref" -o "$tmp/app.tar.gz"
mkdir -p "$tmp/app" "$DESTINO/app"
tar -xzf "$tmp/app.tar.gz" -C "$tmp/app" --strip-components=1
# Mantém o que é seu: configurações, WhatsApp, histórico e dependências.
for item in "$tmp/app"/* "$tmp/app"/.[!.]*; do
  [ -e "$item" ] || continue
  nome="$(basename "$item")"
  case "$nome" in .env | auth | data | node_modules | promobotgt.conf) continue ;; esac
  rm -rf "${DESTINO:?}/app/$nome"
  cp -R "$item" "$DESTINO/app/$nome"
done
mkdir -p "$DESTINO/app/data"
[ -n "$tag" ] && printf '{"tag":"%s"}\n' "$tag" > "$DESTINO/app/data/versao.json"
ok "PromoBotGT ${tag:-(versão em desenvolvimento)}"

# 3. Arquivos que ele usa
passo "Preparando os arquivos (pode levar um minuto)..."
cd "$DESTINO/app"
npm install --omit=dev --omit=optional --no-fund --no-audit --loglevel=error >/dev/null 2>&1 || [ -d node_modules/baileys ] || erro "Não deu para baixar os arquivos (npm). Confira a internet e rode de novo."
[ -f .env ] || cp .env.example .env
chmod +x iniciar.sh
ok "Tudo pronto"

# 4. Atalho para abrir
if [ "$so" = darwin ]; then
  atalho="$HOME/Desktop/PromoBotGT.command"
  printf '#!/bin/bash\nexec "%s/app/iniciar.sh"\n' "$DESTINO" > "$atalho"
  chmod +x "$atalho"
  ok "Atalho na Mesa: PromoBotGT.command (dois cliques para abrir)"
else
  apps="$HOME/.local/share/applications"
  mkdir -p "$apps"
  cat > "$apps/promobotgt.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=PromoBotGT
Comment=Promoções no seu Canal do WhatsApp
Exec="$DESTINO/app/iniciar.sh"
Path=$DESTINO/app
Icon=$DESTINO/app/assets/logo.svg
Terminal=true
Categories=Network;
DESKTOP
  chmod +x "$apps/promobotgt.desktop"
  ok "Atalho no menu de aplicativos: PromoBotGT"
fi

printf '\n  Para abrir outro dia: use o atalho, ou rode %s/app/iniciar.sh\n\n' "$DESTINO"
passo "Abrindo o PromoBotGT..."
sleep 1
# Veio por "curl | bash"? Devolve o teclado para ele.
if (exec < /dev/tty) 2>/dev/null; then exec "$DESTINO/app/iniciar.sh" < /dev/tty; else exec "$DESTINO/app/iniciar.sh"; fi
