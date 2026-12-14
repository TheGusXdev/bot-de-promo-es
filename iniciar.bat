@echo off
setlocal
chcp 65001 >nul
title Bot de Promocoes
REM ==================================================================
REM  Bot de Promocoes - de dois cliques neste arquivo.
REM  Na primeira vez ele baixa e instala tudo sozinho.
REM  Depois so abre o bot e o painel no navegador.
REM  Deixe a janela aberta: fechar = desligar o bot.
REM ==================================================================
cd /d "%~dp0"

REM Este arquivo esta dentro da pasta do projeto? Entao usa ela.
if exist "package.json" if exist "src\index.js" goto projeto_ok

REM Arquivo baixado sozinho: o projeto fica na pasta do usuario.
set "PASTA=%USERPROFILE%\bot-de-promocoes"
if exist "%PASTA%\package.json" goto usar_pasta
echo Baixando o Bot de Promocoes para %PASTA% ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $z=Join-Path $env:TEMP 'bot-promo.zip'; $t=Join-Path $env:TEMP 'bot-promo-x'; Invoke-WebRequest 'https://github.com/TheGusXdev/bot-de-promo-es/archive/refs/heads/main.zip' -OutFile $z; if (Test-Path $t) { Remove-Item $t -Recurse -Force }; Expand-Archive $z $t; Move-Item (Get-ChildItem $t | Select-Object -First 1).FullName $env:PASTA; Remove-Item $z, $t -Recurse -Force"
if errorlevel 1 goto erro_download

:usar_pasta
cd /d "%PASTA%"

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
REM ---------- Dependencias (rapido quando ja estao instaladas) ----------
echo Verificando dependencias...
call npm install --no-fund --no-audit --loglevel=error
if errorlevel 1 if not exist "node_modules\baileys" goto erro_npm
if not exist ".env" copy ".env.example" ".env" >nul

REM ---------- Abre o bot e o painel ----------
call npm start
pause
exit /b 0

:checar_node
set "NODE_OK=0"
where node >nul 2>nul || exit /b 0
for /f "tokens=1 delims=v." %%a in ('node -v') do set "NODEV=%%a"
if %NODEV% GEQ 20 set "NODE_OK=1"
exit /b 0

:erro_download
echo.
echo Nao consegui baixar o projeto. Confira a internet e tente de novo.
pause
exit /b 1

:erro_npm
echo.
echo Erro ao instalar as dependencias. Confira a internet e tente de novo.
pause
exit /b 1
