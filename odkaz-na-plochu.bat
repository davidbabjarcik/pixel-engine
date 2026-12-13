@echo off
rem Vytvori na ploche odkaz "Pixel Engine" s logom, ktory spusti start.bat z tohto priecinka.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Pixel Engine.lnk')); $s.TargetPath='%~dp0start.bat'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%~dp0public\img\icon.ico,0'; $s.Description='Pixel Engine'; $s.Save()"
if errorlevel 1 (echo Odkaz sa nepodarilo vytvorit.) else (echo Odkaz Pixel Engine je na ploche.)
pause
