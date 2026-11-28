@echo off
title VoltGrid Infrastructure - Shutdown
echo Stopping all running microservices on ports 8761, 8080, 8081, 8082, 8083, 8084, 3000...

for %%P in (8761 8080 8081 8082 8083 8084 3000) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr :%%P') do (
        echo Killing process %%a on port %%P...
        taskkill /F /PID %%a 2>nul
    )
)

echo All VoltGrid Platform services stopped.
pause
