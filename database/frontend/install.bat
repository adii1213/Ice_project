@echo off
echo ================================================
echo   ICE Institute Frontend - Installation
echo ================================================

echo Installing dependencies...
call npm install

echo.
echo Creating .env file...
(
echo REACT_APP_API_URL=http://localhost:5000/api
) > .env

echo.
echo ================================================
echo   Installation Complete!
echo ================================================
echo.
echo To start the development server, run:
echo   npm start
echo.
echo The app will open at http://localhost:3000
echo.
pause