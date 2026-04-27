@echo off
setlocal
chcp 65001 >nul

cd /d "%~dp0"

echo.
echo ===========================================
echo   ERP Joias - Inicialização Local
echo ===========================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
  echo [ERRO] Docker não encontrado no sistema.
  echo Instale o Docker Desktop e tente novamente.
  pause
  exit /b 1
)

echo [1/5] Subindo PostgreSQL local...
docker compose -f docker-compose.local.yml up -d
if errorlevel 1 (
  echo [ERRO] Falha ao subir container do PostgreSQL.
  pause
  exit /b 1
)

echo [2/5] Aguardando banco ficar pronto...
set READY=
for /l %%i in (1,1,30) do (
  docker exec erp-joias-postgres pg_isready -U erp -d erp_joias >nul 2>&1
  if not errorlevel 1 (
    set READY=1
    goto :db_ready
  )
  timeout /t 1 >nul
)

:db_ready
if not defined READY (
  echo [ERRO] PostgreSQL não respondeu no tempo esperado.
  pause
  exit /b 1
)

echo [3/5] Configurando variáveis locais de banco...
set "DATABASE_URL=postgresql://erp:erp123@localhost:5433/erp_joias?schema=public"
set "DIRECT_URL=postgresql://erp:erp123@localhost:5433/erp_joias?schema=public"

if not exist "node_modules" (
  echo [4/5] Instalando dependências npm...
  call npm install
  if errorlevel 1 (
    echo [ERRO] Falha ao instalar dependências.
    pause
    exit /b 1
  )
) else (
  echo [4/5] Dependências já instaladas.
)

echo [5/5] Aplicando migrations e iniciando sistema...
call npx prisma migrate deploy
if errorlevel 1 (
  echo [ERRO] Falha ao aplicar migrations.
  pause
  exit /b 1
)

echo.
echo Banco local ativo em localhost:5433
echo Sistema iniciando em http://localhost:3000
echo (Pressione Ctrl+C para encerrar o Next.js)
echo.

call npm run dev

endlocal
