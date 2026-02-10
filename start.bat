@echo off
echo Starting InfoFacebook Application...

echo Starting Server...
start "InfoFacebook Server" cmd /k "cd server && node index.js"

echo Starting Client...
start "InfoFacebook Client" cmd /k "cd client && npm run dev"

echo Done! Server running on port 5000, Client on port 5173.
pause
