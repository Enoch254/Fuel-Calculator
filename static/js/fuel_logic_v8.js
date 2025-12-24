// Mapbox Token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2lyb21hcmkiLCJhIjoiY21qMTNpMWN4MGIxaDNmczhpdWsxZmMzeSJ9.6x648KbPFgw0S8m9FL8Lyg';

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
    console.log('Fuel App V8 (Trucks & 1996+) Loaded');

    // UI Refs
    const petrolDropdown = document.getElementById('petrol-dropdown');
    const dieselDropdown = document.getElementById('diesel-dropdown');
    const truckDropdown = document.getElementById('truck-dropdown');
    const selectedVehicleInput = document.getElementById('selected-vehicle-id');

    // Truck Inputs
    const loadSelect = document.getElementById('load-factor');
    const terrainSelect = document.getElementById('terrain-factor');
    const lorryOptionsDiv = document.getElementById('lorry-options');

    // Cards
    const petrolCard = document.querySelector('.petrol-card');
    const dieselCard = document.querySelector('.diesel-card');
    const truckCard = document.querySelector('.truck-card');

    const calculateBtn = document.getElementById('calculate-btn');
    const distanceInput = document.getElementById('manual-distance');
    const resultsSection = document.getElementById('results-section');

    const countrySelect = document.getElementById('country-select');
    const petrolPriceInput = document.getElementById('petrol-price');
    const dieselPriceInput = document.getElementById('diesel-price');
    const roundTripInput = document.getElementById('round-trip');
    const errorMsg = document.getElementById('error-message');

    // Results
    const resDistance = document.getElementById('res-distance');
    const resLiters = document.getElementById('res-liters');
    const resCost = document.getElementById('res-cost');
    const resVehicle = document.getElementById('res-vehicle');
    const resKpl = document.getElementById('res-kpl');
    const resFuelDetails = document.getElementById('res-fuel-details');

    // --- 1. Load Vehicles ---
    fetch('/api/vehicles')
        .then(res => res.json())
        .then(data => {
            allVehicles = data;
            populateDropdowns(data);
        })
        .catch(err => {
            console.error(err);
            errorMsg.textContent = "Error loading vehicles (Check Server)";
            errorMsg.style.display = 'block';
        });

    function populateDropdowns(vehicles) {
        petrolDropdown.innerHTML = '<option value="" selected>-- Select Petrol Car --</option>';
        dieselDropdown.innerHTML = '<option value="" selected>-- Select Diesel Car --</option>';
        truckDropdown.innerHTML = '<option value="" selected>-- Select Lorry/Truck --</option>';

        // Sort: Year Descending
        vehicles.sort((a, b) => b.year - a.year);

        vehicles.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.id;
            const hybrid = v.is_hybrid ? ' [Hybrid]' : '';
            opt.text = `${v.year} ${v.model} ${hybrid}`;

            if (v.type === 'Truck') {
                truckDropdown.appendChild(opt);
            } else if (v.fuel_type === 'Diesel') {
                dieselDropdown.appendChild(opt);
            } else {
                petrolDropdown.appendChild(opt);
            }
        });
    }

    // --- 2. Selection Logic ---
    function clearSelections(except) {
        if (except !== 'petrol') { petrolDropdown.value = ""; petrolCard.style.opacity = '0.6'; }
        if (except !== 'diesel') { dieselDropdown.value = ""; dieselCard.style.opacity = '0.6'; }
        if (except !== 'truck') { truckDropdown.value = ""; truckCard.style.opacity = '0.6'; }

        // Disable Lorry Options if not truck
        if (except !== 'truck') {
            lorryOptionsDiv.style.opacity = '0.4';
            lorryOptionsDiv.style.pointerEvents = 'none';
        } else {
            lorryOptionsDiv.style.opacity = '1';
            lorryOptionsDiv.style.pointerEvents = 'auto';
        }
    }

    // Init state
    clearSelections('none');

    petrolDropdown.addEventListener('change', () => {
        if (petrolDropdown.value) {
            clearSelections('petrol');
            selectedVehicleInput.value = petrolDropdown.value;
            petrolCard.style.opacity = '1';
        }
    });

    dieselDropdown.addEventListener('change', () => {
        if (dieselDropdown.value) {
            clearSelections('diesel');
            selectedVehicleInput.value = dieselDropdown.value;
            dieselCard.style.opacity = '1';
        }
    });

    truckDropdown.addEventListener('change', () => {
        if (truckDropdown.value) {
            clearSelections('truck');
            selectedVehicleInput.value = truckDropdown.value;
            truckCard.style.opacity = '1';
        }
    });

    // --- 3. Map Logic (Standard) ---
    try {
        map = new mapboxgl.Map({
            container: 'map-container',
            style: 'mapbox://styles/mapbox/dark-v11',
            center: countryConfig['KE'].center,
            zoom: countryConfig['KE'].zoom
        });
        map.addControl(new mapboxgl.NavigationControl());
    } catch (e) {
        console.error("Mapbox Error:", e);
        errorMsg.textContent = "Map failed to load. Check console/internet.";
        errorMsg.style.display = 'block';
    }

    const geocoderStart = createGeocoder('Start Location', '#geocoder-start');
    const geocoderEnd = createGeocoder('Destination', '#geocoder-end');

    function createGeocoder(ph, cid) {
        const codes = Object.keys(countryConfig).join(',').toLowerCase();
        const g = new MapboxGeocoder({
            accessToken: mapboxgl.accessToken, types: 'place,poi,address',
            placeholder: ph, countries: codes, mapboxgl: mapboxgl, marker: false
        });
        g.addTo(cid);
        return g;
    }

    // Map Click and Route Calc (Same as before)
    // ... [Abbreviated for brevity, logic remains identical to V7] ...
    // START MAP LOGIC COPY
    let isStart = true;
    if (map) {
        map.on('click', async (e) => {
            const coords = [e.lngLat.lng, e.lngLat.lat];
            const name = await reverseGeocode(coords);
            if (isStart) { updatePoint('start', coords, name); isStart = false; }
            else { updatePoint('end', coords, name); isStart = true; }
            calcRoute();
        });
    }
    function updatePoint(type, coords, name) {
        const inp = document.querySelector(type === 'start' ? '#geocoder-start input' : '#geocoder-end input');
        const hidden = document.getElementById(type === 'start' ? 'start-coords' : 'end-coords');
        if (inp) inp.value = name;
        if (hidden) hidden.value = coords.join(',');
        if (type === 'start') { if (startMarker) startMarker.remove(); startMarker = new mapboxgl.Marker({ color: '#10b981' }).setLngLat(coords).addTo(map); }
        else { if (endMarker) endMarker.remove(); endMarker = new mapboxgl.Marker({ color: '#ef4444' }).setLngLat(coords).addTo(map); }
    }
    async function reverseGeocode(c) {
        try { const u = `https://api.mapbox.com/geocoding/v5/mapbox.places/${c[0]},${c[1]}.json?access_token=${mapboxgl.accessToken}`; const r = await fetch(u); const d = await r.json(); return d.features[0] ? d.features[0].place_name : 'Loc'; } catch { return 'Loc'; }
    }
    geocoderStart.on('result', e => { updatePoint('start', e.result.center, e.result.place_name); calcRoute(); });
    geocoderEnd.on('result', e => { updatePoint('end', e.result.center, e.result.place_name); calcRoute(); });
    async function calcRoute() {
        const s = document.getElementById('start-coords').value;
        const e = document.getElementById('end-coords').value;
        if (!s || !e) return;
        const u = `https://api.mapbox.com/directions/v5/mapbox/driving/${s};${e}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        const res = await fetch(u);
        const d = await res.json();
        if (d.routes && d.routes[0]) {
            const r = d.routes[0];
            distanceInput.value = (r.distance / 1000).toFixed(1);
            if (map.getSource('route')) map.getSource('route').setData(r.geometry);
            else map.addLayer({ id: 'route', type: 'line', source: { type: 'geojson', data: { type: 'Feature', geometry: r.geometry } }, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3887be', 'line-width': 5, 'line-opacity': 0.75 } });
            const b = new mapboxgl.LngLatBounds().extend(s.split(',')).extend(e.split(','));
            map.fitBounds(b, { padding: 50 });
        }
    }
    // END MAP LOGIC COPY

    // --- 4. Calculation Logic (V8) ---
    calculateBtn.addEventListener('click', () => {
        const vid = selectedVehicleInput.value;
        const dist = parseFloat(distanceInput.value);

        if (!dist) { alert("Set Route First!"); return; }
        if (!vid) { alert("Select a Vehicle!"); return; }

        const vehicle = allVehicles.find(v => v.id == vid);
        const isTruck = vehicle.type === 'Truck';

        // Load/Terrain only apply if Truck
        let load = 1.0;
        let terrain = 1.0;

        if (isTruck) {
            load = parseFloat(loadSelect.value);
            terrain = parseFloat(terrainSelect.value);
        }

        const isRound = roundTripInput.checked;
        const config = countryConfig[countrySelect.value];
        const price = vehicle.fuel_type === 'Diesel' ? parseFloat(dieselPriceInput.value) : parseFloat(petrolPriceInput.value);

        let kpl = vehicle.consumption_kpl * load * terrain;
        if (kpl < 0.5) kpl = 0.5; // Min limit for heavy trucks

        let totalDist = isRound ? dist * 2 : dist;
        let liters = totalDist / kpl;
        let cost = liters * price;

        let costStr = `${config.currency} ${Math.ceil(cost).toLocaleString()}`;

        // Display
        resDistance.textContent = `${totalDist.toFixed(1)} km`;
        resLiters.textContent = `${liters.toFixed(1)} L`;
        resCost.textContent = costStr;
        resFuelDetails.textContent = `${vehicle.fuel_type} @ ${price}`;
        resVehicle.textContent = `${vehicle.year} ${vehicle.model} ${isTruck ? '(TRUCK)' : ''}`;
        resKpl.textContent = `${kpl.toFixed(1)} kpl`;

        resultsSection.scrollIntoView({ behavior: 'smooth' });

        // Alert
        alert(`Estimated Cost: ${costStr}\nVehicle: ${vehicle.model}\nDistance: ${totalDist} km`);
    });

    // Country Change
    countrySelect.addEventListener('change', () => {
        const c = countryConfig[countrySelect.value];
        document.querySelectorAll('.currency').forEach(l => l.textContent = c.currency);
        petrolPriceInput.value = c.petrol;
        dieselPriceInput.value = c.diesel;
        map.flyTo({ center: c.center, zoom: c.zoom });
    });
});
