# RUNSA Portal — Redeemer's University, Ede

Official web application for **Redeemer's University Students' Association (RUNSA)**, Redeemer's University, Ede, Osun State, Nigeria.

## Features

- **Student Association Profile (`/about`)**: History (established January 8, 2008), motto (*"Running with the Vision"*), mission, vision, governance structure (Executive Council, SRC, STUWES, Judicial & Ethics Committee), and secretariat contact details.
- **Current & Past Executives Directory (`/executives`)**: Filterable directory showcasing current Executive Council officers and past administrations by academic session.
- **Academic Programmes (`/programmes`)**: Searchable catalogue of NUC-accredited undergraduate and postgraduate programmes across Redeemer's University faculties.
- **Memos & Flyers (`/memos`)**: Official circulars, welfare notices, SRC bulletins, and downloadable/previewable flyers (supports PNG, JPG, WEBP, SVG, and PDF uploads).
- **Campus Events (`/events`)**: Event listings with uploaded banners, live RSVP counter, and `.ics` calendar downloads.
- **Welfare & Complaints Desk (`/complaints`)**: Public complaint submission (with optional anonymous reporting and file attachment) generating a tracking code (`RUNSA-26-XXXX`) for live status tracking.
- **Interactive Campus Map (`/map`)**: OpenStreetMap integration via Leaflet centered on Redeemer's University, Ede (`7.68098° N, 4.45806° E`) with category-filtered campus landmarks.
- **Admin Management Console (`/admin`)**: Authenticated dashboard to edit association info, add/edit/toggle current & past executives, manage programmes, upload memos/flyers/events, respond to and update complaint statuses, and manage OpenStreetMap campus pins.

## Running Locally

```bash
# Development (API on :4000 + Vite on :5173)
npm run dev

# Production build & single-server start
npm run build
npm start
```

### Default Admin Credentials
- **Email**: `admin@runsa.run.edu.ng`
- **Password**: `RUNSA-Admin-2026`

*(Override with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` environment variables in production.)*
