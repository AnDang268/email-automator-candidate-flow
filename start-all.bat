@echo off
echo 🚀 Starting Full HR Email Automation System...
echo.

echo 📋 Checking requirements...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

echo ✅ Node.js found
echo.

echo 🔧 Installing dependencies if needed...
if not exist node_modules (
    echo Installing npm packages...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
)

echo ✅ Dependencies ready
echo.

echo 🌐 Starting services...
echo.

echo 📧 Starting Email Server (Port 3001)...
start "Email Server" cmd /k "cd /d %~dp0 && npm run email-server"

echo 🤖 Starting AI Proxy Server (Port 3002)...
start "AI Proxy" cmd /k "cd /d %~dp0 && npm run ai-proxy"

echo 🎯 Starting Frontend Dev Server (Port 8080)...
start "Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo ✅ All services starting...
echo.
echo 📋 Service URLs:
echo   🌐 Frontend:    http://localhost:8080
echo   📧 Email API:   http://localhost:3001
echo   🤖 AI Proxy:    http://localhost:3002
echo.
echo 🔧 To fix CORS issues:
echo   1. Make sure AI Proxy (Port 3002) is running
echo   2. Check Gemini API key in database (app_config table)
echo   3. Monitor console for proxy routing
echo.
echo Press any key to exit...
pause > nul