@echo off
chcp 65001 >nul
REM Abre o bot e o painel (http://localhost:3000). Deixe esta janela aberta: fechar = desligar o bot.
cd /d "%~dp0"
title Bot de Promocoes
call npm start
pause
