#!/usr/bin/env bash
# Bot de Promoções (Mac e Linux): rode ./iniciar.sh  (ou: bash iniciar.sh)
# Na primeira vez ele baixa e instala tudo sozinho. Depois só abre o bot e o painel.
# Deixe esta janela aberta: fechar = desligar o bot.
set -e
cd "$(dirname "$0")"

# Arquivo baixado sozinho? Então o projeto fica em ~/bot-de-promocoes
if [ ! -f package.json ] || [ ! -f src/index.js ]; then
  PASTA="$HOME/bot-de-promocoes"
  if [ ! -f "$PASTA/package.json" ]; then
    echo "Baixando o Bot de Promoções para $PASTA ..."
    mkdir -p "$PASTA"
    curl -fsSL https://codeload.github.com/TheGusXdev/bot-de-promo-es/tar.gz/refs/heads/main \
      | tar -xz -C "$PASTA" --strip-components=1
  fi
  cd "$PASTA"
fi

versao_node() { node -v 2>/dev/null | sed 's/v\([0-9]*\).*/\1/'; }
if [ -z "$(versao_node)" ] || [ "$(versao_node)" -lt 20 ]; then
  echo "Node.js 20 ou mais novo não encontrado. Instalando..."
  if command -v brew >/dev/null 2>&1; then
    brew install node
  elif command -v apt-get >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs
  else
    echo "Não consegui instalar sozinho. Baixe o Node.js (versão LTS) em https://nodejs.org e rode este arquivo de novo."
    exit 1
  fi
fi

echo "Verificando dependências..."
npm install --no-fund --no-audit --loglevel=error || [ -d node_modules/baileys ]
[ -f .env ] || cp .env.example .env

exec npm start
