@echo off
echo ============================================
echo   Building PathologyLabPro & SecretKeyGenerator
echo ============================================
pip install pyinstaller reportlab
echo.
echo [1/2] Building SecretKeyGenerator.exe ...
pyinstaller --clean SecretKeyGenerator.spec
echo.
echo [2/2] Building PathologyLabPro.exe ...
pyinstaller --clean PathologyLabPro.spec
echo.
echo Done! Check the "dist" folder for both .exe files.
pause
