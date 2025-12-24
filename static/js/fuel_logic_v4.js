// Mapbox Token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2lyb21hcmkiLCJhIjoiY21qMTNpMWN4MGIxaDNmczhpdWsxZmMzeSJ9.6x648KbPFgw0S8m9FL8Lyg';

// Expanded Country Configuration
const countryConfig = {
    'KE': { name: 'Kenya', currency: 'KES', petrol: 180, diesel: 170, center: [37.9062, -0.0236], zoom: 5 },
    'UG': { name: 'Uganda', currency: 'UGX', petrol: 5400, diesel: 5100, center: [32.2903, 1.3733], zoom: 6 },
    'TZ': { name: 'Tanzania', currency: 'TZS', petrol: 3200, diesel: 3000, center: [34.8888, -6.3690], zoom: 5 },
    'RW': { name: 'Rwanda', currency: 'RWF', petrol: 1600, diesel: 1550, center: [29.8739, -1.9403], zoom: 7 },
    'ET': { name: 'Ethiopia', currency: 'ETB', petrol: 60, diesel: 65, center: [40.4897, 9.1450], zoom: 5 },
    'SS': { name: 'South Sudan', currency: 'SSP', petrol: 1300, diesel: 1300, center: [31.3070, 6.8770], zoom: 6 },
    'CD': { name: 'DR Congo', currency: 'CDF', petrol: 2800, diesel: 2700, center: [23.6000, -2.8000], zoom: 4 },
    'BI': { name: 'Burundi', currency: 'BIF', petrol: 3500, diesel: 3400, center: [29.9189, -3.3731], zoom: 8 },
    'SO': { name: 'Somalia', currency: 'SOS', petrol: 24000, diesel: 22000, center: [46.1996, 5.1521], zoom: 5 }
};

let map;
let startMarker, endMarker;
let allVehicles = [];

