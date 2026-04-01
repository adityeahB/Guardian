/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { 
  Waves, 
  Map as MapIcon, 
  Pause, 
  Play, 
  RefreshCw, 
  ChevronRight, 
  Download, 
  ArrowUp, 
  ArrowDown, 
  Minus,
  Info,
  Sun,
  Moon,
  Share2,
  ExternalLink,
  X
} from 'lucide-react';
import { DataGenerator, BUOY_CONFIGS, DataPoint, WaterParams, PARAM_THRESHOLDS } from './dataGenerator';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ChartJS Registration
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Utility for Tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// i18n Translations
const translations = {
  en: {
    app_title: "ROWBOT GUARDIAN",
    app_subtitle: "A river runs through it.",
    total_readings: "Total Readings",
    live_map: "Live Buoy Tracking",
    auto_center: "Auto-Center",
    reset: "Reset",
    select_buoy: "Select Monitoring Station",
    current_status: "Current Station Status",
    last_update: "Last Update",
    next_reading: "Next Reading",
    export_csv: "Export Station Data (CSV)",
    historical_trends: "Historical Trends",
    chart_description: "Time-series analysis of water quality parameters",
    recent_readings: "Recent Data Logs",
    showing_last_10: "Showing last 10 points",
    timestamp: "Timestamp",
    coordinates: "Coordinates",
    status: "Status",
    privacy_policy: "Privacy Policy",
    gdpr_notice: "This application does not use cookies or tracking scripts. All data is processed client-side.",
    temp: "Temperature",
    ph: "pH Level",
    do: "DO₂",
    turb: "Turbidity",
    cond: "Conductivity",
    amm: "Ammonia",
    hard: "Hardness",
    tds: "Total Dissolved Solids",
    chlor: "Residual Chlorine",
    unit_temp: "°C",
    unit_ph: "",
    unit_do: "mg/L",
    unit_turb: "NTU",
    unit_cond: "μS/cm",
    unit_amm: "mg/L",
    unit_hard: "mg/L CaCO3",
    unit_tds: "mg/L",
    unit_chlor: "mg/L",
    optimal: "Optimal",
    warning: "Warning",
    critical: "Critical",
    standard_label: "Standard",
    dark_mode: "Dark Mode",
    light_mode: "Light Mode",
    info_title: "About this Parameter",
    why_measure: "Why measure?",
    safe_zone: "Safe Zone",
    trend_24h: "24h Trend",
    within_limits: "within limits",
    outside_limits: "outside limits",
    log_details: "Log Details",
    share_log: "Share Log Entry",
    copied: "Link copied to clipboard!",
    location: "Location",
    parameters: "Parameters",
  },
  pt: {
    app_title: "ROWBOT GUARDIAN",
    app_subtitle: "A river runs through it.",
    total_readings: "Leituras Totais",
    live_map: "Rastreio de Boias em Tempo Real",
    auto_center: "Auto-Centrar",
    reset: "Reiniciar",
    select_buoy: "Selecionar Estação de Monitorização",
    current_status: "Estado Atual da Estação",
    last_update: "Última Atualização",
    next_reading: "Próxima Leitura",
    export_csv: "Exportar Dados (CSV)",
    historical_trends: "Tendências Históricas",
    chart_description: "Análise temporal dos parâmetros de qualidade da água",
    recent_readings: "Registos de Dados Recentes",
    showing_last_10: "A mostrar os últimos 10 pontos",
    timestamp: "Data/Hora",
    coordinates: "Coordenadas",
    status: "Estado",
    privacy_policy: "Política de Privacidade",
    gdpr_notice: "Esta aplicação não utiliza cookies ou scripts de rastreio. Todos os dados são processados localmente.",
    temp: "Temperatura",
    ph: "Nível de pH",
    do: "DO₂",
    turb: "Turvação",
    cond: "Condutividade",
    amm: "Amónia",
    hard: "Dureza",
    tds: "Sólidos Totais Dissolvidos",
    chlor: "Cloro Residual",
    unit_temp: "°C",
    unit_ph: "",
    unit_do: "mg/L",
    unit_turb: "NTU",
    unit_cond: "μS/cm",
    unit_amm: "mg/L",
    unit_hard: "mg/L CaCO3",
    unit_tds: "mg/L",
    unit_chlor: "mg/L",
    optimal: "Ótimo",
    warning: "Aviso",
    critical: "Crítico",
    standard_label: "Padrão",
    dark_mode: "Modo Escuro",
    light_mode: "Modo Claro",
    info_title: "Sobre este Parâmetro",
    why_measure: "Porquê medir?",
    safe_zone: "Zona Segura",
    trend_24h: "Tendência 24h",
    within_limits: "dentro dos limites",
    outside_limits: "fora dos limites",
    log_details: "Detalhes do Registo",
    share_log: "Partilhar Registo",
    copied: "Link copiado!",
    location: "Localização",
    parameters: "Parâmetros",
  }
};

