@echo off
setlocal
title Casa dos Games - 2. Preparar bancos
cd /d "%~dp0"

echo ============================================================
echo  Casa dos Games - 2. Preparar MySQL e MongoDB
echo ============================================================
echo.

if not exist "node_modules" (
  echo [ERRO] Dependencias nao instaladas. Rode antes o 1-instalar.bat.
  goto fim_erro
)
if not exist ".env" (
  echo [ERRO] Arquivo .env nao encontrado. Rode antes o 1-instalar.bat.
  goto fim_erro
)

call npm run db:setup
if errorlevel 1 (
  echo.
  echo [ERRO] Nao foi possivel preparar os bancos. Confira:
  echo   1. O servico do MySQL esta ligado? ^(Win+R, services.msc, servico que comeca com MySQL^)
  echo   2. O servico MongoDB esta ligado? ^(services.msc, servico MongoDB^)
  echo   3. A senha em DB_PASSWORD no .env esta certa?
  echo Detalhes na mensagem acima. Mais ajuda em COMO_RODAR.md, secao 6.
  goto fim_erro
)

echo.
echo Pronto. Proximo passo: 3-iniciar.bat
echo.
pause
exit /b 0

:fim_erro
echo.
pause
exit /b 1
