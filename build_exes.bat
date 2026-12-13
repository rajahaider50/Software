@echo off
echo ==================================================================
echo   Building PathologyLabPro Master Suite (EXEs + Master Setup)
echo ==================================================================
python -m pip install --upgrade pip pyinstaller reportlab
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
echo [3/3] Checking Inno Setup for Master Installer...
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
  "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" "installer\PathologyLabPro_MasterSetup.iss"
  echo Master Installer created: dist\PathologyLabPro_MasterSetup.exe
) else (
  echo Inno Setup 6 not found locally - standalone EXEs in dist\ are ready!
)
echo.
echo Done! Open dist\PathologyLabPro.exe or dist\SecretKeyGenerator.exe
pause