const PARAMETER_INFO: Record<string, { desc: string, why: string }> = {
  ph: {
    desc: "A measure of how acidic or basic the water is on a scale of 0 to 14.",
    why: "Extreme pH levels can be toxic to aquatic life and indicate chemical pollution or runoff."
  },
  temp: {
    desc: "The thermal energy level of the water body.",
    why: "Temperature affects the metabolic rates of aquatic organisms and the amount of dissolved oxygen water can hold."
  },
  do: {
    desc: "The amount of gaseous oxygen (O2) dissolved in the water.",
    why: "Essential for the survival of fish and other aquatic organisms. Low levels can lead to 'dead zones'."
  },
  turb: {
    desc: "A measure of water clarity, or how much material suspended in water decreases the passage of light.",
    why: "High turbidity can block sunlight for plants, clog fish gills, and indicate erosion or high algae growth."
  },
  cond: {
    desc: "The ability of water to pass an electrical current, which is affected by inorganic dissolved solids.",
    why: "Significant changes can indicate pollution from sewage, agricultural runoff, or industrial discharge."
  },
  amm: {
    desc: "A form of nitrogen that can be toxic to aquatic life even at low concentrations.",
    why: "High levels often indicate contamination from fertilizers, animal waste, or sewage treatment plants."
  },
  hard: {
    desc: "The concentration of calcium and magnesium ions in the water.",
    why: "Affects the toxicity of other metals and is important for the health of certain aquatic species."
  },
  tds: {
    desc: "The total amount of mobile charged ions, including minerals, salts, or metals dissolved in a given volume of water.",
    why: "High TDS can affect water taste and clarity, and may indicate high mineral content or pollution."
  },
  chlor: {
    desc: "The amount of chlorine remaining in water after treatment.",
    why: "While used for disinfection, residual chlorine can be toxic to aquatic life and indicates proximity to treatment discharge."
  }
};

// Map Auto-Center Component
function MapController({ center, autoCenter }: { center: [number, number], autoCenter: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (autoCenter) {
      map.panTo(center);
    }
  }, [center, autoCenter, map]);
  return null;
}

// Gauge Component
function Gauge({ value, min, max, optimal, color }: { value: number, min: number, max: number, optimal: [number, number], color: string }) {
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const offset = circumference - (progress / 100) * circumference;
  
  // Optimal range indicators
  const optStart = Math.max(0, Math.min(100, ((optimal[0] - min) / (max - min)) * 100));
  const optEnd = Math.max(0, Math.min(100, ((optimal[1] - min) / (max - min)) * 100));

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90">
        {/* Background track */}
        <circle
          cx="48"
          cy="48"
          r={radius}
          className="fill-none stroke-slate-200 dark:stroke-slate-800"
          strokeWidth="6"
        />
        {/* Optimal Range Track */}
        <circle
          cx="48"
          cy="48"
          r={radius}
          className="fill-none stroke-emerald-500/20"
          strokeWidth="6"
          strokeDasharray={`${((optEnd - optStart) / 100) * circumference} ${circumference}`}
          strokeDashoffset={-(optStart / 100) * circumference}
        />
        {/* Value Track */}
        <circle
          cx="48"
          cy="48"
          r={radius}
          className="fill-none transition-all duration-500"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs font-bold text-slate-900 dark:text-white">{value.toFixed(1)}</span>
      </div>
    </div>
  );
}

