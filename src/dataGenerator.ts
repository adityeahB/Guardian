/**
 * dataGenerator.ts - Realistic Buoy Simulation & Data Generation
 */

export const START_COUNTER = 1228;
export const POINTS_PER_BUOY = 720; // 24 hours at 2 min intervals

export interface BuoyConfig {
    id: string;
    name: string;
    waypoints: { lat: number; lng: number }[];
    color: string;
}

export const BUOY_CONFIGS: Record<string, BuoyConfig> = {
    tejo: {
        id: "B-01-TJ",
        name: "Rio Tejo (Tagus)",
        waypoints: [
            { lat: 39.66, lng: -7.50 },
            { lat: 39.46, lng: -8.20 },
            { lat: 39.23, lng: -8.68 },
            { lat: 38.95, lng: -8.99 },
            { lat: 38.70, lng: -9.13 }
        ],
        color: "#3b82f6"
    },
    douro: {
        id: "B-02-DR",
        name: "Rio Douro",
        waypoints: [
            { lat: 41.38, lng: -7.15 },
            { lat: 41.19, lng: -7.54 },
            { lat: 41.16, lng: -7.78 },
            { lat: 41.08, lng: -8.29 },
            { lat: 41.14, lng: -8.66 }
        ],
        color: "#10b981"
    }
};

export interface WaterParams {
    ph: number;
    temp: number;
    do: number;
    turb: number;
    cond: number;
    amm: number;
    hard: number;
    tds: number;
    chlor: number;
}

export interface DataPoint {
    id: number;
    timestamp: string;
    lat: number;
    lng: number;
    params: WaterParams;
}

export const PARAM_THRESHOLDS = {
    ph: { min: 6.5, max: 8.5, optimal: [7.0, 8.0], standard: "WHO/UN" },
    temp: { min: 5, max: 30, optimal: [12, 22], standard: "EU Env" },
    do: { min: 4, max: 14, optimal: [7, 12], standard: "OECD" },
    turb: { min: 0, max: 50, optimal: [0, 5], standard: "WHO" },
    cond: { min: 50, max: 1500, optimal: [100, 400], standard: "UN Water" },
    amm: { min: 0, max: 0.5, optimal: [0, 0.1], standard: "OECD" },
    hard: { min: 0, max: 300, optimal: [60, 180], standard: "USGS" },
    tds: { min: 0, max: 500, optimal: [50, 300], standard: "WHO" },
    chlor: { min: 0, max: 0.5, optimal: [0, 0.05], standard: "UN" }
};

export class DataGenerator {
    data: Record<string, DataPoint[]> = {
        tejo: [],
        douro: []
    };

    constructor() {
        this.generateInitialData();
    }

    generateInitialData() {
        Object.keys(BUOY_CONFIGS).forEach(key => {
            for (let i = 0; i < POINTS_PER_BUOY; i++) {
                this.data[key].push(this.generatePoint(key, i));
            }
        });
    }

    generatePoint(buoyKey: string, index: number): DataPoint {
        const config = BUOY_CONFIGS[buoyKey];
        const totalWaypoints = config.waypoints.length;
        const progress = index / (POINTS_PER_BUOY - 1);
        
        // Interpolate through waypoints
        const segmentProgress = progress * (totalWaypoints - 1);
        const segmentIndex = Math.floor(segmentProgress);
        const nextIndex = Math.min(segmentIndex + 1, totalWaypoints - 1);
        const t = segmentProgress - segmentIndex;
        
        const startWp = config.waypoints[segmentIndex];
        const endWp = config.waypoints[nextIndex];
        
        const lat = startWp.lat + (endWp.lat - startWp.lat) * t + (Math.random() - 0.5) * 0.005;
        const lng = startWp.lng + (endWp.lng - startWp.lng) * t + (Math.random() - 0.5) * 0.005;
        
        const time = index * 0.5;
        
        return {
            id: START_COUNTER + (buoyKey === 'tejo' ? 0 : POINTS_PER_BUOY) + index,
            timestamp: new Date(Date.now() - (POINTS_PER_BUOY - index) * 120000).toISOString(),
            lat,
            lng,
            params: {
                ph: this.clamp(7.4 + Math.sin(time * 0.1) * 0.4 + Math.random() * 0.1, 6.5, 8.5),
                temp: this.clamp(18 + Math.sin(time * 0.05) * 6 + Math.random() * 0.5, 5, 30),
                do: this.clamp(9 + Math.cos(time * 0.1) * 2 + Math.random() * 0.3, 4, 14),
                turb: this.clamp(3 + Math.abs(Math.sin(time * 0.2)) * 10 + Math.random() * 2, 0, 50),
                cond: this.clamp(250 + Math.sin(time * 0.08) * 150 + Math.random() * 15, 50, 1500),
                amm: this.clamp(0.05 + Math.random() * 0.1, 0, 0.5),
                hard: this.clamp(120 + Math.sin(time * 0.03) * 40 + Math.random() * 5, 0, 300),
                tds: this.clamp(180 + Math.sin(time * 0.04) * 80 + Math.random() * 20, 0, 500),
                chlor: this.clamp(0.02 + Math.random() * 0.05, 0, 0.5)
            }
        };
    }

    clamp(val: number, min: number, max: number) {
        return Math.max(min, Math.min(max, val));
    }

    getLatestPoints(buoyKey: string, count = 50) {
        return this.data[buoyKey].slice(-count);
    }

    generateNewReading(buoyKey: string) {
        const nextIndex = this.data[buoyKey].length;
        const newPoint = this.generatePoint(buoyKey, nextIndex);
        
        const totalPoints = this.data.tejo.length + this.data.douro.length;
        newPoint.id = START_COUNTER + totalPoints;
        newPoint.timestamp = new Date().toISOString();
        
        this.data[buoyKey].push(newPoint);
        return newPoint;
    }

    getStatus(params: WaterParams): 'optimal' | 'warning' | 'critical' {
        let score = 0;
        let total = 0;
        
        for (const [k, v] of Object.entries(params)) {
            const key = k as keyof WaterParams;
            const threshold = PARAM_THRESHOLDS[key];
            if (v >= threshold.optimal[0] && v <= threshold.optimal[1]) {
                score += 1;
            } else if (v < threshold.min || v > threshold.max) {
                score -= 1;
            }
            total += 1;
        }
        
        if (score > total * 0.6) return 'optimal';
        if (score < 0) return 'critical';
        return 'warning';
    }
}
