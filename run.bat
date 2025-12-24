@echo off
cd /d "%~dp0"
echo Starting Fuel Calculator...
call venv\Scripts\activate
python app.py
