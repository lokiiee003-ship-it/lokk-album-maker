@echo off
rem LOKK Album Maker - website update
rem Double-click maadi: ee folder-alli aada changes GitHub-ge hogi website update aagutte.
cd /d "%~dp0"
echo.
echo  LOKK Album Maker website update aagtide...
echo.
git add -A
git commit -m "Website update %date% %time%"
git push
if errorlevel 1 (
  echo.
  echo  Update aaglilla. Mele iro message-na screenshot maadi Claude-ge kalisi.
) else (
  echo.
  echo  Aaytu! 1-2 nimishadalli website update aagutte:
  echo  https://lokiiee003-ship-it.github.io/lokk-album-maker/
)
echo.
pause
