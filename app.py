from flask import Flask, render_template, jsonify, request
import sqlite3
import requests
import os
from database import init_db, get_db_connection

app = Flask(__name__)

# Initialize DB on start
if not os.path.exists('fuel_calculator.db'):
    init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/vehicles')
def get_vehicles():
    conn = get_db_connection()
    vehicles = conn.execute('SELECT * FROM vehicles').fetchall()
    conn.close()
    return jsonify([dict(ix) for ix in vehicles])

@app.route('/api/calculate', methods=['POST'])
def calculate():
    data = request.json
    distance_km = data.get('distance_km')
    price_per_liter = data.get('price_per_liter')
    vehicle_id = data.get('vehicle_id')
    
    if not all([distance_km, price_per_liter, vehicle_id]):
        return jsonify({'error': 'Missing required parameters'}), 400
        
    conn = get_db_connection()
    vehicle = conn.execute('SELECT * FROM vehicles WHERE id = ?', (vehicle_id,)).fetchone()
    conn.close()
    
    if not vehicle:
        return jsonify({'error': 'Vehicle not found'}), 404
        
    consumption = vehicle['consumption_kpl']
    fuel_needed = float(distance_km) / consumption
    total_cost = fuel_needed * float(price_per_liter)
    
    return jsonify({
        'vehicle': vehicle['model'],
        'distance_km': distance_km,
        'fuel_needed_liters': round(fuel_needed, 2),
        'total_cost': round(total_cost, 2),
        'consumption_kpl': consumption,
        'fuel_type': vehicle['fuel_type'],
        'price_used': float(price_per_liter)
    })

if __name__ == '__main__':
    app.run(debug=True)
