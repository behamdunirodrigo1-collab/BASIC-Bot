@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title BASIC - Iniciar

if not exist ".env" (
  echo [ERRO] Arquivo .env nao encontrado. Execute install.bat primeiro.
  pause
  exit /b 1
)

findstr /B /C:"DISCORD_TOKEN=SEU_" /C:"DISCORD_CLIENT_ID=SEU_" /C:"DISCORD_CLIENT_SECRET=SEU_" ".env" >nul 2>&1
if not errorlevel 1 (
  echo [ERRO] O .env ainda contem valores de exemplo do Discord.
  echo        Preencha DISCORD_TOKEN, DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET.
  pause
  exit /b 1
)

findstr /B /C:"INTERNAL_SECRET=troque-por-uma-chave-longa-e-aleatoria" ".env" >nul 2>&1
if not errorlevel 1 (
  echo [ERRO] Troque o INTERNAL_SECRET no .env por uma chave longa e aleatoria.
  pause
  exit /b 1
)

if not exist "bot\node_modules" (
  echo [ERRO] Dependencias do bot nao instaladas. Execute install.bat primeiro.
  pause
  exit /b 1
)
if not exist "frontend\node_modules" (
  echo [ERRO] Dependencias do painel nao instaladas. Execute install.bat primeiro.
  pause
  exit /b 1
)

set "PHP_EXE="
where php >nul 2>&1
if not errorlevel 1 set "PHP_EXE=php"
if not defined PHP_EXE if exist "C:\xampp\php\php.exe" set "PHP_EXE=C:\xampp\php\php.exe"
if not defined PHP_EXE (
  echo [ERRO] PHP nao encontrado no PATH nem em C:\xampp\php\php.exe.
  pause
  exit /b 1
)
%PHP_EXE% -r "exit(version_compare(PHP_VERSION, '8.2.0', '>=') ? 0 : 1);" >nul 2>&1
if errorlevel 1 (
  echo [ERRO] E necessario PHP 8.2 ou superior.
  pause
  exit /b 1
)

echo ============================================================
echo   BASIC - Iniciando os servicos
echo ============================================================
echo.
echo   API PHP  : http://127.0.0.1:8000
echo   Painel   : http://localhost:5173
echo   Bot      : API interna em http://127.0.0.1:3001
echo.
echo   O MySQL/MariaDB precisa estar em execucao.
echo   Feche as tres janelas abertas para encerrar os servicos.
echo.

start "BASIC - API PHP" /D "%~dp0backend" cmd /k %PHP_EXE% -S 127.0.0.1:8000 -t public router.php
start "BASIC - Bot" /D "%~dp0bot" cmd /k node index.js
start "BASIC - Painel" /D "%~dp0frontend" cmd /k npm run dev

timeout /t 4 /nobreak >nul 2>&1
start "" "http://localhost:5173"

echo Servicos iniciados. Esta janela pode ser fechada.
timeout /t 3 /nobreak >nul 2>&1
exit /b 0
