@echo off
echo ==================================================================
echo   Building Homigo Care Lab Suite v8.0 (Master Setup + Key Manager)
echo ==================================================================
python -m pip install --upgrade pip pyinstaller reportlab pywebview
if not exist "dist" mkdir "dist"
if not exist "installer\MicrosoftEdgeWebview2Setup.exe" (
  echo Checking Microsoft Edge WebView2 Bootstrapper...
  powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile 'installer\MicrosoftEdgeWebview2Setup.exe' -UseBasicParsing } catch { Write-Host 'WebView2 offline download skipped - installer will continue cleanly.' }"
)
echo.
echo [1/3] Building SecretKeyGenerator.exe ...
python -m PyInstaller --clean -y SecretKeyGenerator.spec
echo.
echo [2/3] Building PathologyLabPro.exe ...
python -m PyInstaller --clean -y PathologyLabPro.spec
echo.
if not exist "dist\pathology_lab.db" (
  if exist "pathology_lab.db" copy /Y "pathology_lab.db" "dist\pathology_lab.db"
)
echo [3/3] Building Master Windows Installer (Inno Setup 6)...
set "ISCC_PATH="
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if exist "C:\Program Files\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files\Inno Setup 6\ISCC.exe"
if defined ISCC_PATH (
  "%ISCC_PATH%" "installer\PathologyLabPro_MasterSetup.iss"
  echo Master Setup v8.0 created: dist\PathologyLabPro_MasterSetup.exe
) else (
  echo Inno Setup 6 not found locally - standalone EXEs in dist\ are ready!
  echo Install Inno Setup 6 or run GitHub Actions workflow to build dist\PathologyLabPro_MasterSetup.exe
)
echo.
echo Done! Run dist\PathologyLabPro_MasterSetup.exe to install on Windows.
pause
