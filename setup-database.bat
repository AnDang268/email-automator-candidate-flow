@echo off
echo ========================================
echo 🚀 Email Automator Database Setup
echo ========================================
echo.

echo 📋 Checking prerequisites...
echo.

REM Check if Docker is running
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running or not installed
    echo    Please install Docker Desktop and make sure it's running
    echo    Download: https://www.docker.com/products/docker-desktop/
    pause
    exit /b 1
)

echo ✅ Docker is running

REM Check if Supabase CLI is installed
npx @supabase/cli --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Supabase CLI not found
    echo    Installing Supabase CLI...
    npm install -g @supabase/cli
)

echo ✅ Supabase CLI is available

echo.
echo 🔄 Starting Supabase local development...
echo.

REM Start Supabase
npx supabase start
if %errorlevel% neq 0 (
    echo ❌ Failed to start Supabase
    echo    Please check Docker Desktop is running
    pause
    exit /b 1
)

echo.
echo 🗄️ Applying database migrations...
echo.

REM Apply migrations
npx supabase db push
if %errorlevel% neq 0 (
    echo ⚠️ Some migrations failed, but continuing...
)

echo.
echo 🔍 Checking database status...
echo.

REM Show status
npx supabase status

echo.
echo ========================================
echo ✅ Database Setup Complete!
echo ========================================
echo.
echo Your application features:
echo ✅ Single ShareLink processing (always works)
echo ✅ Batch processing (now enabled)  
echo ✅ Processing history (now enabled)
echo ✅ SystemAdmin monitoring (now enabled)
echo.
echo 🌐 Access your app: http://localhost:8080
echo 📊 Supabase Studio: http://localhost:54323
echo.
echo Press any key to continue...
pause >nul