function ParameterInfoModal({ param, onClose, t }: { param: string, onClose: () => void, t: (k: string) => string }) {
  const info = PARAMETER_INFO[param];
  if (!info) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t(param)}</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
            <RefreshCw className="w-5 h-5 text-slate-400 rotate-45" />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">{t('info_title')}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{info.desc}</p>
          </div>
          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/20">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-1">{t('why_measure')}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{info.why}</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-full mt-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function LogDetailModal({ point, onClose, t, buoyName, showToast }: { point: DataPoint, onClose: () => void, t: (k: string) => string, buoyName: string, showToast: (msg: string) => void }) {
  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-2xl w-full shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{t('log_details')}</h3>
            <p className="text-xs text-slate-500 font-mono uppercase tracking-widest">ID: {point.id} • {buoyName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto pr-2">
          <div className="space-y-6">
            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                <MapIcon className="w-3 h-3" /> {t('location')}
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">{t('coordinates')}</span>
                  <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">{point.lat.toFixed(6)}, {point.lng.toFixed(6)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">{t('timestamp')}</span>
                  <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">{new Date(point.timestamp).toLocaleString()}</span>
                </div>
              </div>
              <div className="mt-4 h-48 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <MapContainer center={[point.lat, point.lng]} zoom={13} zoomControl={false} className="h-full w-full">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[point.lat, point.lng]} icon={L.divIcon({
                    className: 'buoy-marker',
                    html: `<div class="marker-pulse" style="background: #3b82f6"></div><div class="marker-pin" style="background: #3b82f6"></div>`
                  })} />
                </MapContainer>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Waves className="w-3 h-3" /> {t('parameters')}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {(Object.keys(point.params) as Array<keyof WaterParams>).map(key => {
                const val = point.params[key];
                const threshold = PARAM_THRESHOLDS[key] as any;
                const isOptimal = val >= threshold.optimal[0] && val <= threshold.optimal[1];
                const isCritical = val < threshold.min || val > threshold.max;
                
                return (
                  <div key={key} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t(key)}</span>
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "text-xs font-mono font-bold",
                        isOptimal ? "text-emerald-500" : isCritical ? "text-red-500" : "text-amber-500"
                      )}>
                        {val.toFixed(key === 'chlor' || key === 'amm' ? 2 : 1)} {t('unit_' + key)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

          <button 
            onClick={() => {
              const details = `ROWBOT GUARDIAN LOG REPORT\nID: ${point.id}\nStation: ${buoyName}\nTime: ${new Date(point.timestamp).toLocaleString()}\nGPS: ${point.lat}, ${point.lng}\n\nParameters:\n` + 
                (Object.keys(point.params) as Array<keyof WaterParams>).map(k => `${t(k)}: ${point.params[k].toFixed(2)} ${t('unit_'+k)}`).join('\n');
              navigator.clipboard.writeText(details);
              showToast(t('copied'));
            }}
            className="w-full mt-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
          >
            <Share2 className="w-4 h-4" />
            {t('share_log')}
          </button>
      </div>
    </div>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[5000] animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-slate-800 dark:border-slate-200">
        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
        <span className="text-xs font-bold uppercase tracking-widest">{message}</span>
      </div>
    </div>
  );
}

