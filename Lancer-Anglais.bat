@echo off
rem Ouvre l'application dans le navigateur par defaut.
set "APP=%~dp0dist\index.html"
if not exist "%APP%" (
  echo dist\index.html est introuvable. Construisez-le d'abord avec : npm run build
  pause
  exit /b 1
)
start "" "%APP%"
