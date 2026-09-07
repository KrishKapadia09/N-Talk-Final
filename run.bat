@echo off
setlocal
if exist "C:\Users\Krish\AppData\Local\nodejs" set "PATH=C:\Users\Krish\AppData\Local\nodejs;%PATH%"

set "ROOT=%~dp0"
set "MODE=%~1"

if /I "%MODE%"=="" set "MODE=all"

if /I "%MODE%"=="backend" goto run_backend
if /I "%MODE%"=="frontend" goto run_frontend
if /I "%MODE%"=="all" goto run_all
if /I "%MODE%"=="production" goto run_production

if /I "%MODE%"=="mobile" goto run_android
if /I "%MODE%"=="android" goto run_android
if /I "%MODE%"=="mobile-web" goto run_mobile_web
if /I "%MODE%"=="build-apk" goto run_build_apk
if /I "%MODE%"=="build-apk-debug" goto run_build_apk_debug

echo Usage: %~nx0 [backend^|frontend^|android^|mobile-web^|build-apk^|build-apk-debug^|all^|production]
exit /b 1

:run_all
call :start_backend_dev
call :start_frontend
goto :eof

:run_android
call :start_backend_dev
call :start_android
goto :eof

:run_mobile_web
call :start_backend_dev
call :start_mobile_web
goto :eof

:run_build_apk
call :build_android_apk_release
goto :eof

:run_build_apk_debug
call :build_android_apk_debug
goto :eof

:run_backend
call :start_backend_dev
goto :eof

:run_frontend
call :start_frontend
goto :eof

:run_production
call :start_backend_prod
call :start_frontend
goto :eof

:start_backend_dev
REM Development mode — with --reload for hot reloading
if exist "%ROOT%.venv\Scripts\activate.bat" (
    start "Backend (dev)" cmd /k "call "%ROOT%.venv\Scripts\activate.bat" && cd /d "%ROOT%backend" && python -m uvicorn app.main:app --host 0.0.0.0 --reload --port 8001 --proxy-headers --forwarded-allow-ips="*""
) else (
    start "Backend (dev)" cmd /k "cd /d "%ROOT%backend" && python -m uvicorn app.main:app --host 0.0.0.0 --reload --port 8001 --proxy-headers --forwarded-allow-ips="*""
)
goto :eof

:start_backend_prod
REM Production mode — no reload, multiple workers
if exist "%ROOT%.venv\Scripts\activate.bat" (
    start "Backend (prod)" cmd /k "call "%ROOT%.venv\Scripts\activate.bat" && cd /d "%ROOT%backend" && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001 --workers 4 --no-reload --proxy-headers --forwarded-allow-ips="*""
) else (
    start "Backend (prod)" cmd /k "cd /d "%ROOT%backend" && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001 --workers 4 --no-reload --proxy-headers --forwarded-allow-ips="*""
)
goto :eof

:start_frontend
start "Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev"
goto :eof

:start_android
echo Starting Flutter Android App...
start "Flutter Android App" cmd /k "cd /d "%ROOT%mobile_app\flutter_app" && flutter run"
goto :eof

:start_mobile_web
start "Flutter Mobile Web" cmd /k "cd /d "%ROOT%mobile_app\flutter_app" && flutter build web && cd /d "%ROOT%mobile_app\flutter_app\build\web" && python -m http.server 8080 --bind 0.0.0.0"
goto :eof

:build_android_apk_release
echo Building native Android APK (Release)...
cmd /c "cd /d "%ROOT%mobile_app\flutter_app" && flutter build apk --release --no-tree-shake-icons"
if %errorlevel% neq 0 (
    echo.
    echo =====================================================================
    echo [ERROR] Release APK build failed. Check the error log above.
    echo =====================================================================
    goto :eof
)
echo.
echo =====================================================================
echo Release APK built successfully!
echo Location: %ROOT%mobile_app\flutter_app\build\app\outputs\flutter-apk\app-release.apk
echo =====================================================================
goto :eof

:build_android_apk_debug
echo Building native Android APK (Debug)...
cmd /c "cd /d "%ROOT%mobile_app\flutter_app" && flutter build apk --debug"
if %errorlevel% neq 0 (
    echo.
    echo =====================================================================
    echo [ERROR] Debug APK build failed. Check the error log above.
    echo =====================================================================
    goto :eof
)
echo.
echo =====================================================================
echo Debug APK built successfully!
echo Location: %ROOT%mobile_app\flutter_app\build\app\outputs\flutter-apk\app-debug.apk
echo =====================================================================
goto :eof