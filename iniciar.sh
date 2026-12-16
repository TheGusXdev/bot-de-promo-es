#!/usr/bin/env bash
# PromoBotGT (Mac e Linux): rode ./iniciar.sh  (ou: bash iniciar.sh)
# Na primeira vez ele instala tudo sozinho. Depois só abre o bot e o painel.
# Deixe esta janela aberta: fechar = desligar o bot.
set -e
cd "$(dirname "$0")"
# Se a atualização automática trouxe um iniciar.sh novo, troca e reabre.
if [ -f iniciar.sh.novo ]; then mv iniciar.sh.novo iniciar.sh; chmod +x iniciar.sh; exec bash iniciar.sh; fi

if [ ! -f package.json ] || [ ! -f src/index.js ]; then
  echo "Este arquivo precisa ficar DENTRO da pasta do bot."
  echo "Baixe o projeto inteiro no GitHub (Code > Download ZIP), extraia e rode o iniciar.sh de dentro da pasta."
  exit 1
fi

# Portátil (baixado pelo scripts/baixar.sh): usa o Node.js próprio, na pasta node ao lado da pasta app.
if [ -x ../node/bin/node ]; then PATH="$(cd .. && pwd)/node/bin:$PATH"; export PATH; fi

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

# Tela inicial + atualização (pergunta antes; mantém .env, auth e data)
clear 2>/dev/null || true
node scripts/atualizar.js
if [ -f iniciar.sh.novo ]; then mv iniciar.sh.novo iniciar.sh; chmod +x iniciar.sh; exec bash iniciar.sh; fi

printf '  \033[36m●\033[0m Preparando os arquivos...\n'
npm install --omit=dev --omit=optional --no-fund --no-audit --loglevel=error --silent >/dev/null 2>&1 || [ -d node_modules/baileys ]
printf '  \033[32m✓\033[0m Tudo pronto. Abrindo o painel...\n'
[ -f .env ] || cp .env.example .env

clear 2>/dev/null || true
# 3 = atualizou pela tecla U: reabre na versão nova.
# 4 = já estava aberto (só abriu o painel).
while true; do
  codigo=0
  node src/index.js || codigo=$?
  [ "$codigo" -eq 4 ] && exit 0
  [ "$codigo" -eq 3 ] || exit "$codigo"
  if [ -f iniciar.sh.novo ]; then mv iniciar.sh.novo iniciar.sh; chmod +x iniciar.sh; exec bash iniciar.sh; fi
  npm install --omit=dev --omit=optional --no-fund --no-audit --loglevel=error --silent >/dev/null 2>&1 || true
  clear 2>/dev/null || true
done
