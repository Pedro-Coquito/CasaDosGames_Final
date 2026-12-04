@echo off
setlocal
title Casa dos Games - 3. Iniciar
cd /d "%~dp0"

echo ============================================================
echo  Casa dos Games - 3. Iniciar API e site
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

echo Abrindo a API em outra janela...
start "API Casa dos Games" cmd /k npm run server

where curl >nul 2>nul
if errorlevel 1 (
  echo curl nao encontrado neste Windows. Esperando 10 segundos pela API...
  timeout /t 10 /nobreak >nul
  goto api_ok
)

echo Esperando a API responder em http://localhost:3333/health ...
set /a tentativas=0
:esperar_api
curl -sf -o nul http://localhost:3333/health >nul 2>nul
if not errorlevel 1 goto api_ok
set /a tentativas+=1
if %tentativas% geq 40 goto api_falhou
timeout /t 1 /nobreak >nul
goto esperar_api

:api_ok
echo API no ar.
echo.
echo Abrindo o site em outra janela...
start "Frontend Casa dos Games" cmd /k npm run dev
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo Tudo aberto. Login: admin@email.com / 123456
echo Deixe as janelas "API Casa dos Games" e "Frontend Casa dos Games" abertas.
echo Esta janela pode ser fechada.
echo.
pause
exit /b 0

:api_falhou
echo.
echo [ERRO] A API nao respondeu em 40 segundos.
echo Veja a mensagem de erro na janela "API Casa dos Games".
echo Causas comuns: MySQL ou MongoDB desligados, senha errada no .env,
echo ou a porta 3333 ja em uso. Ajuda em COMO_RODAR.md, secao 6.
goto fim_erro

:fim_erro
echo.
pause
exit /b 1
