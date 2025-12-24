// Mapbox Token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2lyb21hcmkiLCJhIjoiY21qMTNpMWN4MGIxaDNmczhpdWsxZmMzeSJ9.6x648KbPFgw0S8m9FL8Lyg';

// Expanded Country Configuration (East & Central Africa)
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
let allVehicles = []; // Store all fetched vehicles

document.addEventListener('DOMContentLoaded', () => {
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
    const currencyLabels = document.querySelectorAll('.currency');
    const startCoordsInput = document.getElementById('start-coords');
    const endCoordsInput = document.getElementById('end-coords');

    // Fuel Type Radios
    const fuelTypeRadios = document.querySelectorAll('input[name="fuel-type"]');

    // Result Elements
    const resDistance = document.getElementById('res-distance');
    const resLiters = document.getElementById('res-liters');
    const resCost = document.getElementById('res-cost');
    const resVehicle = document.getElementById('res-vehicle');
    const resKpl = document.getElementById('res-kpl');
    const resFuelDetails = document.getElementById('res-fuel-details');

    // Initialize Map
    map = new mapboxgl.Map({
        container: 'map-container',
        style: 'mapbox://styles/mapbox/dark-v11',
        center: countryConfig['KE'].center,
        zoom: countryConfig['KE'].zoom
    });

    map.addControl(new mapboxgl.NavigationControl());

    // Initialize Geocoders
    const geocoderStart = createGeocoder('Start Location', '#geocoder-start');
    const geocoderEnd = createGeocoder('Destination', '#geocoder-end');

    function createGeocoder(placeholder, containerId) {
        // Construct country string "ke,ug,tz,rw,et,ss,cd,bi,so"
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

    // --- Vehicle Logic ---

    // Load Vehicles
    fetch('/api/vehicles')
        .then(response => response.json())
        .then(vehicles => {
            allVehicles = vehicles;
            // Default filter: Petrol (checked by default in HTML)
            filterVehicles('Petrol');
        })
        .catch(err => {
            console.error('Error fetching vehicles:', err);
            errorMsg.textContent = 'Failed to load vehicle list.';
        });

    // Listen for Fuel Type Change
    fuelTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            filterVehicles(e.target.value);
        });
    });

    function filterVehicles(fuelType) {
        // Clear current options
        vehicleSelect.innerHTML = '<option value="" disabled selected>Select Your Car</option>';

        // Filter list
        const filtered = allVehicles.filter(v => v.fuel_type === fuelType);

        // Sort: Year Desc ending, then Model
        filtered.sort((a, b) => {
            if (b.year !== a.year) return b.year - a.year;
            return a.model.localeCompare(b.model);
        });

        if (filtered.length === 0) {
            const option = document.createElement('option');
            option.textContent = `No ${fuelType} vehicles found.`;
            option.disabled = true;
            vehicleSelect.appendChild(option);
            return;
        }

        filtered.forEach(v => {
            const hybridTag = v.is_hybrid ? ' [HYBRID]' : '';
            const option = document.createElement('option');
            option.value = v.id;
            option.textContent = `${v.year} ${v.model} ${hybridTag} (${v.engine_type})`;
            vehicleSelect.appendChild(option);
        });
    }

    // --- Map Logic ---

    // Click Map Logic
    let settingStart = true;
    map.on('click', async (e) => {
        const coords = [e.lngLat.lng, e.lngLat.lat];
        try {
            const placeName = await reverseGeocode(coords);
            if (settingStart) {
                updatePoint('start', coords, placeName);
                if (document.querySelector('#geocoder-start input')) document.querySelector('#geocoder-start input').value = placeName;
                settingStart = false;
            } else {
                updatePoint('end', coords, placeName);
                if (document.querySelector('#geocoder-end input')) document.querySelector('#geocoder-end input').value = placeName;
                settingStart = true;
            }
            calculateDistanceIfReady();
        } catch (err) { console.error(err); }
    });

    function updatePoint(type, coords, name) {
        if (type === 'start') {
            if (startMarker) startMarker.remove();
            startMarker = new mapboxgl.Marker({ color: '#10b981' }).setLngLat(coords).addTo(map);
            startCoordsInput.value = coords.join(',');
        } else {
            if (endMarker) endMarker.remove();
            endMarker = new mapboxgl.Marker({ color: '#ef4444' }).setLngLat(coords).addTo(map);
            endCoordsInput.value = coords.join(',');
        }
        if (startMarker && endMarker) {
            const bounds = new mapboxgl.LngLatBounds().extend(startMarker.getLngLat()).extend(endMarker.getLngLat());
            map.fitBounds(bounds, { padding: 50 });
        }
    }

    async function reverseGeocode(coords) {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${coords[0]},${coords[1]}.json?access_token=${mapboxgl.accessToken}`;
        const res = await fetch(url);
        const data = await res.json();
        return data.features && data.features.length > 0 ? data.features[0].place_name : `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`;
    }

    geocoderStart.on('result', (e) => {
        updatePoint('start', e.result.center, e.result.place_name);
        calculateDistanceIfReady();
    });

    geocoderEnd.on('result', (e) => {
        updatePoint('end', e.result.center, e.result.place_name);
        calculateDistanceIfReady();
    });

    async function calculateDistanceIfReady() {
        const start = startCoordsInput.value;
        const end = endCoordsInput.value;
        if (start && end) {
            try {
                const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start};${end}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
                const response = await fetch(url);
                const data = await response.json();
                if (data.routes && data.routes.length > 0) {
                    const route = data.routes[0];
                    const distanceKm = (route.distance / 1000).toFixed(1);
                    distanceInput.value = distanceKm;
                    if (map.getSource('route')) map.getSource('route').setData(route.geometry);
                    else map.addLayer({
                        id: 'route', type: 'line', source: { type: 'geojson', data: { type: 'Feature', geometry: route.geometry } },
                        layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3887be', 'line-width': 5, 'line-opacity': 0.75 }
                    });
                }
            } catch (err) { console.error(err); }
        }
    }

    // --- Country Change ---
    countrySelect.addEventListener('change', () => {
        const conf = countryConfig[countrySelect.value];
        updateCurrency(conf.currency);
        petrolInput.value = conf.petrol;
        dieselInput.value = conf.diesel;
        map.flyTo({ center: conf.center, zoom: conf.zoom });
    });

    function updateCurrency(symbol) {
        currencyLabels.forEach(label => label.textContent = symbol);
    }

    // --- Calculate ---
    calculateBtn.addEventListener('click', async () => {
        errorMsg.textContent = '';
        resultsSection.classList.add('hidden');

        let distance = parseFloat(distanceInput.value);
        const petrolPrice = petrolInput.value;
        const dieselPrice = dieselInput.value;
        const vehicleId = vehicleSelect.value;
        const isRoundTrip = roundTripInput.checked;
        const currentCurrency = countryConfig[countrySelect.value].currency;

        if (!distance || distance <= 0) { errorMsg.textContent = 'Please set locations on the map.'; return; }
        if (isRoundTrip) distance *= 2;
        if (!vehicleId) { errorMsg.textContent = 'Please select a vehicle.'; return; }

        const selectedVehicle = allVehicles.find(v => v.id == vehicleId);
        if (!selectedVehicle) return;

        const price = selectedVehicle.fuel_type === 'Diesel' ? dieselPrice : petrolPrice;

        try {
            calculateBtn.disabled = true;
            calculateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Calculating...';

            const response = await fetch('/api/calculate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ distance_km: distance, price_per_liter: price, vehicle_id: vehicleId })
            });

            if (!response.ok) throw new Error('Calculation failed');
            const result = await response.json();

            if (isRoundTrip) result.distance_km += ' (Round Trip)';
            displayResults(result, currentCurrency);

        } catch (err) {
            errorMsg.textContent = err.message;
        } finally {
            calculateBtn.disabled = false;
            calculateBtn.innerHTML = 'Calculate Cost <i class="fas fa-arrow-right"></i>';
        }
    });

    function displayResults(data, currency) {
        if (resDistance) resDistance.textContent = `${data.distance_km}`;
        if (resLiters) resLiters.textContent = `${data.fuel_needed_liters} L`;
        if (resCost) resCost.textContent = `${currency} ${data.total_cost.toLocaleString()}`;
        if (resFuelDetails) resFuelDetails.textContent = `${data.fuel_type} @ ${data.price_used}`;

        const v = allVehicles.find(veh => veh.model === data.vehicle || veh.id == document.getElementById('vehicle-select').value);
        const year = v && v.year ? v.year : '';
        const modelDisplay = v ? `${year} ${v.model}`.trim() : data.vehicle;

        if (resVehicle) resVehicle.textContent = modelDisplay;
        if (resKpl) resKpl.textContent = data.consumption_kpl;

        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }
});
