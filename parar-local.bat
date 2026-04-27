@echo off
setlocal
chcp 65001 >nul

cd /d "%~dp0"

echo.
echo ===========================================
echo   ERP Joias - Encerrando ambiente local
echo ===========================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Docker não encontrado no sistema.
  pause
  exit /b 1
)

docker compose -f docker-compose.local.yml down
if errorlevel 1 (
  echo [ERRO] Falha ao encerrar os containers.
  pause
  exit /b 1
)

echo Ambiente local encerrado com sucesso.
echo (os dados do banco foram mantidos no volume Docker)
echo.
pause
endlocal
