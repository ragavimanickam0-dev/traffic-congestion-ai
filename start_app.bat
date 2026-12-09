@echo off
title TrafficIntel AI Server (http://127.0.0.1:8000)
cd /d "%~dp0"
echo Starting TrafficIntel AI on http://127.0.0.1:8000 ...
start "" "http://127.0.0.1:8000/"
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
pause
