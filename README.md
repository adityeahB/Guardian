# River Buoy Water Quality Monitoring Dashboard

A production-ready, static environmental monitoring dashboard designed for deployment on GitHub Pages.

## Features
- **Real-time Simulation**: Updates every 2 minutes with new simulated buoy data.
- **Dual River Monitoring**: Tracks buoys in the Tagus (Tejo) and Douro rivers.
- **Interactive Mapping**: Uses Leaflet.js to show buoy positions and historical paths.
- **Scientific Dashboard**: Monitors 9 key water quality parameters with trends and sparklines.
- **Bilingual Support**: Full English and European Portuguese translations.
- **GDPR Compliant**: Zero cookies, zero tracking, zero backend.
- **Data Export**: Export historical station data to CSV.

## Deployment Instructions (GitHub Pages)

This project is designed to be deployed with zero technical setup.

1. **Create a New Repository**: Go to GitHub and create a new public repository (e.g., `river-monitoring`).
2. **Upload Files**: Upload the following files/folders directly to the root of your repository:
   - `index.html`
   - `privacy.html`
   - `css/` (folder with `style.css`)
   - `js/` (folder with `app.js`, `dataGenerator.js`, `i18n.js`)
3. **Enable GitHub Pages**:
   - Go to **Settings** > **Pages**.
   - Under **Build and deployment**, set the source to "Deploy from a branch".
   - Select the `main` branch and `/ (root)` folder.
   - Click **Save**.
4. **View Your Site**: After a minute, GitHub will provide a URL (e.g., `https://username.github.io/river-monitoring/`).

## Technical Details
- **Frontend**: Vanilla JavaScript, Tailwind CSS (CDN).
- **Mapping**: Leaflet.js (OpenStreetMap).
- **Charts**: Chart.js.
- **Icons**: Lucide Icons.
- **Data**: Client-side simulation (no database required).

## Credits
Designed in Portugal by Aditya Neil Banerjee.
Technology demonstrator. Awaiting final go-live instructions.
