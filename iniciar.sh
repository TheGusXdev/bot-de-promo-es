#!/usr/bin/env bash
# Bot de Promoções (Mac e Linux): rode ./iniciar.sh  (ou: bash iniciar.sh)
# Na primeira vez ele instala tudo sozinho. Depois só abre o bot e o painel.
# Deixe esta janela aberta: fechar = desligar o bot.
set -e
cd "$(dirname "$0")"

if [ ! -f package.json ] || [ ! -f src/index.js ]; then
  echo "Este arquivo precisa ficar DENTRO da pasta do bot."
  echo "Baixe o projeto inteiro no GitHub (Code > Download ZIP), extraia e rode o iniciar.sh de dentro da pasta."
  exit 1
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
