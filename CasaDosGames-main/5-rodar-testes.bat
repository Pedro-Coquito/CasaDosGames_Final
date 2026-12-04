@echo off
setlocal
title Casa dos Games - 5. Rodar testes
cd /d "%~dp0"

echo ============================================================
echo  Casa dos Games - 5. Testes automatizados
echo ============================================================
echo.

if not exist "node_modules" (
  echo [ERRO] Dependencias nao instaladas. Rode antes o 1-instalar.bat.
  goto fim_erro
)

echo [1/2] Testes sem banco ^(regras de negocio e rotas da API^)...
echo.
call npm test
if errorlevel 1 (
  echo.
  echo [ERRO] Algum teste falhou. Veja as linhas marcadas com x acima.
  goto fim_erro
)

echo.
echo [2/2] Testes de integracao com MySQL e MongoDB reais...
echo Usam os bancos casa_dos_games_test, separados dos dados do sistema.
echo.
call npm run test:integration
if errorlevel 1 (
  echo.
  echo [ERRO] Testes de integracao falharam. MySQL e MongoDB estao ligados?
  goto fim_erro
)

echo.
echo Todos os testes passaram.
echo.
pause
exit /b 0

:fim_erro
echo.
pause
exit /b 1
