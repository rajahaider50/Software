@echo off
echo ========================================================
echo   Building PathologyLabPro.exe & SecretKeyGenerator.exe
echo ========================================================
python -m pip install --upgrade pip pyinstaller reportlab
echo.
echo [1/2] Building SecretKeyGenerator.exe ...
python -m PyInstaller --clean -y SecretKeyGenerator.spec
echo.
echo [2/2] Building PathologyLabPro.exe ...
python -m PyInstaller --clean -y PathologyLabPro.spec
echo.
if not exist "dist\pathology_lab.db" (
  if exist "pathology_lab.db" copy /Y "pathology_lab.db" "dist\pathology_lab.db"
)
echo.
echo Done! Open dist\PathologyLabPro.exe or dist\SecretKeyGenerator.exe
pause
