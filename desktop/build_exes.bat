@echo off
echo ==================================================================
echo   Building Homigo Care Lab Suite (pywebview EXEs + Master Setup)
echo ==================================================================
python -m pip install --upgrade pip pyinstaller reportlab pywebview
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
echo [3/3] Checking Inno Setup 6 for Master Installer...
set "ISCC_PATH="
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if exist "C:\Program Files\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files\Inno Setup 6\ISCC.exe"
if defined ISCC_PATH (
  "%ISCC_PATH%" "installer\PathologyLabPro_MasterSetup.iss"
  echo Master Installer created: dist\PathologyLabPro_MasterSetup.exe
) else (
  echo Inno Setup 6 not found locally - standalone EXEs in dist\ are ready!
  echo Install Inno Setup 6 or run GitHub Actions workflow to build dist\PathologyLabPro_MasterSetup.exe
)
echo.
echo Done! Open dist\PathologyLabPro.exe or dist\PathologyLabPro_MasterSetup.exe
pause
