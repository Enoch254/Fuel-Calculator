import json
import random

# Base Models for African Market
car_models = [
    {"model": "Toyota Corolla (NZE/Fielder)", "fuel": "Petrol", "base_kpl": 14, "type": "Car", "engine": "1500cc"},
    {"model": "Toyota Vitz/Yaris", "fuel": "Petrol", "base_kpl": 18, "type": "Car", "engine": "1000cc"},
    {"model": "Toyota Probox/Succeed", "fuel": "Petrol", "base_kpl": 13, "type": "Car", "engine": "1500cc"},
    {"model": "Toyota Premio/Allion", "fuel": "Petrol", "base_kpl": 12, "type": "Car", "engine": "1800cc"},
    {"model": "Toyota Land Cruiser", "fuel": "Diesel", "base_kpl": 8, "type": "Car", "engine": "4200cc"},
    {"model": "Toyota Prado", "fuel": "Diesel", "base_kpl": 9, "type": "Car", "engine": "3000cc"},
    {"model": "Nissan Note", "fuel": "Petrol", "base_kpl": 16, "type": "Car", "engine": "1200cc"},
    {"model": "Nissan X-Trail", "fuel": "Petrol", "base_kpl": 10, "type": "Car", "engine": "2000cc"},
    {"model": "Subaru Forester", "fuel": "Petrol", "base_kpl": 9, "type": "Car", "engine": "2000cc Turbo"},
    {"model": "Mazda Demio", "fuel": "Petrol", "base_kpl": 18, "type": "Car", "engine": "1300cc"},
    {"model": "Volkswagen Golf", "fuel": "Petrol", "base_kpl": 12, "type": "Car", "engine": "1400cc TSI"},
]

truck_models = [
    {"model": "Isuzu FRR", "fuel": "Diesel", "base_kpl": 5, "type": "Truck", "engine": "8200cc"},
    {"model": "Isuzu NQR", "fuel": "Diesel", "base_kpl": 6, "type": "Truck", "engine": "5200cc"},
    {"model": "Mitsubishi Fuso Fighter", "fuel": "Diesel", "base_kpl": 4.5, "type": "Truck", "engine": "7500cc"},
    {"model": "Mitsubishi Canter", "fuel": "Diesel", "base_kpl": 7, "type": "Truck", "engine": "4200cc"},
    {"model": "Mercedes Actros (Trailer)", "fuel": "Diesel", "base_kpl": 2.5, "type": "Truck", "engine": "12000cc"},
    {"model": "Hino 500", "fuel": "Diesel", "base_kpl": 5, "type": "Truck", "engine": "7600cc"},
    {"model": "Tata 2516", "fuel": "Diesel", "base_kpl": 3.5, "type": "Truck", "engine": "6000cc"},
    {"model": "Scania R-Series", "fuel": "Diesel", "base_kpl": 3, "type": "Truck", "engine": "13000cc"},
]

vehicles = []

# Generate CARS (1996 - 2024)
for year in range(1996, 2025):
    for car in car_models:
        # Aging factor: older cars consume slightly more (simulate degradation)
        # However, newer cars might be more efficient due to tech.
        # Let's assume tech improves efficiency by 1.5% per year, but age degrades it.
        # Roughly: KPL improves with Year.
        
        age_diff = year - 1996
        tech_improvement = age_diff * 0.15 # 0.15 kpl gain per year
        
        final_kpl = car["base_kpl"] + tech_improvement
        
        # Random variance
        final_kpl += random.uniform(-0.5, 0.5)
        
        v = {
            "type": car["type"],
            "model": car["model"],
            "year": year,
            "engine_type": car["engine"],
            "is_hybrid": False,
            "fuel_type": car["fuel"],
            "consumption_kpl": round(final_kpl, 1)
        }
        vehicles.append(v)
        
        # Hybrid variants for newer years (2014+)
        if year > 2013 and car["fuel"] == "Petrol":
            v_hybrid = v.copy()
            v_hybrid["is_hybrid"] = True
            v_hybrid["consumption_kpl"] = round(final_kpl * 1.4, 1) # 40% better
            vehicles.append(v_hybrid)

# Generate TRUCKS (1996 - 2024)
for year in range(1996, 2025):
    for truck in truck_models:
        age_diff = year - 1996
        tech_improvement = age_diff * 0.05 # Trucks improve slower
        
        final_kpl = truck["base_kpl"] + tech_improvement
        
        v = {
            "type": truck["type"],
            "model": truck["model"],
            "year": year,
            "engine_type": truck["engine"],
            "is_hybrid": False,
            "fuel_type": truck["fuel"],
            "consumption_kpl": round(final_kpl, 1)
        }
        vehicles.append(v)

with open('vehicles.json', 'w') as f:
    json.dump(vehicles, f, indent=2)

print(f"Generated {len(vehicles)} vehicles.")
