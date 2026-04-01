/**
 * app.js - Main Dashboard Logic
 */

let activeBuoy = 'tejo';
let map, markers = {}, polylines = {};
let mainChart;
let simulationInterval;
let isPaused = false;
let nextReadingSeconds = 120;

const PARAM_KEYS = ['temp', 'ph', 'do', 'turb', 'cond', 'amm', 'hard', 'tds', 'chlor'];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    initDashboard();
    startSimulation();
    setupEventListeners();
});

function initMap() {
    // Center of Portugal
    map = L.map('map', {
        zoomControl: false,
        attributionControl: true
    }).setView([39.5, -8.0], 7);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Initialize markers and paths
    ['tejo', 'douro'].forEach(key => {
        const config = BUOY_CONFIGS[key];
        const points = window.dataGenerator.getLatestPoints(key, 400);
        const latlngs = points.map(p => [p.lat, p.lng]);

        polylines[key] = L.polyline(latlngs, {
            color: config.color,
            weight: 3,
            opacity: 0.4,
            dashArray: '5, 10'
        }).addTo(map);

        const lastPoint = points[points.length - 1];
        const icon = L.divIcon({
            className: 'buoy-marker',
            html: `<div class="marker-pulse" style="background: ${config.color}"></div><div class="marker-pin" style="background: ${config.color}"></div>`,
            iconSize: [30, 30]
        });

        markers[key] = L.marker([lastPoint.lat, lastPoint.lng], { icon }).addTo(map);
        markers[key].bindPopup(`<b>${config.name}</b><br>ID: ${config.id}`);
    });
}

function initDashboard() {
    renderParameterCards();
    initChart();
    updateDashboardUI();
}

