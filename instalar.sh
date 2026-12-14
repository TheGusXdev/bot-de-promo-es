#!/usr/bin/env bash
# Instalador do Bot de Promoções (Mac e Linux).
# Uso: ./instalar.sh   (ou: bash instalar.sh)
set -e
cd "$(dirname "$0")"

echo "=== Instalando o Bot de Promoções ==="

versao_node() { node -v 2>/dev/null | sed 's/v\([0-9]*\).*/\1/'; }

if [ -z "$(versao_node)" ] || [ "$(versao_node)" -lt 20 ]; then
  echo "Node.js 20 ou mais novo não encontrado. Tentando instalar..."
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
echo "Node.js $(node -v) ok."

echo "Baixando as dependências (pode levar 1 ou 2 minutos)..."
npm install --no-fund --no-audit

[ -f .env ] || cp .env.example .env
chmod +x iniciar.sh 2>/dev/null || true

echo ""
echo "Pronto! Abrindo o painel no navegador..."
echo "(Nas próximas vezes, para abrir o bot, rode: ./iniciar.sh)"
exec ./iniciar.sh
