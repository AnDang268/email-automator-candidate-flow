@echo off
REM =====================================================
REM Script khởi động đầy đủ hệ thống Development
REM Khởi động: Frontend (8080) + Email Server (3001) + AI Proxy (3002)
REM =====================================================

echo.
echo ========================================
echo   HR Automation System - DEV MODE
echo ========================================
echo.
echo Dang khoi dong cac services...
echo.
echo [1/3] Frontend Server (Vite) - Port 8080
echo [2/3] Email API Server - Port 3001  
echo [3/3] AI Proxy Server - Port 3002
echo.
echo Vui long doi 10-15 giay de cac servers khoi dong...
echo.

REM Sử dụng concurrently để chạy song song 3 servers
npm run dev:full

pause