function ConfirmationModal({ onConfirm, onCancel, t }: { onConfirm: () => void, onCancel: () => void, t: (k: string) => string }) {
  return (
    <div className="fixed inset-0 z-[4000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
            <RefreshCw className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reset Simulation?</h3>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          This will clear all current session data and restart the monitoring buoys from their starting positions. This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button 
            onClick={onCancel}
            className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition-all shadow-lg shadow-red-500/20"
          >
            Reset Now
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<'en' | 'pt'>('en');
  const [darkMode, setDarkMode] = useState(true);
  const [activeBuoy, setActiveBuoy] = useState<string>('tejo');
  const [isPaused, setIsPaused] = useState(false);
  const [nextReadingSeconds, setNextReadingSeconds] = useState(120);
  const [autoCenter, setAutoCenter] = useState(true);
  const [activeChartParam, setActiveChartParam] = useState<keyof WaterParams>('temp');
  const [infoParam, setInfoParam] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<DataPoint | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const generatorRef = useRef(new DataGenerator());
  const [data, setData] = useState(generatorRef.current.data);

  const t = (key: string) => (translations[lang] as any)[key] || key;

  // Simulation Loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPaused) return;

      setNextReadingSeconds(prev => {
        if (prev <= 1) {
          generatorRef.current.generateNewReading('tejo');
          generatorRef.current.generateNewReading('douro');
          setData({ ...generatorRef.current.data });
          return 120;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const currentPoints = data[activeBuoy];
  const latestPoint = currentPoints[currentPoints.length - 1];
  const previousPoint = currentPoints[currentPoints.length - 2];
  const status = generatorRef.current.getStatus(latestPoint.params);

  const totalReadings = 1228 + (data.tejo.length - 720) + (data.douro.length - 720);

  const exportCSV = () => {
    const points = data[activeBuoy];
    let csv = "ID,Timestamp,Latitude,Longitude,pH,Temp,DO,Turbidity,Conductivity,Ammonia,Hardness,TDS,Chlorine\n";
    points.forEach(p => {
      csv += `${p.id},${p.timestamp},${p.lat},${p.lng},${p.params.ph},${p.params.temp},${p.params.do},${p.params.turb},${p.params.cond},${p.params.amm},${p.params.hard},${p.params.tds},${p.params.chlor}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buoy_data_${activeBuoy}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const resetSimulation = () => {
    generatorRef.current = new DataGenerator();
    setData({ ...generatorRef.current.data });
    setNextReadingSeconds(120);
    setShowResetConfirm(false);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Chart Data
  const chartData = useMemo(() => {
    const points = currentPoints.slice(-50);
    return {
      labels: points.map(p => new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
      datasets: [{
        label: t(activeChartParam),
        data: points.map(p => p.params[activeChartParam]),
        borderColor: BUOY_CONFIGS[activeBuoy].color,
        backgroundColor: BUOY_CONFIGS[activeBuoy].color + '1a',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 5
      }]
    };
  }, [currentPoints, activeBuoy, activeChartParam, lang]);

  return (
    <div className={cn("font-sans h-screen flex flex-col transition-colors duration-300 overflow-hidden", darkMode ? "dark bg-[#0a0a0b] text-slate-200" : "bg-slate-50 text-slate-900")}>
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f0f11] z-[1000] px-6 py-3 flex-shrink-0">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-900/20">
              <Waves className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">{t('app_title')}</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">{t('app_subtitle')}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold">{t('total_readings')}</span>
              <span className="text-blue-600 dark:text-blue-400 font-mono font-bold">{totalReadings.toLocaleString()}</span>
            </div>
            
            <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 hidden md:block"></div>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/50 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button 
                onClick={() => setLang('en')}
                className={cn("px-3 py-1 rounded text-xs font-bold transition-all", lang === 'en' ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white")}
              >EN</button>
              <button 
                onClick={() => setLang('pt')}
                className={cn("px-3 py-1 rounded text-xs font-bold transition-all", lang === 'pt' ? "bg-blue-600 text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white")}
              >PT</button>
            </div>

          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
            title={darkMode ? t('light_mode') : t('dark_mode')}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-blue-600" />}
          </button>

          <button 
            onClick={() => setShowResetConfirm(true)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
            title={t('reset')}
          >
            <RefreshCw className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </button>

          <button 
            onClick={() => setIsPaused(!isPaused)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            {isPaused ? <Play className="w-4 h-4 text-slate-600 dark:text-slate-300" /> : <Pause className="w-4 h-4 text-slate-600 dark:text-slate-300" />}
          </button>
          </div>
        </div>
      </header>

      <main className="flex-grow p-4 md:p-6 w-full flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* Left Sidebar: Controls & Parameters */}
        <div className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          {/* Buoy Selector & Status */}
          <div className="bg-white dark:bg-[#0f0f11] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xl flex-shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">{t('select_buoy')}</h3>
              <div className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                status === 'optimal' ? "bg-emerald-500" : status === 'warning' ? "bg-amber-500" : "bg-red-500"
              )}></div>
            </div>
            
            <div className="space-y-3">
              {Object.keys(BUOY_CONFIGS).map(key => (
                <button 
                  key={key}
                  onClick={() => setActiveBuoy(key)}
                  className={cn(
                    "w-full p-4 rounded-xl border transition-all flex items-center justify-between group",
                    activeBuoy === key 
                      ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-900/20" 
                      : "bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-500/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      activeBuoy === key ? "bg-white/20" : "bg-white dark:bg-slate-800 shadow-sm"
                    )}>
                      <Waves className={cn("w-4 h-4", activeBuoy === key ? "text-white" : "text-blue-500")} />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold uppercase tracking-tight">{BUOY_CONFIGS[key].name}</p>
                      <p className={cn("text-[9px] font-mono", activeBuoy === key ? "text-blue-100" : "text-slate-400")}>{BUOY_CONFIGS[key].id}</p>
                    </div>
                  </div>
                  <ChevronRight className={cn("w-4 h-4 transition-transform", activeBuoy === key ? "translate-x-1" : "opacity-0 group-hover:opacity-100")} />
                </button>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/50 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('current_status')}</span>
                <div className={cn(
                  "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-tighter border",
                  status === 'optimal' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                  status === 'warning' ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400" :
                  "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                )}>
                  {t(status)}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800/50">
                  <p className="text-[9px] text-slate-500 uppercase font-bold mb-1">{t('last_update')}</p>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-300">{new Date(latestPoint.timestamp).toLocaleTimeString()}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800/50">
                  <p className="text-[9px] text-slate-500 uppercase font-bold mb-1">{t('next_reading')}</p>
                  <p className="text-xs font-mono text-blue-600 dark:text-blue-400">{nextReadingSeconds}s</p>
                </div>
              </div>

              <button 
                onClick={exportCSV}
                className="w-full py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{t('export_csv')}</span>
              </button>
            </div>
          </div>

          {/* Parameter Grid (Scrollable in Sidebar) */}
          <div className="space-y-4">
            {(Object.keys(PARAM_THRESHOLDS) as Array<keyof WaterParams>).map(key => {
              const val = latestPoint.params[key];
              const prevVal = previousPoint ? previousPoint.params[key] : val;
              const diff = val - prevVal;
              const isStable = Math.abs(diff) < 0.01;
              const threshold = PARAM_THRESHOLDS[key] as any;
              const isOptimal = val >= threshold.optimal[0] && val <= threshold.optimal[1];
              const isCritical = val < threshold.min || val > threshold.max;
              
              const statusColor = isOptimal ? "#10b981" : isCritical ? "#ef4444" : "#f59e0b";
              
              // 24H Trend Analysis
              const last24H = currentPoints.slice(-720);
              const safePoints = last24H.filter(p => p.params[key] >= threshold.optimal[0] && p.params[key] <= threshold.optimal[1]).length;
              const safePercent = Math.round((safePoints / last24H.length) * 100);
              
              return (
                <div 
                  key={key} 
                  className={cn(
                    "bg-white dark:bg-[#0f0f11] rounded-2xl border p-5 shadow-lg flex flex-col transition-all group relative overflow-hidden",
                    isCritical ? "animate-alert border-red-500/50" : isOptimal ? "border-slate-200 dark:border-slate-800 hover:border-blue-500/40" : "animate-warning-alert border-amber-500/50"
                  )}
                >
                  <div className="flex justify-between items-start mb-2 relative z-10">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{t(key)}</h4>
                        <button 
                          onClick={() => setInfoParam(key)}
                          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                        >
                          <Info className="w-3 h-3 text-slate-400" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={cn("w-1.5 h-1.5 rounded-full", isOptimal ? "bg-emerald-500" : isCritical ? "bg-red-500" : "bg-amber-500")}></div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                          {t('standard_label')}: {threshold.standard}
                        </span>
                      </div>
                    </div>
                    <div className={cn(
                      "flex items-center gap-1 text-[10px] font-bold uppercase",
                      isStable ? "text-slate-400" : diff > 0 ? "text-emerald-500" : "text-red-500"
                    )}>
                      {isStable ? <Minus className="w-3 h-3" /> : diff > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                      <span>{isStable ? "Stable" : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}`}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-2 relative z-10">
                    <div className="flex-grow">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                          {val.toFixed(key === 'chlor' || key === 'amm' ? 2 : 1)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">{t('unit_' + key)}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 font-medium">
                        Range: {threshold.min}-{threshold.max} {t('unit_' + key)}
                      </div>
                    </div>
                    <Gauge 
                      value={val} 
                      min={threshold.min} 
                      max={threshold.max} 
                      optimal={threshold.optimal} 
                      color={statusColor} 
                    />
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/50 relative z-10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{t('trend_24h')}</span>
                      <span className={cn(
                        "text-[9px] font-bold px-1.5 py-0.5 rounded",
                        safePercent > 90 ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      )}>
                        {safePercent}% {t('within_limits')}
                      </span>
                    </div>
                    <div className="h-14 w-full relative group-hover:opacity-100 opacity-70 transition-opacity mt-2">
                      <svg viewBox="0 0 100 20" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                        <rect 
                          x="0" 
                          y={20 - ((threshold.optimal[1] - threshold.min) / (threshold.max - threshold.min)) * 20} 
                          width="100" 
                          height={((threshold.optimal[1] - threshold.optimal[0]) / (threshold.max - threshold.min)) * 20} 
                          className="fill-emerald-500/10 dark:fill-emerald-500/20"
                        />
                        <line 
                          x1="0" y1={20 - ((threshold.optimal[1] - threshold.min) / (threshold.max - threshold.min)) * 20} 
                          x2="100" y2={20 - ((threshold.optimal[1] - threshold.min) / (threshold.max - threshold.min)) * 20} 
                          className="stroke-emerald-500/30" strokeWidth="0.2" strokeDasharray="1,1" 
                        />
                        <line 
                          x1="0" y1={20 - ((threshold.optimal[0] - threshold.min) / (threshold.max - threshold.min)) * 20} 
                          x2="100" y2={20 - ((threshold.optimal[0] - threshold.min) / (threshold.max - threshold.min)) * 20} 
                          className="stroke-emerald-500/30" strokeWidth="0.2" strokeDasharray="1,1" 
                        />
                        <text 
                          x="2" 
                          y={20 - ((threshold.optimal[1] - threshold.min) / (threshold.max - threshold.min)) * 20 + 3.5} 
                          className="fill-emerald-600 dark:fill-emerald-400 font-bold" 
                          style={{ fontSize: '2.5px', textTransform: 'uppercase', letterSpacing: '0.1px' }}
                        >
                          {t('safe_zone')}
                        </text>
                        <path 
                          d={`M 0 10 ${last24H.map((p, i) => {
                            const v = p.params[key];
                            const norm = ((v - threshold.min) / (threshold.max - threshold.min)) * 20;
                            return `L ${(i/(last24H.length-1))*100} ${20 - norm}`;
                          }).join(' ')}`} 
                          fill="none" 
                          stroke={statusColor} 
                          strokeWidth="1.2" 
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute left-0 top-0 h-full flex flex-col justify-between pointer-events-none">
                        <span className="text-[6px] font-bold text-slate-400 bg-white/80 dark:bg-[#0f0f11]/80 px-0.5 rounded">{threshold.max}</span>
                        <span className="text-[6px] font-bold text-slate-400 bg-white/80 dark:bg-[#0f0f11]/80 px-0.5 rounded">{threshold.min}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Content Area: Map, Charts, Table */}
        <div className="flex-grow flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          {/* Map & Stats Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-shrink-0">
            {/* Map Container */}
            <div className="lg:col-span-2 bg-white dark:bg-[#0f0f11] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl flex flex-col h-[400px]">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2">
                  <MapIcon className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{t('live_map')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setAutoCenter(!autoCenter)}
                    className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all border",
                      autoCenter ? "bg-blue-600 border-blue-600 text-white" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                    )}
                  >
                    {t('auto_center')}
                  </button>
                  <button 
                    onClick={() => setShowResetConfirm(true)}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex-grow relative">
                <MapContainer center={[latestPoint.lat, latestPoint.lng]} zoom={10} className="h-full w-full z-0">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <MapController center={[latestPoint.lat, latestPoint.lng]} autoCenter={autoCenter} />
                  
                  {Object.keys(data).map(buoyKey => {
                    const points = data[buoyKey];
                    const latest = points[points.length - 1];
                    const config = BUOY_CONFIGS[buoyKey];
                    const path = points.map(p => [p.lat, p.lng] as [number, number]);
                    
                    return (
                      <React.Fragment key={buoyKey}>
                        <Polyline positions={path} color={config.color} weight={3} opacity={0.4} dashArray="5, 10" />
                        <Marker 
                          position={[latest.lat, latest.lng]} 
                          icon={L.divIcon({
                            className: 'buoy-marker',
                            html: `<div class="marker-pulse" style="background: ${config.color}"></div><div class="marker-pin" style="background: ${config.color}"></div>`
                          })}
                        >
                          <Popup className="custom-popup">
                            <div className="p-2">
                              <h3 className="font-bold text-sm mb-1">{config.name}</h3>
                              <p className="text-[10px] text-slate-500 mb-2">{latest.lat.toFixed(4)}, {latest.lng.toFixed(4)}</p>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="text-[10px]"><span className="font-bold">pH:</span> {latest.params.ph.toFixed(1)}</div>
                                <div className="text-[10px]"><span className="font-bold">Temp:</span> {latest.params.temp.toFixed(1)}°C</div>
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      </React.Fragment>
                    );
                  })}
                </MapContainer>
              </div>
            </div>

            {/* Quick Stats / Info */}
            <div className="bg-white dark:bg-[#0f0f11] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">{t('current_status')}</h3>
                <div className="flex items-center gap-4 mb-6">
                  <div className={cn(
                    "w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg",
                    status === 'optimal' ? "bg-emerald-500 shadow-emerald-500/20" :
                    status === 'warning' ? "bg-amber-500 shadow-amber-500/20" :
                    "bg-red-500 shadow-red-500/20"
                  )}>
                    <Waves className="text-white w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white uppercase tracking-tighter">{t(status)}</p>
                    <p className="text-xs text-slate-500 font-medium">{BUOY_CONFIGS[activeBuoy].name}</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50">
                    <span className="text-xs text-slate-500">{t('coordinates')}</span>
                    <span className="text-xs font-mono font-bold">{latestPoint.lat.toFixed(4)}, {latestPoint.lng.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50">
                    <span className="text-xs text-slate-500">{t('last_update')}</span>
                    <span className="text-xs font-mono font-bold">{new Date(latestPoint.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-900/20">
                  <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1">System Health</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-grow h-1.5 bg-blue-200 dark:bg-blue-900/40 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: '94%' }}></div>
                    </div>
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">94%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="bg-white dark:bg-[#0f0f11] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex-shrink-0">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('historical_trends')}</h3>
                <p className="text-xs text-slate-500">{t('chart_description')}</p>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/50 p-1 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
                {['temp', 'ph', 'do', 'turb'].map(p => (
                  <button 
                    key={p}
                    onClick={() => setActiveChartParam(p as keyof WaterParams)}
                    className={cn(
                      "px-3 py-1 rounded text-[10px] font-bold transition-all whitespace-nowrap",
                      activeChartParam === p ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                    )}
                  >
                    {t(p).toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-64 w-full">
              <Line data={chartData} options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    backgroundColor: darkMode ? '#0f0f11' : '#ffffff',
                    titleColor: darkMode ? '#ffffff' : '#0f172a',
                    bodyColor: darkMode ? '#94a3b8' : '#64748b',
                    borderColor: darkMode ? '#1e1e24' : '#e2e8f0',
                    borderWidth: 1
                  }
                },
                scales: {
                  x: {
                    grid: { display: false },
                    ticks: { color: '#64748b', font: { size: 10, family: 'monospace' } }
                  },
                  y: {
                    grid: { color: darkMode ? '#1e1e24' : '#f1f5f9' },
                    ticks: { color: '#64748b', font: { size: 10, family: 'monospace' } }
                  }
                }
              }} />
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-white dark:bg-[#0f0f11] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl flex-shrink-0">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/30 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">{t('recent_readings')}</h3>
              <span className="text-[10px] font-mono text-slate-500 uppercase">{t('showing_last_10')}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/50 text-[10px] uppercase tracking-widest text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">{t('timestamp')}</th>
                    <th className="px-6 py-4">{t('coordinates')}</th>
                    <th className="px-6 py-4">Temp (°C)</th>
                    <th className="px-6 py-4">pH</th>
                    <th className="px-6 py-4">DO₂ (mg/L)</th>
                    <th className="px-6 py-4">Turb (NTU)</th>
                    <th className="px-6 py-4">{t('status')}</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="text-xs font-mono text-slate-600 dark:text-slate-400">
                  {currentPoints.slice(-10).reverse().map(p => {
                    const s = generatorRef.current.getStatus(p.params);
                    return (
                      <tr 
                        key={p.id} 
                        onClick={() => setSelectedLog(p)}
                        className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4 font-bold text-blue-600 dark:text-blue-400">#{p.id}</td>
                        <td className="px-6 py-4">{new Date(p.timestamp).toLocaleTimeString()}</td>
                        <td className="px-6 py-4 text-[10px]">{p.lat.toFixed(4)}, {p.lng.toFixed(4)}</td>
                        <td className="px-6 py-4">{p.params.temp.toFixed(1)}</td>
                        <td className="px-6 py-4">{p.params.ph.toFixed(1)}</td>
                        <td className="px-6 py-4">{p.params.do.toFixed(1)}</td>
                        <td className="px-6 py-4">{p.params.turb.toFixed(1)}</td>
                        <td className="px-6 py-4">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            s === 'optimal' ? "bg-emerald-500" : s === 'warning' ? "bg-amber-500" : "bg-red-500"
                          )}></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                const details = `ROWBOT GUARDIAN LOG REPORT\nID: ${p.id}\nStation: ${BUOY_CONFIGS[activeBuoy].name}\nTime: ${new Date(p.timestamp).toLocaleString()}\nGPS: ${p.lat}, ${p.lng}\n\nParameters:\n` + 
                                  (Object.keys(p.params) as Array<keyof WaterParams>).map(k => `${t(k)}: ${p.params[k].toFixed(2)} ${t('unit_'+k)}`).join('\n');
                                navigator.clipboard.writeText(details);
                                showToast(t('copied'));
                              }}
                              className="p-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg text-blue-600 transition-colors"
                              title={t('share_log')}
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f0f11] px-6 py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Designed in Portugal by <span className="text-slate-900 dark:text-white">Aditya Neil Banerjee</span></p>
            <p className="text-[9px] text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-1">Technology demonstrator. Awaiting final go-live instructions.</p>
          </div>
          
          <div className="flex flex-col items-center md:items-end gap-2">
            <div className="flex items-center gap-6">
              <a href="/privacy.html" className="text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors uppercase tracking-widest">{t('privacy_policy')}</a>
              <span className="text-[10px] text-slate-300 dark:text-slate-700">|</span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">&copy; {new Date().getFullYear()} ROWBOT GUARDIAN</span>
            </div>
            <p className="text-[9px] text-slate-400 dark:text-slate-600 italic">{t('gdpr_notice')}</p>
          </div>
        </div>
      </footer>

      {infoParam && <ParameterInfoModal param={infoParam} onClose={() => setInfoParam(null)} t={t} />}
      {selectedLog && <LogDetailModal point={selectedLog} onClose={() => setSelectedLog(null)} t={t} buoyName={BUOY_CONFIGS[activeBuoy].name} showToast={showToast} />}
      {showResetConfirm && <ConfirmationModal onConfirm={resetSimulation} onCancel={() => setShowResetConfirm(false)} t={t} />}
      {toastMessage && <Toast message={toastMessage} />}
    </div>
  );
}
