@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title BASIC - Instalacao

echo ============================================================
echo   BASIC - Instalacao
echo ============================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado no PATH. Instale Node.js 18 ou superior.
  pause
  exit /b 1
)
set "NODE_VERSION="
for /f "delims=" %%v in ('node --version') do set "NODE_VERSION=%%v"
echo [OK] Node.js %NODE_VERSION%

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERRO] npm nao encontrado no PATH. Reinstale o Node.js com o npm.
  pause
  exit /b 1
)

set "PHP_EXE="
where php >nul 2>&1
if not errorlevel 1 set "PHP_EXE=php"
if not defined PHP_EXE if exist "C:\xampp\php\php.exe" set "PHP_EXE=C:\xampp\php\php.exe"
if not defined PHP_EXE (
  echo [ERRO] PHP nao encontrado no PATH nem em C:\xampp\php\php.exe.
  echo        Instale o PHP 8.2 ou superior e adicione ao PATH.
  pause
  exit /b 1
)
set "PHP_VERSION="
for /f "delims=" %%v in ('%PHP_EXE% -r "echo PHP_VERSION;"') do set "PHP_VERSION=%%v"
echo [OK] PHP %PHP_VERSION% - %PHP_EXE%
%PHP_EXE% -r "exit(version_compare(PHP_VERSION, '8.2.0', '>=') ? 0 : 1);" >nul 2>&1
if errorlevel 1 (
  echo [ERRO] E necessario PHP 8.2 ou superior.
  pause
  exit /b 1
)
%PHP_EXE% -r "exit(extension_loaded('pdo_mysql') ? 0 : 1);" >nul 2>&1
if errorlevel 1 echo [AVISO] Extensao pdo_mysql nao detectada no PHP. Habilite no php.ini.

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
  echo [OK] .env criado a partir de .env.example.
  echo [ACAO] Edite o .env e preencha DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET
  echo        e INTERNAL_SECRET antes de iniciar.
) else (
  echo [OK] .env ja existe.
)

echo.
echo [1/3] Instalando dependencias do bot...
pushd "%~dp0bot"
call npm install --no-audit --no-fund
if errorlevel 1 (
  popd
  echo [ERRO] Falha ao instalar as dependencias do bot.
  pause
  exit /b 1
)
popd

echo.
echo [2/3] Instalando dependencias do painel...
pushd "%~dp0frontend"
call npm install --no-audit --no-fund
if errorlevel 1 (
  popd
  echo [ERRO] Falha ao instalar as dependencias do painel.
  pause
  exit /b 1
)

echo.
echo [3/3] Gerando build de producao do painel...
call npm run build
if errorlevel 1 echo [AVISO] Falha ao gerar o build. O modo desenvolvimento continua funcionando.
popd

echo.
echo ============================================================
echo   Proximos passos
echo ============================================================
echo  1. Edite o arquivo .env com as credenciais do Discord, o INTERNAL_SECRET
echo     e o OWNER_DISCORD_ID (seu ID numerico do Discord).
echo  2. Com o MySQL/MariaDB ligado, importe o banco:
echo       mysql -u root -p ^< database\schema.sql
echo     (banco ja existente: php database\migrate.php)
echo  3. Execute start.bat para iniciar a API, o bot e o painel.
echo  4. Entre no painel, gere uma chave em Chaves de ativacao (/admin/keys)
echo     e ative o servidor na tela de ativacao.
echo.
pause
exit /b 0
