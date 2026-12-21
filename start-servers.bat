@echo off
rem Starts the CleanDhaka website on Windows: the API and the React website,
rem each in its own cmd window. Double-click this file, or type start-servers.bat in cmd.
rem To stop a server, close its window or press Ctrl + C in it.

rem Work from the folder this file is in, wherever it is started from
cd /d "%~dp0"

rem The API needs server\.env (see README, Getting started)
if not exist "server\.env" (
  echo server\.env is missing. Copy server\.env.example to server\.env and fill it in first.
  pause
  exit /b 1
)

rem First run on a new computer: install the packages
if not exist "server\node_modules" (
  echo Installing the API packages...
  cd server
  call npm install
  cd ..
)
if not exist "client\node_modules" (
  echo Installing the website packages...
  cd client
  call npm install
  cd ..
)

rem Open the API and the website in two new cmd windows
start "CleanDhaka API - port 5000" /d "%~dp0server" cmd /k npm run dev
start "CleanDhaka website - port 5173" /d "%~dp0client" cmd /k npm run dev

rem Give them a few seconds to start, then open the website
timeout /t 5 /nobreak >nul
start "" http://localhost:5173
