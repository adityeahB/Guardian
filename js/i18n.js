/**
 * i18n.js - Bilingual Support (English + European Portuguese)
 */

const translations = {
    en: {
        app_title: "River Buoy Monitoring",
        app_subtitle: "Portugal Environmental Network",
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
        
        // Parameters
        temp: "Temperature",
        ph: "pH Level",
        do: "Dissolved Oxygen",
        turb: "Turbidity",
        cond: "Conductivity",
        amm: "Ammonia",
        hard: "Hardness",
        tds: "Total Dissolved Solids",
        chlor: "Residual Chlorine",
        
        // Units
        unit_temp: "°C",
        unit_ph: "",
        unit_do: "mg/L",
        unit_turb: "NTU",
        unit_cond: "μS/cm",
        unit_amm: "mg/L",
        unit_hard: "mg/L CaCO3",
        unit_tds: "mg/L",
        unit_chlor: "mg/L",
        
        // Status
        optimal: "Optimal",
        warning: "Warning",
        critical: "Critical",
        
        // Alerts
        alert_high: "High Value Alert",
        alert_low: "Low Value Alert",
        alert_normal: "Normal Range"
    },
    pt: {
        app_title: "Monitorização de Boias",
        app_subtitle: "Rede Ambiental de Portugal",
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
        
        // Parameters
        temp: "Temperatura",
        ph: "Nível de pH",
        do: "Oxigénio Dissolvido",
        turb: "Turvação",
        cond: "Condutividade",
        amm: "Amónia",
        hard: "Dureza",
        tds: "Sólidos Totais Dissolvidos",
        chlor: "Cloro Residual",
        
        // Units
        unit_temp: "°C",
        unit_ph: "",
        unit_do: "mg/L",
        unit_turb: "NTU",
        unit_cond: "μS/cm",
        unit_amm: "mg/L",
        unit_hard: "mg/L CaCO3",
        unit_tds: "mg/L",
        unit_chlor: "mg/L",
        
        // Status
        optimal: "Ótimo",
        warning: "Aviso",
        critical: "Crítico",
        
        // Alerts
        alert_high: "Alerta: Valor Elevado",
        alert_low: "Alerta: Valor Baixo",
        alert_normal: "Intervalo Normal"
    }
};

let currentLang = 'en';

function setLanguage(lang) {
    if (!translations[lang]) return;
    currentLang = lang;
    
    // Update UI elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) {
            el.textContent = translations[lang][key];
        }
    });
    
    // Update active button state
    document.getElementById('lang-en').classList.toggle('bg-blue-600', lang === 'en');
    document.getElementById('lang-en').classList.toggle('text-white', lang === 'en');
    document.getElementById('lang-en').classList.toggle('text-slate-400', lang !== 'en');
    
    document.getElementById('lang-pt').classList.toggle('bg-blue-600', lang === 'pt');
    document.getElementById('lang-pt').classList.toggle('text-white', lang === 'pt');
    document.getElementById('lang-pt').classList.toggle('text-slate-400', lang !== 'pt');
    
    // Trigger update in main app if needed
    if (window.updateDashboardUI) {
        window.updateDashboardUI();
    }
}

// Initialize listeners
document.getElementById('lang-en').addEventListener('click', () => setLanguage('en'));
document.getElementById('lang-pt').addEventListener('click', () => setLanguage('pt'));

// Helper to get translation
function t(key) {
    return translations[currentLang][key] || key;
}