function renderParameterCards() {
    const grid = document.getElementById('parameter-grid');
    grid.innerHTML = '';

    PARAM_KEYS.forEach(key => {
        const card = document.createElement('div');
        card.className = 'parameter-card bg-[#0f0f11] rounded-2xl border border-slate-800 p-5 shadow-lg flex flex-col justify-between h-full';
        card.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h4 class="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1" data-i18n="${key}">${t(key)}</h4>
                    <div class="flex items-baseline gap-2">
                        <span id="val-${key}" class="text-2xl font-mono font-bold text-white">--</span>
                        <span class="text-[10px] text-slate-500 font-bold uppercase tracking-tighter" data-i18n="unit_${key}">${t('unit_' + key)}</span>
                    </div>
                </div>
                <div id="trend-${key}" class="flex items-center gap-1 text-[10px] font-bold uppercase">
                    <i data-lucide="minus" class="w-3 h-3"></i>
                    <span>--</span>
                </div>
            </div>
            <div class="h-12 w-full mt-auto">
                <canvas id="sparkline-${key}"></canvas>
            </div>
        `;
        grid.appendChild(card);
    });
    lucide.createIcons();
}

function initChart() {
    const ctx = document.getElementById('mainChart').getContext('2d');
    mainChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: t('temp'),
                data: [],
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true,
                pointRadius: 0,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: '#0f0f11',
                    titleColor: '#94a3b8',
                    bodyColor: '#f8fafc',
                    borderColor: '#1e1e24',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#475569', font: { size: 10, family: 'monospace' } }
                },
                y: {
                    grid: { color: '#1e1e24' },
                    ticks: { color: '#475569', font: { size: 10, family: 'monospace' } }
                }
            }
        }
    });
}

function updateDashboardUI() {
    const points = window.dataGenerator.getLatestPoints(activeBuoy, 50);
    const current = points[points.length - 1];
    const previous = points[points.length - 2];

    // Update Header Stats
    const totalReadings = window.dataGenerator.data.tejo.length + window.dataGenerator.data.douro.length + 1228 - 800;
    document.getElementById('global-counter').textContent = (1228 + (window.dataGenerator.data.tejo.length - 400) + (window.dataGenerator.data.douro.length - 400)).toLocaleString();
    document.getElementById('active-buoy-name').textContent = BUOY_CONFIGS[activeBuoy].name;
    document.getElementById('last-update-time').textContent = new Date(current.timestamp).toLocaleTimeString();

    // Update Status Badge
    const status = window.dataGenerator.getStatus(current.params);
    const badge = document.getElementById('status-badge');
    badge.textContent = t(status);
    badge.className = `px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
        status === 'optimal' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
        status === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
        'bg-red-500/10 border-red-500/20 text-red-400'
    }`;

    // Update Parameter Cards
    PARAM_KEYS.forEach(key => {
        const val = current.params[key];
        const prevVal = previous ? previous.params[key] : val;
        const diff = val - prevVal;

        document.getElementById(`val-${key}`).textContent = val.toFixed(key === 'chlor' || key === 'amm' ? 2 : 1);
        
        const trendEl = document.getElementById(`trend-${key}`);
        if (Math.abs(diff) < 0.01) {
            trendEl.innerHTML = `<i data-lucide="minus" class="w-3 h-3"></i><span>Stable</span>`;
            trendEl.className = "flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500";
        } else if (diff > 0) {
            trendEl.innerHTML = `<i data-lucide="arrow-up" class="w-3 h-3"></i><span>+${diff.toFixed(2)}</span>`;
            trendEl.className = "flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-500";
        } else {
            trendEl.innerHTML = `<i data-lucide="arrow-down" class="w-3 h-3"></i><span>${diff.toFixed(2)}</span>`;
            trendEl.className = "flex items-center gap-1 text-[10px] font-bold uppercase text-red-500";
        }
        
        updateSparkline(key, points.slice(-20).map(p => p.params[key]));
    });

    // Update Main Chart
    const activeParam = document.querySelector('.chart-toggle.active').dataset.param;
    updateMainChart(activeParam);

    // Update Table
    updateDataTable(points.slice(-10).reverse());

    // Update Map
    updateMap();

    lucide.createIcons();
}

function updateSparkline(key, data) {
    const canvas = document.getElementById(`sparkline-${key}`);
    const ctx = canvas.getContext('2d');
    
    // Clear and resize
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const width = canvas.width;
    const height = canvas.height;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    ctx.beginPath();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    data.forEach((val, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
}

function updateMainChart(paramKey) {
    const points = window.dataGenerator.getLatestPoints(activeBuoy, 50);
    const labels = points.map(p => new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    
    // Map internal key to display key if needed
    const dataKeyMap = {
        'temp': 'temp',
        'ph': 'ph',
        'do': 'do',
        'turb': 'turb'
    };
    
    const data = points.map(p => p.params[dataKeyMap[paramKey]]);

    mainChart.data.labels = labels;
    mainChart.data.datasets[0].label = t(dataKeyMap[paramKey]);
    mainChart.data.datasets[0].data = data;
    mainChart.data.datasets[0].borderColor = BUOY_CONFIGS[activeBuoy].color;
    mainChart.data.datasets[0].backgroundColor = BUOY_CONFIGS[activeBuoy].color + '1a';
    mainChart.update('none');
}

function updateDataTable(points) {
    const tbody = document.getElementById('data-table-body');
    tbody.innerHTML = '';

    points.forEach(p => {
        const status = window.dataGenerator.getStatus(p.params);
        const row = document.createElement('tr');
        row.className = "border-b border-slate-800/50 hover:bg-slate-900/30 transition-colors";
        row.innerHTML = `
            <td class="px-6 py-4 text-slate-500">#${p.id}</td>
            <td class="px-6 py-4">${new Date(p.timestamp).toLocaleString()}</td>
            <td class="px-6 py-4 text-[9px]">${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</td>
            <td class="px-6 py-4">${p.params.temp.toFixed(1)}</td>
            <td class="px-6 py-4">${p.params.ph.toFixed(1)}</td>
            <td class="px-6 py-4">${p.params.do.toFixed(1)}</td>
            <td class="px-6 py-4">${p.params.turb.toFixed(1)}</td>
            <td class="px-6 py-4">
                <span class="px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-tighter ${
                    status === 'optimal' ? 'bg-emerald-500/10 text-emerald-400' :
                    status === 'warning' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-red-500/10 text-red-400'
                }">${t(status)}</span>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function updateMap() {
    ['tejo', 'douro'].forEach(key => {
        const points = window.dataGenerator.getLatestPoints(key, 400);
        const current = points[points.length - 1];
        
        markers[key].setLatLng([current.lat, current.lng]);
        
        const latlngs = points.map(p => [p.lat, p.lng]);
        polylines[key].setLatLngs(latlngs);
    });

    if (document.getElementById('auto-center').checked) {
        const current = markers[activeBuoy].getLatLng();
        map.panTo(current);
    }
}

function startSimulation() {
    simulationInterval = setInterval(() => {
        if (isPaused) return;

        nextReadingSeconds--;
        if (nextReadingSeconds <= 0) {
            // Generate new data for both buoys
            window.dataGenerator.generateNewReading('tejo');
            window.dataGenerator.generateNewReading('douro');
            
            updateDashboardUI();
            nextReadingSeconds = 120;
        }
        
        document.getElementById('next-reading-countdown').textContent = `${nextReadingSeconds}s`;
    }, 1000);
}

function setupEventListeners() {
    // Buoy Selection
    document.getElementById('btn-buoy-tejo').addEventListener('click', () => switchBuoy('tejo'));
    document.getElementById('btn-buoy-douro').addEventListener('click', () => switchBuoy('douro'));

    // Simulation Controls
    document.getElementById('sim-toggle').addEventListener('click', () => {
        isPaused = !isPaused;
        const icon = document.getElementById('sim-icon');
        icon.setAttribute('data-lucide', isPaused ? 'play' : 'pause');
        lucide.createIcons();
    });

    document.getElementById('reset-sim').addEventListener('click', () => {
        if (confirm("Reset simulation to starting point?")) {
            window.dataGenerator = new DataGenerator();
            nextReadingSeconds = 120;
            updateDashboardUI();
            map.setView([39.5, -8.0], 7);
        }
    });

    // Chart Toggles
    document.querySelectorAll('.chart-toggle').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.chart-toggle').forEach(b => b.classList.remove('active', 'bg-slate-800', 'text-white'));
            document.querySelectorAll('.chart-toggle').forEach(b => b.classList.add('text-slate-500'));
            
            e.target.classList.add('active', 'bg-slate-800', 'text-white');
            e.target.classList.remove('text-slate-500');
            
            updateMainChart(e.target.dataset.param);
        });
    });

    // Export CSV
    document.getElementById('export-csv').addEventListener('click', exportToCSV);
}

function switchBuoy(key) {
    activeBuoy = key;
    document.querySelectorAll('.buoy-btn').forEach(btn => btn.classList.remove('active', 'border-blue-500/30', 'bg-blue-500/5'));
    document.getElementById(`btn-buoy-${key}`).classList.add('active', 'border-blue-500/30', 'bg-blue-500/5');
    
    updateDashboardUI();
    
    if (document.getElementById('auto-center').checked) {
        map.panTo(markers[key].getLatLng());
    }
}

function exportToCSV() {
    const points = window.dataGenerator.data[activeBuoy];
    let csv = "ID,Timestamp,Latitude,Longitude,pH,Temp,DO,Turbidity,Conductivity,Ammonia,Hardness,TDS,Chlorine\n";
    
    points.forEach(p => {
        csv += `${p.id},${p.timestamp},${p.lat},${p.lng},${p.params.ph},${p.params.temp},${p.params.do},${p.params.turb},${p.params.cond},${p.params.amm},${p.params.hard},${p.params.tds},${p.params.chlor}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `buoy_data_${activeBuoy}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Expose update function for i18n
window.updateDashboardUI = updateDashboardUI;
