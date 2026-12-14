@echo off
chcp 65001 >nul
REM Instalador do Bot de Promocoes (Windows). De dois cliques neste arquivo.
cd /d "%~dp0"
echo === Instalando o Bot de Promocoes ===

where node >nul 2>nul
if errorlevel 1 goto instalar_node
for /f "tokens=1 delims=v." %%a in ('node -v') do set NODEV=%%a
if %NODEV% LSS 20 goto instalar_node
goto node_ok

:instalar_node
echo Node.js 20 ou mais novo nao encontrado. Instalando com o winget...
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
if errorlevel 1 (
  echo.
  echo Nao consegui instalar sozinho. Baixe o Node.js LTS em https://nodejs.org
  echo e depois de dois cliques neste arquivo de novo.
  start https://nodejs.org
  pause
  exit /b 1
)
echo.
echo Node.js instalado! FECHE esta janela e de dois cliques em instalar.bat de novo.
pause
exit /b 0

:node_ok
for /f %%v in ('node -v') do echo Node.js %%v ok.
echo Baixando as dependencias (pode levar 1 ou 2 minutos)...
call npm install --no-fund --no-audit
if errorlevel 1 (
  echo Erro ao instalar as dependencias.
  pause
  exit /b 1
)
if not exist .env copy .env.example .env >nul
echo.
echo Pronto! Abrindo o painel no navegador...
echo Nas proximas vezes, de dois cliques em iniciar.bat
call iniciar.bat
