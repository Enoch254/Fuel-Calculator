@echo off
cd /d "%~dp0"
echo Setting up Fuel Calculator...

if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)

echo Installing dependencies...
call venv\Scripts\activate
pip install -r requirements.txt

echo Seeding database...
python database.py

echo Setup complete!
pause
