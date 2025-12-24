# FuelCalc Pro - African Logistics Edition

**FuelCalc Pro** is a specialized logistics and travel cost estimation tool designed specifically for the East African context. Unlike generic fuel calculators, this application accounts for the unique variables of driving in the region, including rough terrain, heavy vehicle loads, and specific truck models common in Kenya, Uganda, and Tanzania.

## 🚀 Key Features

*   **Dynamic Route Visualization**: integrated Mapbox API to render real-time driving routes and calculate precise distances between East African towns and cities.
*   **Massive Vehicle Database (1996 - 2024)**: A custom-generated database of over 650 vehicles, specifically curated for the African market (e.g., Toyota Fielder, Probox, Vitz, Isuzu N-Series, Mitsubishi Fuso).
*   **Heavy Logic for Lorries**: A dedicated workflow for trucks that adjusts fuel consumption based on **Load Factor** (Empty vs. Overloaded) and **Terrain** (Flat vs. Steep/Off-road).
*   **3-Tier Selection System**: Distinct workflows for Petrol Cars, Diesel Cars, and Heavy Commercial Vehicles to ensure accurate estimates.
*   **Real-Time Costing**: Updates estimates instantly based on current fuel prices in Kenya, Uganda, Tanzania, Rwanda, and neighboring regions.

## 🛠️ Technical Stack

*   **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+).
*   **Mapping Engine**: Mapbox GL JS & Geocoding API.
*   **Backend**: Python (Flask).
*   **Database**: SQLite (Relational Data for Vehicle Specs).
*   **Design**: Dark Mode "Hacker/Cyber" Aesthetic with glassmorphism effects.

## 💡 How It Works

1.  **Select Region**: Choose your country (e.g., Kenya) to auto-load currency (KES) and fuel prices.
2.  **Plot Route**: Enter "Start" and "Destination" to draw the path on the interactive map.
3.  **Choose Vehicle**: Select your specific car or truck from the 650+ entry database.
    *   *For Trucks*: Specify if the vehicle is "Full Load" or driving on "Hilly Terrain".
4.  **Get Estimate**: The system calculates the adjusted Kilometers Per Liter (KPL) and provides a total trip cost estimate.

## 🔮 Future Roadmap

*   **Android Deployment**: Conversion to APK via Trusted Web Activity (TWA).
*   **Offline Mode**: Caching common routes for low-connectivity areas.
*   **Live Traffic**: Integration with traffic APIs to adjust for Nairobi jams.
