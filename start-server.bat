@echo off
setlocal
cd /d "%~dp0"
set PORT=8080
echo Palm Oil Mill Digital Twin - server lokal di http://localhost:%PORT%
echo Tekan Ctrl+C untuk berhenti.
echo.

where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:%PORT%
  python -m http.server %PORT%
  goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:%PORT%
  py -m http.server %PORT%
  goto :eof
)

where npx >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:%PORT%
  npx --yes serve -l %PORT% .
  goto :eof
)

echo Python atau Node.js tidak ditemukan.
echo Pasang salah satunya, atau gunakan ekstensi "Live Server" di VS Code.
pause
