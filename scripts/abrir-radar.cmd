@echo off
rem Abre o Radar de Negocios: liga o app se estiver desligado e abre o navegador.
rem O app roda so neste computador (localhost), numa janela minimizada na barra de tarefas (o titulo vira "next-server"). Fechar essa janela desliga o app.
setlocal
cd /d "%~dp0.."
set "URL=http://localhost:3000"

call :no_ar && goto abrir

if not exist "node_modules" (
  echo Instalando o app pela primeira vez. Isso leva alguns minutos...
  call npm ci || goto erro
)

echo Ligando o Radar de Negocios...
start "Radar de Negocios - servidor" /min cmd /k "npx next dev -p 3000 -H localhost"

for /l %%i in (1,1,90) do (
  call :no_ar && goto abrir
  timeout /t 1 /nobreak >nul
)
goto erro

:abrir
start "" "%URL%"
exit /b 0

:no_ar
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 '%URL%' | Out-Null; exit 0 } catch { exit 1 }" >nul 2>&1
exit /b %errorlevel%

:erro
echo.
echo Nao consegui ligar o app. Veja a janela minimizada "next-server" na barra de tarefas para saber o motivo.
pause
exit /b 1
