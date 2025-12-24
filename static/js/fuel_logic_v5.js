// Mapbox Token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2lyb21hcmkiLCJhIjoiY21qMTNpMWN4MGIxaDNmczhpdWsxZmMzeSJ9.6x648KbPFgw0S8m9FL8Lyg';

// Country Config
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
    console.log('Fuel App V5 Logic Loaded');

    // UI Refs
    const petrolList = document.getElementById('petrol-list');
    const dieselList = document.getElementById('diesel-list');
    const selectedVehicleInput = document.getElementById('selected-vehicle-id');

    const calculateBtn = document.getElementById('calculate-btn');
    const distanceInput = document.getElementById('manual-distance');
    const errorMsg = document.getElementById('error-message');
    const resultsSection = document.getElementById('results-section');

    // Inputs
    const countrySelect = document.getElementById('country-select');
    const petrolPriceInput = document.getElementById('petrol-price');
    const dieselPriceInput = document.getElementById('diesel-price');
    const roundTripInput = document.getElementById('round-trip');
    const loadSelect = document.getElementById('load-factor');
    const terrainSelect = document.getElementById('terrain-factor');

    const currencyLabels = document.querySelectorAll('.currency');
    const startCoordsInput = document.getElementById('start-coords');
    const endCoordsInput = document.getElementById('end-coords');

    // Result Spans
    const resDistance = document.getElementById('res-distance');
    const resLiters = document.getElementById('res-liters');
    const resCost = document.getElementById('res-cost');
    const resVehicle = document.getElementById('res-vehicle');
    const resKpl = document.getElementById('res-kpl');
    const resFuelDetails = document.getElementById('res-fuel-details');

    // --- 1. Load Vehicles ---
    fetch('/api/vehicles')
        .then(res => {
            if (!res.ok) throw new Error('API Error');
            return res.json();
        })
        .then(data => {
            allVehicles = data;
            if (data.length === 0) throw new Error('No Vehicles in Database');

            populateLists(data);
        })
        .catch(err => {
            console.error(err);
            errorMsg.style.display = 'block';
            errorMsg.innerHTML = '❌ <strong>CRITICAL ERROR:</strong> Vehicles failed to load.<br>Please restart the server (run.bat).';
            alert("System Error: Vehicles could not be loaded from the server.\nPlease restart the application.");
        });

    function populateLists(vehicles) {
        // Clear
        petrolList.innerHTML = '';
        dieselList.innerHTML = '';

        // Sort Newest First
        vehicles.sort((a, b) => b.year - a.year);

        vehicles.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.id;
            const hybrid = v.is_hybrid ? ' [H]' : '';
            opt.text = `${v.year} ${v.model} ${hybrid} (${v.engine_type})`;

            if (v.fuel_type === 'Diesel') {
                dieselList.appendChild(opt);
            } else {
                petrolList.appendChild(opt);
            }
        });
    }

    // --- 2. List Selection Logic ---
    petrolList.addEventListener('change', () => {
        dieselList.selectedIndex = -1; // Deselect Diesel side
        selectedVehicleInput.value = petrolList.value;
        enableCalculate();
    });

    dieselList.addEventListener('change', () => {
        petrolList.selectedIndex = -1; // Deselect Petrol side
        selectedVehicleInput.value = dieselList.value;
        enableCalculate();
    });

    function enableCalculate() {
        calculateBtn.disabled = false;
        calculateBtn.innerHTML = 'Calculate Cost <i class="fas fa-arrow-right"></i>';
        calculateBtn.style.opacity = '1';
    }

    // --- 3. Map Logic ---
    try {
        map = new mapboxgl.Map({
            container: 'map-container',
            style: 'mapbox://styles/mapbox/dark-v11',
            center: countryConfig['KE'].center,
            zoom: countryConfig['KE'].zoom
        });
        map.addControl(new mapboxgl.NavigationControl());
    } catch (e) { console.error(e); }

    // Geocoders
    const geocoderStart = createGeocoder('Start Location', '#geocoder-start');
    const geocoderEnd = createGeocoder('Destination', '#geocoder-end');

    function createGeocoder(ph, cid) {
        const codes = Object.keys(countryConfig).join(',').toLowerCase();
        const g = new MapboxGeocoder({
            accessToken: mapboxgl.accessToken,
            types: 'place,poi,address',
            placeholder: ph,
            countries: codes,
            mapboxgl: mapboxgl,
            marker: false
        });
        g.addTo(cid);
        return g;
    }

    // Click Map
    let isStart = true;
    if (map) {
        map.on('click', async (e) => {
            const coords = [e.lngLat.lng, e.lngLat.lat];
            const name = await reverseGeocode(coords);

            if (isStart) {
                updatePoint('start', coords, name);
                isStart = false;
            } else {
                updatePoint('end', coords, name);
                isStart = true;
            }
            calcRoute();
        });
    }

    function updatePoint(type, coords, name) {
        const inp = document.querySelector(type === 'start' ? '#geocoder-start input' : '#geocoder-end input');
        const hidden = document.getElementById(type === 'start' ? 'start-coords' : 'end-coords');

        if (inp) inp.value = name;
        if (hidden) hidden.value = coords.join(',');

        if (type === 'start') {
            if (startMarker) startMarker.remove();
            startMarker = new mapboxgl.Marker({ color: '#10b981' }).setLngLat(coords).addTo(map);
        } else {
            if (endMarker) endMarker.remove();
            endMarker = new mapboxgl.Marker({ color: '#ef4444' }).setLngLat(coords).addTo(map);
        }
    }

    async function reverseGeocode(c) {
        try {
            const u = `https://api.mapbox.com/geocoding/v5/mapbox.places/${c[0]},${c[1]}.json?access_token=${mapboxgl.accessToken}`;
            const r = await fetch(u);
            const d = await r.json();
            return d.features[0] ? d.features[0].place_name : 'Selected';
        } catch { return 'Pinned Location'; }
    }

    geocoderStart.on('result', e => { updatePoint('start', e.result.center, e.result.place_name); calcRoute(); });
    geocoderEnd.on('result', e => { updatePoint('end', e.result.center, e.result.place_name); calcRoute(); });

    async function calcRoute() {
        const s = startCoordsInput.value;
        const e = endCoordsInput.value;
        if (!s || !e) return;

        const u = `https://api.mapbox.com/directions/v5/mapbox/driving/${s};${e}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        const res = await fetch(u);
        const d = await res.json();

        if (d.routes && d.routes[0]) {
            const r = d.routes[0];
            distanceInput.value = (r.distance / 1000).toFixed(1);

            if (map.getSource('route')) map.getSource('route').setData(r.geometry);
            else map.addLayer({
                id: 'route', type: 'line', source: { type: 'geojson', data: { type: 'Feature', geometry: r.geometry } },
                layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3887be', 'line-width': 5, 'line-opacity': 0.75 }
            });

            const b = new mapboxgl.LngLatBounds().extend(s.split(',')).extend(e.split(','));
            map.fitBounds(b, { padding: 50 });
        }
    }

    // --- 4. Calculate Final ---
    calculateBtn.addEventListener('click', () => {
        errorMsg.style.display = 'none';
        resultsSection.classList.add('hidden');

        const vid = selectedVehicleInput.value;
        const dist = parseFloat(distanceInput.value);

        if (!dist) { errorMsg.textContent = 'Set Route First'; errorMsg.style.display = 'block'; return; }
        if (!vid) { errorMsg.textContent = 'Select a Vehicle'; errorMsg.style.display = 'block'; return; }

        // Factors
        const load = parseFloat(loadSelect.value);
        const terrain = parseFloat(terrainSelect.value);
        const isRound = roundTripInput.checked;

        const vehicle = allVehicles.find(v => v.id == vid);
        const config = countryConfig[countrySelect.value];
        const price = vehicle.fuel_type === 'Diesel' ? parseFloat(dieselPriceInput.value) : parseFloat(petrolPriceInput.value);

        // Math
        let adjustedKpl = vehicle.consumption_kpl * load * terrain;
        if (adjustedKpl < 1) adjustedKpl = 1;

        let totalDist = isRound ? dist * 2 : dist;
        let liters = totalDist / adjustedKpl;
        let cost = liters * price;

        // Render
        resDistance.textContent = `${totalDist.toFixed(1)} km ${isRound ? '(Return)' : ''}`;
        resLiters.textContent = `${liters.toFixed(1)} L`;
        resCost.textContent = `${config.currency} ${Math.ceil(cost).toLocaleString()}`;
        resFuelDetails.textContent = `${vehicle.fuel_type} @ ${price}`;
        resVehicle.textContent = `${vehicle.year} ${vehicle.model}`;
        resKpl.textContent = `${adjustedKpl.toFixed(1)} kpl (Est)`;

        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    });

    // Country Change
    countrySelect.addEventListener('change', () => {
        const c = countryConfig[countrySelect.value];
        currencyLabels.forEach(l => l.textContent = c.currency);
        petrolPriceInput.value = c.petrol;
        dieselPriceInput.value = c.diesel;
        map.flyTo({ center: c.center, zoom: c.zoom });
    });
});
