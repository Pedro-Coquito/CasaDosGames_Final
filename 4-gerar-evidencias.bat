@echo off
setlocal
title Casa dos Games - 4. Gerar evidencias
cd /d "%~dp0"

echo ============================================================
echo  Casa dos Games - 4. Gerar relatorio de evidencias da API
echo ============================================================
echo.

curl -sf -o nul http://localhost:3333/health >nul 2>nul
if errorlevel 1 (
  echo [ERRO] A API nao esta respondendo em http://localhost:3333.
  echo Rode antes o 3-iniciar.bat e deixe a janela da API aberta.
  goto fim_erro
)

call npm run evidencias
set resultado=%errorlevel%

echo.
if not "%resultado%"=="0" (
  echo [ATENCAO] Alguma chamada saiu diferente do esperado. Veja as linhas ERRO acima.
) else (
  echo Todas as chamadas sairam como esperado.
)
echo O relatorio foi salvo em docs\evidencias. Abrindo a pasta...
start "" "%~dp0docs\evidencias"
echo.
echo Proximo passo: tirar os prints listados em docs\EVIDENCIAS.md
echo.
pause
exit /b %resultado%

:fim_erro
echo.
pause
exit /b 1
