@echo off
setlocal
title Casa dos Games - 1. Instalar
cd /d "%~dp0"

echo ============================================================
echo  Casa dos Games - 1. Instalar dependencias e criar o .env
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado.
  echo Instale a versao LTS em https://nodejs.org e rode este arquivo de novo.
  goto fim_erro
)

node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit((a===22&&b>=12)||a>22?0:1)"
if errorlevel 1 (
  echo [ERRO] Versao do Node.js muito antiga:
  node -v
  echo Instale a versao LTS em https://nodejs.org ^(22.12 ou mais nova^).
  goto fim_erro
)
echo Node.js encontrado:
node -v
echo.

echo Instalando dependencias ^(npm install^). Pode levar alguns minutos...
call npm install
if errorlevel 1 (
  echo.
  echo [ERRO] O npm install falhou. Confira a conexao com a internet e tente de novo.
  goto fim_erro
)
echo.

echo Criando o .env e gerando o segredo dos tokens ^(JWT_SECRET^)...
call npm run setup:env
if errorlevel 1 (
  echo.
  echo [ERRO] Nao foi possivel criar o .env.
  goto fim_erro
)
echo.
echo Agora o .env vai abrir no Bloco de Notas.
echo Coloque a senha do root do seu MySQL em DB_PASSWORD, salve e feche.
echo.
pause
notepad ".env"

echo.
echo Pronto. Proximo passo: 2-preparar-bancos.bat
echo.
pause
exit /b 0

:fim_erro
echo.
pause
exit /b 1
