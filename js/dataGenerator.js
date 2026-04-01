/**
 * dataGenerator.js - Realistic Buoy Simulation & Data Generation
 */

const START_COUNTER = 1228;
const POINTS_PER_BUOY = 400;

const BUOY_CONFIGS = {
    tejo: {
        id: "B-01-TJ",
        name: "Rio Tejo (Tagus)",
        start: { lat: 40.3, lng: -6.8 }, // Near Spanish border
        end: { lat: 38.7, lng: -9.1 },   // Lisbon
        color: "#3b82f6"
    },
    douro: {
        id: "B-02-DR",
        name: "Rio Douro",
        start: { lat: 41.8, lng: -6.5 }, // Near Miranda do Douro
        end: { lat: 41.1, lng: -8.6 },   // Porto
        color: "#10b981"
    }
};

const PARAM_THRESHOLDS = {
    ph: { min: 6.5, max: 8.5, optimal: [7.0, 8.0] },
    temp: { min: 8, max: 25, optimal: [12, 20] },
    do: { min: 4, max: 12, optimal: [7, 11] },
    turb: { min: 0, max: 50, optimal: [0, 10] },
    cond: { min: 50, max: 500, optimal: [100, 300] },
    amm: { min: 0, max: 2, optimal: [0, 0.5] },
    hard: { min: 50, max: 300, optimal: [100, 200] },
    tds: { min: 50, max: 400, optimal: [100, 250] },
    chlor: { min: 0, max: 0.5, optimal: [0, 0.1] }
};

class DataGenerator {
    constructor() {
        this.data = {
            tejo: [],
            douro: []
        };
        this.generateInitialData();
    }

    generateInitialData() {
        Object.keys(BUOY_CONFIGS).forEach(key => {
            const config = BUOY_CONFIGS[key];
            for (let i = 0; i < POINTS_PER_BUOY; i++) {
                this.data[key].push(this.generatePoint(key, i));
            }
        });
    }

    generatePoint(buoyKey, index) {
        const config = BUOY_CONFIGS[buoyKey];
        const progress = index / (POINTS_PER_BUOY - 1);
        
        // Calculate position with slight river-like jitter
        const lat = config.start.lat + (config.end.lat - config.start.lat) * progress + (Math.random() - 0.5) * 0.02;
        const lng = config.start.lng + (config.end.lng - config.start.lng) * progress + (Math.random() - 0.5) * 0.02;
        
        // Generate realistic parameters using sine waves for smooth variation
        const time = index * 0.5;
        
        return {
            id: START_COUNTER + (buoyKey === 'tejo' ? 0 : POINTS_PER_BUOY) + index,
            timestamp: new Date(Date.now() - (POINTS_PER_BUOY - index) * 120000).toISOString(),
            lat,
            lng,
            params: {
                ph: this.clamp(7.2 + Math.sin(time * 0.1) * 0.5 + Math.random() * 0.2, 6.5, 8.5),
                temp: this.clamp(15 + Math.sin(time * 0.05) * 5 + Math.random() * 1, 8, 25),
                do: this.clamp(8 + Math.cos(time * 0.1) * 2 + Math.random() * 0.5, 4, 12),
                turb: this.clamp(5 + Math.abs(Math.sin(time * 0.2)) * 15 + Math.random() * 5, 1, 50),
                cond: this.clamp(200 + Math.sin(time * 0.08) * 100 + Math.random() * 20, 50, 500),
                amm: this.clamp(0.2 + Math.random() * 0.3, 0, 2),
                hard: this.clamp(150 + Math.sin(time * 0.03) * 50 + Math.random() * 10, 50, 300),
                tds: this.clamp(200 + Math.sin(time * 0.04) * 100 + Math.random() * 30, 50, 400),
                chlor: this.clamp(0.05 + Math.random() * 0.1, 0, 0.5)
            }
        };
    }

    clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    getLatestPoints(buoyKey, count = 50) {
        return this.data[buoyKey].slice(-count);
    }

    generateNewReading(buoyKey) {
        const lastPoint = this.data[buoyKey][this.data[buoyKey].length - 1];
        const nextIndex = this.data[buoyKey].length;
        
        // If we reached the end of the river, loop back or stay at mouth
        // For simulation, we'll just keep generating points near the end
        const newPoint = this.generatePoint(buoyKey, nextIndex);
        
        // Update ID to be sequential globally
        const totalPoints = this.data.tejo.length + this.data.douro.length;
        newPoint.id = START_COUNTER + totalPoints;
        newPoint.timestamp = new Date().toISOString();
        
        this.data[buoyKey].push(newPoint);
        return newPoint;
    }

    getStatus(params) {
        let score = 0;
        let total = 0;
        
        for (const [key, val] of Object.entries(params)) {
            const threshold = PARAM_THRESHOLDS[key];
            if (val >= threshold.optimal[0] && val <= threshold.optimal[1]) {
                score += 1;
            } else if (val < threshold.min || val > threshold.max) {
                score -= 1;
            }
            total += 1;
        }
        
        if (score > total * 0.6) return 'optimal';
        if (score < 0) return 'critical';
        return 'warning';
    }
}

window.dataGenerator = new DataGenerator();
