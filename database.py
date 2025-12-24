import sqlite3
import json
import os

DB_NAME = 'fuel_calculator.db'

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    # Remove old DB to recreate cleanly (dev only)
    if os.path.exists(DB_NAME):
        try:
            os.remove(DB_NAME)
            print("Old database removed.")
        except Exception as e:
            print(f"Error removing DB: {e}")

    conn = get_db_connection()
    c = conn.cursor()
    
    # Create Expanded Vehicles table
    c.execute('''
        CREATE TABLE IF NOT EXISTS vehicles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,
            model TEXT NOT NULL,
            year INTEGER NOT NULL,
            engine_type TEXT NOT NULL,
            is_hybrid BOOLEAN NOT NULL,
            fuel_type TEXT NOT NULL,
            consumption_kpl REAL NOT NULL
        )
    ''')
    
    print("Seeding database...")
    try:
        with open('vehicles.json', 'r') as f:
            vehicles = json.load(f)
            count = 0
            for v in vehicles:
                c.execute('''
                    INSERT INTO vehicles (type, model, year, engine_type, is_hybrid, fuel_type, consumption_kpl)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (v['type'], v['model'], v['year'], v['engine_type'], v['is_hybrid'], v['fuel_type'], v['consumption_kpl']))
                count += 1
        print(f"Database seeded successfully with {count} vehicles.")
    except FileNotFoundError:
        print("vehicles.json not found. Run seed_generator.py first.")
    
    conn.commit()
    conn.close()

if __name__ == '__main__':
    init_db()
