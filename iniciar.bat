@echo off
chcp 65001 >nul
REM Liga o bot. Deixe esta janela aberta: fechar = desligar o bot.
cd /d "%~dp0"
title Bot de Promocoes
call npm start
pause