document.addEventListener('DOMContentLoaded', () => {
    console.log('Fuel App V4 Starting...');

    // UI Elements
    const vehicleSelect = document.getElementById('vehicle-select');
    const calculateBtn = document.getElementById('calculate-btn');
    const distanceInput = document.getElementById('manual-distance');
    const errorMsg = document.getElementById('error-message');
    const resultsSection = document.getElementById('results-section');
    const countrySelect = document.getElementById('country-select');
    const petrolInput = document.getElementById('petrol-price');
    const dieselInput = document.getElementById('diesel-price');
    const roundTripInput = document.getElementById('round-trip');
    const startCoordsInput = document.getElementById('start-coords');
    const endCoordsInput = document.getElementById('end-coords');
    const loadFactorInput = document.getElementById('load-factor');
    const terrainFactorInput = document.getElementById('terrain-factor');

    // Radios
    const fuelRadios = document.querySelectorAll('input[name="fuel-type"]');

    // Result Elements
    const resDistance = document.getElementById('res-distance');
    const resLiters = document.getElementById('res-liters');
    const resCost = document.getElementById('res-cost');
    const resVehicle = document.getElementById('res-vehicle');
    const resKpl = document.getElementById('res-kpl');
    const resFuelDetails = document.getElementById('res-fuel-details');
    const currencyLabels = document.querySelectorAll('.currency');

    // Initialize Map
    try {
        map = new mapboxgl.Map({
            container: 'map-container',
            style: 'mapbox://styles/mapbox/dark-v11',
            center: countryConfig['KE'].center,
            zoom: countryConfig['KE'].zoom
        });
        map.addControl(new mapboxgl.NavigationControl());
    } catch (e) {
        console.error("Map Error:", e);
        errorMsg.textContent = "Map failed to load. Check internet connection.";
    }

    // Geocoders
    const geocoderStart = createGeocoder('Start Location', '#geocoder-start');
    const geocoderEnd = createGeocoder('Destination', '#geocoder-end');

    function createGeocoder(placeholder, containerId) {
        const countryCodes = Object.keys(countryConfig).join(',').toLowerCase();
        const geocoder = new MapboxGeocoder({
            accessToken: mapboxgl.accessToken,
            types: 'place,poi,address',
            placeholder: placeholder,
            countries: countryCodes,
            mapboxgl: mapboxgl,
            marker: false
        });
        geocoder.addTo(containerId);
        return geocoder;
    }

    // --- Vehicle Loading ---
    console.log('Fetching vehicles...');
    fetch('/api/vehicles')
        .then(res => {
            if (!res.ok) throw new Error(`Server returned ${res.status}`);
            return res.json();
        })
        .then(data => {
            console.log(`Loaded ${data.length} vehicles.`);
            allVehicles = data;
            // Filter initially based on checked radio (default Petrol)
            const checkedRadio = document.querySelector('input[name="fuel-type"]:checked');
            filterVehicles(checkedRadio ? checkedRadio.value : 'Petrol');
        })
        .catch(err => {
            console.error('Vehicle Fetch Error:', err);
            vehicleSelect.innerHTML = '<option disabled>⚠️ Function Failed. Reload Page.</option>';
            errorMsg.innerHTML = `<strong>Error:</strong> Could not load vehicles. Is the server running? (${err.message})`;
            errorMsg.style.display = 'block';
        });

    // Filtering Logic
    fuelRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            filterVehicles(e.target.value);
        });
    });

    function filterVehicles(type) {
        vehicleSelect.innerHTML = '<option value="" disabled selected>Select Car...</option>';
        const filtered = allVehicles.filter(v => v.fuel_type === type);

        // Sort
        filtered.sort((a, b) => {
            if (b.year !== a.year) return b.year - a.year;
            return a.model.localeCompare(b.model);
        });

        if (filtered.length === 0) {
            const op = document.createElement('option');
            op.text = `No ${type} vehicles found`;
            op.disabled = true;
            vehicleSelect.add(op);
            return;
        }

        filtered.forEach(v => {
            const op = document.createElement('option');
            op.value = v.id;
            const hybrid = v.is_hybrid ? ' [HYBRID]' : '';
            op.text = `${v.year} ${v.model} ${hybrid} (${v.engine_type})`;
            vehicleSelect.add(op);
        });
    }

    // --- Map Logic ---
    let settingStart = true;
    if (map) {
        map.on('click', async (e) => {
            const coords = [e.lngLat.lng, e.lngLat.lat];
            const name = await reverseGeocode(coords);

            if (settingStart) {
                updatePoint('start', coords, name);
                settingStart = false;
            } else {
                updatePoint('end', coords, name);
                settingStart = true;
            }
            calculateRoute();
        });
    }

    function updatePoint(type, coords, name) {
        const input = type === 'start' ? document.querySelector('#geocoder-start input') : document.querySelector('#geocoder-end input');
        const hidden = type === 'start' ? startCoordsInput : endCoordsInput;

        if (input) input.value = name;
        if (hidden) hidden.value = coords.join(',');

        // Marker
        if (type === 'start') {
            if (startMarker) startMarker.remove();
            startMarker = new mapboxgl.Marker({ color: '#10b981' }).setLngLat(coords).addTo(map);
        } else {
            if (endMarker) endMarker.remove();
            endMarker = new mapboxgl.Marker({ color: '#ef4444' }).setLngLat(coords).addTo(map);
        }
    }

    async function reverseGeocode(coords) {
        try {
            const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${coords[0]},${coords[1]}.json?access_token=${mapboxgl.accessToken}`;
            const res = await fetch(url);
            const d = await res.json();
            return d.features[0] ? d.features[0].place_name : 'Selected Location';
        } catch (e) { return 'Unknown Location'; }
    }

    geocoderStart.on('result', e => { updatePoint('start', e.result.center, e.result.place_name); calculateRoute(); });
    geocoderEnd.on('result', e => { updatePoint('end', e.result.center, e.result.place_name); calculateRoute(); });

    async function calculateRoute() {
        const s = startCoordsInput.value;
        const e = endCoordsInput.value;
        if (!s || !e) return;

        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${s};${e}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes[0]) {
            const r = data.routes[0];
            distanceInput.value = (r.distance / 1000).toFixed(1);

            if (map.getSource('route')) map.getSource('route').setData(r.geometry);
            else map.addLayer({
                id: 'route', type: 'line', source: { type: 'geojson', data: { type: 'Feature', geometry: r.geometry } },
                layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3887be', 'line-width': 5, 'line-opacity': 0.75 }
            });

            // Fit bounds
            const bounds = new mapboxgl.LngLatBounds().extend(s.split(',')).extend(e.split(','));
            map.fitBounds(bounds, { padding: 50 });
        }
    }

    // --- Calculation ---
    calculateBtn.addEventListener('click', () => {
        errorMsg.textContent = '';
        resultsSection.classList.add('hidden');

        const dist = parseFloat(distanceInput.value);
        const vehicleId = vehicleSelect.value;
        if (!dist) { errorMsg.textContent = "Please set a route."; return; }
        if (!vehicleId) { errorMsg.textContent = "Please select a vehicle."; return; }

        const vehicle = allVehicles.find(v => v.id == vehicleId);
        const isRound = roundTripInput.checked;
        const load = parseFloat(loadFactorInput.value) || 1.0;
        const terrain = parseFloat(terrainFactorInput.value) || 1.0;

        // Price Logic
        const price = vehicle.fuel_type === 'Diesel' ? dieselInput.value : petrolInput.value;
        const currency = countryConfig[countrySelect.value].currency;

        // Effective Calc
        let effectiveKpl = vehicle.consumption_kpl * load * terrain;
        if (effectiveKpl < 1) effectiveKpl = 1; // Sanity check

        let totalDist = isRound ? dist * 2 : dist;
        let litersNeeded = totalDist / effectiveKpl;
        let cost = litersNeeded * price;

        // Display
        resDistance.textContent = `${totalDist.toFixed(1)} km ${isRound ? '(Round Trip)' : ''}`;
        resLiters.textContent = `${litersNeeded.toFixed(1)} L`;
        resCost.textContent = `${currency} ${Math.ceil(cost).toLocaleString()}`;
        resFuelDetails.textContent = `${vehicle.fuel_type} @ ${price}`;
        resVehicle.textContent = `${vehicle.year} ${vehicle.model}`;
        resKpl.textContent = `${effectiveKpl.toFixed(1)} km/l (adj)`;

        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    });

    // Country Swap
    countrySelect.addEventListener('change', () => {
        const c = countryConfig[countrySelect.value];
        currencyLabels.forEach(l => l.textContent = c.currency);
        petrolInput.value = c.petrol;
        dieselInput.value = c.diesel;
        map.flyTo({ center: c.center, zoom: c.zoom });
    });
});
