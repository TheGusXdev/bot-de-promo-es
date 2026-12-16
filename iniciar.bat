@echo off
setlocal
chcp 65001 >nul
title PromoBotGT
REM ==================================================================
REM  PromoBotGT - de dois cliques neste arquivo.
REM  Na primeira vez ele instala tudo sozinho.
REM  Depois so abre o bot e o painel no navegador.
REM  Deixe a janela aberta: fechar = desligar o bot.
REM ==================================================================
cd /d "%~dp0"
REM Se a atualizacao automatica trouxe um iniciar.bat novo, troca e reabre (tudo numa linha so).
if exist "iniciar.bat.novo" (move /y "iniciar.bat.novo" "iniciar.bat" >nul & start "PromoBotGT" "%~f0" & exit /b 0)

REM Este arquivo esta dentro da pasta do projeto? Entao usa ela.
if exist "package.json" if exist "src\index.js" goto projeto_ok

REM Fora da pasta do projeto: avisa como fazer.
echo.
echo Este arquivo precisa ficar DENTRO da pasta do bot.
echo Baixe o projeto inteiro no GitHub (botao verde Code ^> Download ZIP),
echo extraia o ZIP e de dois cliques no iniciar.bat que esta dentro da pasta.
pause
exit /b 1

:projeto_ok
REM ---------- Node.js ----------
call :checar_node
if "%NODE_OK%"=="1" goto node_ok
echo Node.js 20 ou mais novo nao encontrado. Instalando (pode pedir permissao)...
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
set "PATH=%PATH%;%ProgramFiles%\nodejs"
call :checar_node
if "%NODE_OK%"=="1" goto node_ok
echo.
echo Instale o Node.js (versao LTS) pelo site que vai abrir agora
echo e depois de dois cliques neste arquivo de novo.
start https://nodejs.org
pause
exit /b 1

:node_ok
REM ---------- Tela inicial + atualizacao (pergunta antes; mantem .env, auth e data) ----------
for /f %%e in ('echo prompt $E^| cmd') do set "ESC=%%e"
cls
node scripts\atualizar.js
if exist "iniciar.bat.novo" (move /y "iniciar.bat.novo" "iniciar.bat" >nul & start "PromoBotGT" "%~f0" & exit /b 0)

:abrir
if exist "iniciar.bat.novo" (move /y "iniciar.bat.novo" "iniciar.bat" >nul & start "PromoBotGT" "%~f0" & exit /b 0)
REM ---------- Dependencias (rapido quando ja estao instaladas) ----------
echo   %ESC%[36m●%ESC%[0m Preparando os arquivos...
call npm install --omit=dev --omit=optional --no-fund --no-audit --loglevel=error --silent >nul 2>nul
if errorlevel 1 if not exist "node_modules\baileys" goto erro_npm
echo   %ESC%[32m✓%ESC%[0m Tudo pronto. Abrindo o painel...
if not exist ".env" copy ".env.example" ".env" >nul

REM ---------- Abre o bot e o painel (janela limpa: os logs ficam no painel) ----------
cls
node src\index.js
REM 3 = atualizou pela tecla U: reabre na versao nova.
if "%errorlevel%"=="3" (cls & goto abrir)
REM Encerrou pelo painel ou pela tecla Q: fecha a janela. Deu erro: espera para mostrar.
if errorlevel 1 pause
exit


:checar_node
set "NODE_OK=0"
where node >nul 2>nul || exit /b 0
for /f "tokens=1 delims=v." %%a in ('node -v') do set "NODEV=%%a"
if %NODEV% GEQ 20 set "NODE_OK=1"
exit /b 0

:erro_npm
echo.
echo Erro ao instalar as dependencias. Confira a internet e tente de novo.
pause
exit /b 1
