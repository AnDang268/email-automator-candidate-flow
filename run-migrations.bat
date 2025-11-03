@echo off
echo.
echo ========================================
echo   Supabase Migrations Runner
echo ========================================
echo.

echo [1/3] Checking Supabase CLI...
where supabase >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Supabase CLI not found, installing...
    call npm install -g supabase
)

echo.
echo [2/3] Logging in to Supabase...
call npx supabase login

echo.
echo [3/3] Pushing migrations to database...
call npx supabase db push

echo.
echo ========================================
echo   Migrations Completed!
echo ========================================
echo.
echo To verify, run this SQL query:
echo.
echo SELECT COUNT(*) FROM ai_extraction_prompts;
echo -- Expected: 33 prompts
echo.
echo ========================================
echo   Next Steps:
echo ========================================
echo 1. npm run dev
echo 2. Upload BACH TU VAN - AC.pdf
echo 3. Check Console (F12)
echo.
pause
