// Mapbox Token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2lyb21hcmkiLCJhIjoiY21qMTNpMWN4MGIxaDNmczhpdWsxZmMzeSJ9.6x648KbPFgw0S8m9FL8Lyg';

// Country Configuration
const countryConfig = {
    'KE': { currency: 'KES', petrol: 180, diesel: 170, center: [36.8219, -1.2921], zoom: 6 },
    'UG': { currency: 'UGX', petrol: 5400, diesel: 5100, center: [32.5825, 0.3476], zoom: 6 },
    'TZ': { currency: 'TZS', petrol: 3200, diesel: 3000, center: [39.2083, -6.7924], zoom: 5 },
    'RW': { currency: 'RWF', petrol: 1600, diesel: 1550, center: [30.1044, -1.9441], zoom: 8 }
};

let map;
let startMarker, endMarker;

document.addEventListener('DOMContentLoaded', () => {
    // Inputs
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

    // Result Elements (Declared once)
    const resDistance = document.getElementById('res-distance');
    const resLiters = document.getElementById('res-liters');
    const resCost = document.getElementById('res-cost');
    const resVehicle = document.getElementById('res-vehicle');
    const resKpl = document.getElementById('res-kpl');
    const resFuelDetails = document.getElementById('res-fuel-details');

    let storedVehicles = [];

    // Initialize Map
    map = new mapboxgl.Map({
        container: 'map-container',
        style: 'mapbox://styles/mapbox/dark-v11',
        center: countryConfig['KE'].center,
        zoom: countryConfig['KE'].zoom
    });

    map.addControl(new mapboxgl.NavigationControl());

    // Initialize Geocoders
    const geocoderStart = new MapboxGeocoder({
        accessToken: mapboxgl.accessToken,
        types: 'place,poi,address',
        placeholder: 'Start Location',
        countries: 'ke,ug,tz,rw',
        mapboxgl: mapboxgl,
        marker: false
    });

    const geocoderEnd = new MapboxGeocoder({
        accessToken: mapboxgl.accessToken,
        types: 'place,poi,address',
        placeholder: 'Destination',
        countries: 'ke,ug,tz,rw',
        mapboxgl: mapboxgl,
        marker: false
    });

    geocoderStart.addTo('#geocoder-start');
    geocoderEnd.addTo('#geocoder-end');

    // Click Map Logic
    let settingStart = true;
    map.on('click', async (e) => {
        const coords = [e.lngLat.lng, e.lngLat.lat];

        try {
            const placeName = await reverseGeocode(coords);

            if (settingStart) {
                updatePoint('start', coords, placeName);
                geocoderStart.setInput(placeName);
                if (document.querySelector('#geocoder-start input')) {
                    document.querySelector('#geocoder-start input').value = placeName;
                }
                settingStart = false;
            } else {
                updatePoint('end', coords, placeName);
                geocoderEnd.setInput(placeName);
                if (document.querySelector('#geocoder-end input')) {
                    document.querySelector('#geocoder-end input').value = placeName;
                }
                settingStart = true;
            }

            calculateDistanceIfReady();

        } catch (err) {
            console.error(err);
            errorMsg.textContent = "Could not find address for this location.";
        }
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
        if (!res.ok) throw new Error('Geocoding failed');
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
                    distanceInput.style.borderColor = '#10b981';

                    if (map.getSource('route')) {
                        map.getSource('route').setData(route.geometry);
                    } else {
                        map.addLayer({
                            id: 'route',
                            type: 'line',
                            source: { type: 'geojson', data: { type: 'Feature', geometry: route.geometry } },
                            layout: { 'line-join': 'round', 'line-cap': 'round' },
                            paint: { 'line-color': '#3887be', 'line-width': 5, 'line-opacity': 0.75 }
                        });
                    }
                }
            } catch (err) {
                console.error(err);
            }
        }
    }

    // Robust Vehicle Loading
    fetch('/api/vehicles')
        .then(response => response.json())
        .then(vehicles => {
            storedVehicles = vehicles;
            // Robust Sort (Newest Year First)
            vehicles.sort((a, b) => {
                const typeA = a.type || '';
                const typeB = b.type || '';
                if (typeA !== typeB) return typeA.localeCompare(typeB);

                const modelA = a.model || '';
                const modelB = b.model || '';
                if (modelA !== modelB) return modelA.localeCompare(modelB);

                const yearA = a.year || 0;
                const yearB = b.year || 0;
                return yearB - yearA;
            });

            vehicleSelect.innerHTML = '<option value="" disabled selected>Select Vehicle (Type to search)</option>';

            const petrolGroup = document.createElement('optgroup');
            petrolGroup.label = "🟢 PETROL VEHICLES";

            const dieselGroup = document.createElement('optgroup');
            dieselGroup.label = "🟡 DIESEL VEHICLES";

            vehicles.forEach(v => {
                const year = v.year ? v.year : '';
                const model = v.model || 'Unknown Model';
                const hybridTag = v.is_hybrid ? ' [HYBRID]' : '';
                const engine = v.engine_type || '';

                const displayText = year ? `${year} ${model} ${hybridTag} (${engine})` : `${model} ${hybridTag} (${engine})`;

                const option = document.createElement('option');
                option.value = v.id;
                option.textContent = displayText;

                if (v.fuel_type === 'Diesel') {
                    dieselGroup.appendChild(option);
                } else {
                    petrolGroup.appendChild(option);
                }
            });

            // Append groups to select
            vehicleSelect.appendChild(petrolGroup);
            vehicleSelect.appendChild(dieselGroup);
        })
        .catch(err => {
            console.error('Error fetching vehicles:', err);
            errorMsg.textContent = 'Failed to load vehicle list.';
        });

    countrySelect.addEventListener('change', () => {
        const conf = countryConfig[countrySelect.value];
        updateCurrency(conf.currency);
        petrolInput.value = conf.petrol;
        dieselInput.value = conf.diesel;
        map.flyTo({ center: conf.center, zoom: conf.zoom });
        geocoderStart.setCountries(countrySelect.value.toLowerCase());
        geocoderEnd.setCountries(countrySelect.value.toLowerCase());
    });

    function updateCurrency(symbol) {
        currencyLabels.forEach(label => label.textContent = symbol);
    }

    calculateBtn.addEventListener('click', async () => {
        errorMsg.textContent = '';
        resultsSection.classList.add('hidden');

        let distance = parseFloat(distanceInput.value);
        const petrolPrice = petrolInput.value;
        const dieselPrice = dieselInput.value;
        const vehicleId = vehicleSelect.value;
        const isRoundTrip = roundTripInput.checked;
        const currentCurrency = countryConfig[countrySelect.value].currency;

        if (!distance || distance <= 0) {
            errorMsg.textContent = 'Please set locations on the map.';
            return;
        }

        if (isRoundTrip) distance *= 2;

        if (!vehicleId) {
            errorMsg.textContent = 'Please select a vehicle.';
            return;
        }

        const selectedVehicle = storedVehicles.find(v => v.id == vehicleId);
        if (!selectedVehicle) return;

        // Use backend logic mainly, but passed for fallback confirmation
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
        resDistance.textContent = `${data.distance_km}`;
        resLiters.textContent = `${data.fuel_needed_liters} L`;
        resCost.textContent = `${currency} ${data.total_cost.toLocaleString()}`;

        // New: Fuel Details (Type @ Price)
        if (resFuelDetails) {
            resFuelDetails.textContent = `${data.fuel_type} @ ${data.price_used}`;
        }

        const v = storedVehicles.find(veh => veh.model === data.vehicle || veh.id == document.getElementById('vehicle-select').value);
        const year = v && v.year ? v.year : '';
        const modelDisplay = v ? `${year} ${v.model}`.trim() : data.vehicle;

        resVehicle.textContent = modelDisplay;
        resKpl.textContent = data.consumption_kpl;

        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }
});
