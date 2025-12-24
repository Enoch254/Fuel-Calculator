@echo off
cd /d "c:\Users\Enoch Omari\Documents\Enoch Cyber Security Projects\Fuel-Calculator"
call venv\Scripts\activate
python seed_generator.py
python database.py
pause
