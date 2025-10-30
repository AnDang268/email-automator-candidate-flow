@echo off
REM Script kiểm tra environment variables cho Vercel deployment

echo.
echo ========================================================
echo   Kiem tra Environment Variables cho Vercel Production
echo ========================================================
echo.

setlocal enabledelayedexpansion

set critical_missing=0
set ai_missing=0

echo 📋 CRITICAL Variables (Must have):
echo.

call :check_env "VITE_SUPABASE_URL" || set /a critical_missing+=1
call :check_env "VITE_SUPABASE_ANON_KEY" || set /a critical_missing+=1
call :check_env "SUPABASE_SERVICE_ROLE_KEY" || set /a critical_missing+=1

echo.
echo 🤖 AI Provider Variables (At least 1 needed):
echo.

call :check_env "GEMINI_API_KEY" || set /a ai_missing+=1
call :check_env "OPENAI_API_KEY" || set /a ai_missing+=1
call :check_env "CLAUDE_API_KEY" || set /a ai_missing+=1

echo.
echo 📧 Email Variables (Optional):
echo.

call :check_env "GMAIL_USERNAME"
call :check_env "GMAIL_APP_PASSWORD"

echo.
echo ========================================================
echo 📊 Summary:
echo.

if !critical_missing! gtr 0 (
  echo ❌ CRITICAL: !critical_missing! required variables missing!
  echo    Deployment will FAIL without these.
  echo.
  echo Fix: Add these to Vercel Dashboard -^> Settings -^> Environment Variables
  pause
  exit /b 1
)

if !ai_missing! equ 3 (
  echo ❌ ERROR: No AI provider keys configured!
  echo    AI features will not work.
  echo.
  echo Fix: Add at least one of: GEMINI_API_KEY, OPENAI_API_KEY, or CLAUDE_API_KEY
  pause
  exit /b 1
)

echo ✅ All critical variables present!
set /a ai_configured=3-!ai_missing!
echo ✅ !ai_configured! AI provider(s) configured
echo.
echo 🚀 Ready to deploy to Vercel!
echo.
echo Next steps:
echo 1. git add vercel.json docs/
echo 2. git commit -m "fix: Configure Vercel for AI endpoints"
echo 3. git push origin main
echo 4. Vercel will auto-deploy
echo.

pause
exit /b 0

:check_env
set var_name=%~1
set var_value=!%var_name%!

if "!var_value!"=="" (
  echo ❌ %var_name% - MISSING
  exit /b 1
) else (
  set masked=!var_value:~0,10!...
  echo ✅ %var_name% - Present ^(!masked!^)
  exit /b 0
)
