# Phase 3: Smart Overlays (Data You Can't See on Google)

## Overview
4 unique features layered on the map using entirely free, open APIs.
No API keys required for any of them.

---

## Feature 7: Noise & Crowd Level Overlay

### How it works
- A floating **"Overlays"** panel button (bottom-right of map, next to dark mode toggle)
- When "Crowd & Noise" overlay is turned ON:
  - Query Overpass API for POI categories in the current map bounding box (markets, stations, malls → red; restaurants, offices → yellow; parks, suburbs → green)
  - Render colored semi-transparent circle markers (radius ≈ 200m) around each POI cluster
- A **time slider** (6AM–11PM, 1hr steps) sits at the bottom of the map
  - Each POI category has hardcoded heuristic multipliers per hour (e.g. market is busiest 8-11AM, stations peak 8-9AM & 6-7PM, parks busy 5-7PM)
  - Slider adjusts marker opacity and size dynamically, no extra API call needed
- Small legend card (bottom-left): Red = Crowded / Yellow = Moderate / Green = Quiet

### Technical approach
- **No backend changes** — all Overpass queries from frontend (crowd data is display-only)
- New component: `CrowdOverlay.jsx` — a Leaflet layer that renders `L.circle` markers via React-Leaflet `<Circle>` components
- New component: `TimeSlider.jsx` — an absolutely-positioned HTML range slider with time label
- State in `App.jsx`: `crowdOverlayEnabled`, `selectedHour` (default: current hour)
- Crowd heuristic function: `getCrowdIntensity(amenityType, hour)` → returns 0–1 float

### Files changed
- **[NEW]** `frontend/src/components/CrowdOverlay.jsx`
- **[NEW]** `frontend/src/components/TimeSlider.jsx`  
- **[MODIFY]** `frontend/src/components/Map.jsx` — add `<CrowdOverlay>` + `<TimeSlider>` inside MapContainer
- **[MODIFY]** `frontend/src/App.jsx` — add overlay panel button, state, pass props to Map

---

## Feature 8: Hidden Gems Finder

### How it works
- A **"💎 Hidden Gems"** button on the map (bottom area, styled like MoodPicker)
- When clicked: calls Open API to find places with rare OSM tags within 10km of map center:
  - `tourism=viewpoint`, `tourism=artwork`, `historic=ruins`, `natural=waterfall`, `leisure=picnic_site`, `historic=memorial`, `amenity=community_centre`, `tourism=gallery`
- Results shown with **💎 pulsing gem markers** on the map
- New sidebar section (or Explore tab sub-panel) shows Gem Cards:
  - Place name + type tag → why it's hidden: "Rare viewpoint", "Historic ruins", "Off the beaten path"
  - Distance from map center
  - OSM link
- Backend proxy endpoint (to avoid CORS): `POST /api/gems` — accepts `{lat, lon, radius}`, builds Overpass QL, returns cleaned results

### Technical approach
- **[NEW]** `backend/routes/gems.js` — Overpass proxy (same pattern as mood.js with fallback mirrors)
- **[NEW]** `frontend/src/components/GemsPanel.jsx` — slide-in panel showing gem cards, triggered from App
- **[MODIFY]** `frontend/src/services/api.js` — `getHiddenGems(lat, lon)` function
- **[MODIFY]** `frontend/src/components/Map.jsx` — render gem markers (💎 icon with pulse ring)
- **[MODIFY]** `frontend/src/App.jsx` — gems state + button + handler
- **[MODIFY]** `backend/server.js` — register `/api/gems`

---

## Feature 9: Time Machine Mode (Historical Map View)

### How it works
- **"⏳ Time Machine"** toggle button in the map's layers area (or a dedicated floating button)
- When toggled ON:
  - Map base layer switches to OpenHistoricalMap (OHM) tile URL:  
    `https://maps.openhistoricalmap.org/tiles/{z}/{x}/{y}.png` (or the OHM API endpoint)
  - A **year slider** (1900 → current year) appears — changing it rebuilds the OHM tile URL with the `date` parameter
  - A **CSS sepia + vintage filter** is applied to the map container: `filter: sepia(0.7) contrast(1.1) brightness(0.9)`
  - A floating info card: *"You're viewing this area as it looked in [year]"*
- When toggled OFF: returns to normal Street Map, removes filter

### Technical approach
- **No backend changes** — entirely frontend tile layer swap
- OHM tile URL with date: `https://maps.openhistoricalmap.org/tiles/{z}/{x}/{y}.png?start=YEAR-01-01&end=YEAR-12-31` (or standard OHM endpoint)
- **[NEW]** `frontend/src/components/TimeMachineControl.jsx` — the toggle button + year slider + info card
- **[MODIFY]** `frontend/src/components/Map.jsx`:
  - Accept `timeMachineEnabled` and `timeMachineYear` props
  - Conditionally render an additional OHM `<TileLayer>` on top (with opacity 1 when active)
  - Apply sepia filter to the `className` of the MapContainer wrapper div
- **[MODIFY]** `frontend/src/App.jsx` — `timeMachineEnabled`, `timeMachineYear` state + handlers

---

## Feature 10: Weather Layer + Journey Weather Forecast

### How it works

**Point Weather (click any map location):**
- When user right-clicks (or long-presses) any map point → fetch weather from Open-Meteo:
  `https://api.open-meteo.com/v1/forecast?latitude=X&longitude=Y&current_weather=true&hourly=temperature_2m,precipitation,windspeed_10m`
- Show floating **Weather Card** at that map point: 🌡 temp, 💧 humidity, 🌬 wind, weather icon (derived from WMO code)

**Journey Weather Forecast (when route is calculated):**
- After `CALCULATE ROUTE`, call Open-Meteo for the **destination's** weather automatically
- Show a small "Weather at Destination" card in the sidebar route panel

**Rain Radar Overlay:**
- Toggle in the Overlays panel: "🌧 Rain Radar"
- Uses RainViewer free tile API:  
  `https://tilecache.rainviewer.com/v2/coverage/0/256/{z}/{x}/{y}/1/1_1.png`
- Fetches latest radar timestamp from `https://api.rainviewer.com/public/weather-maps.json` and renders real precipitation tiles

### Technical approach
- **No backend changes** — Open-Meteo and RainViewer are CORS-friendly public APIs
- **[NEW]** `frontend/src/components/WeatherCard.jsx` — floating weather info card
- **[NEW]** `frontend/src/components/WeatherOverlay.jsx` — RainViewer TileLayer + controls
- **[MODIFY]** `frontend/src/services/api.js` — `getWeather(lat, lon)` function
- **[MODIFY]** `frontend/src/components/Map.jsx`:
  - Accept `weatherPoint`, `rainOverlayEnabled`, `rainTimestamp` props
  - Add `<WeatherOverlay>` TileLayer conditionally
  - Add right-click handler via `useMapEvents`
- **[MODIFY]** `frontend/src/components/Sidebar.jsx` — show destination weather card in route results
- **[MODIFY]** `frontend/src/App.jsx` — weather state, right-click handler, integrate with `handleRouteRequest`

---

## New Files Summary

| File | Type | Purpose |
|------|------|---------|
| `frontend/src/components/CrowdOverlay.jsx` | NEW | Colored crowd circles on map |
| `frontend/src/components/TimeSlider.jsx` | NEW | Hour slider for crowd heuristics |
| `frontend/src/components/GemsPanel.jsx` | NEW | Hidden gems sidebar cards |
| `frontend/src/components/TimeMachineControl.jsx` | NEW | Year slider + OHM toggle |
| `frontend/src/components/WeatherCard.jsx` | NEW | Weather info popup |
| `frontend/src/components/WeatherOverlay.jsx` | NEW | RainViewer tile layer |
| `backend/routes/gems.js` | NEW | Overpass proxy for gems |

## Modified Files Summary

| File | What changes |
|------|-------------|
| `frontend/src/App.jsx` | State + handlers for all 4 features |
| `frontend/src/components/Map.jsx` | Overlay layers, right-click handler, sepia filter |
| `frontend/src/components/Sidebar.jsx` | Destination weather card in directions panel |
| `frontend/src/services/api.js` | `getHiddenGems()` + `getWeather()` |
| `backend/server.js` | Register `/api/gems` route |

---

## API Calls Summary (all free, no keys)

| Feature | API | URL |
|---------|-----|-----|
| Hidden Gems | Overpass (via backend proxy) | `https://overpass-api.de/api/interpreter` |
| Crowd Overlay | Overpass (via backend proxy) | `https://overpass-api.de/api/interpreter` |
| Weather | Open-Meteo | `https://api.open-meteo.com/v1/forecast` |
| Rain Radar | RainViewer | `https://api.rainviewer.com/public/weather-maps.json` |
| Time Machine | OpenHistoricalMap tiles | `https://maps.openhistoricalmap.org/tiles/` |

---

## Verification Plan
1. Toggle "Crowd Overlay" → colored circles appear. Move time slider → opacity/size changes
2. Click "Hidden Gems" → gem markers appear on map, cards in sidebar with "why hidden" text
3. Toggle "Time Machine" → map tiles change to historical, sepia filter applied, year slider works
4. Right-click map → weather card appears with temperature/wind/conditions
5. Calculate a route → "Weather at Destination" card appears in sidebar route panel
6. Toggle "Rain Radar" → precipitation tiles overlay the map

---

## Open Questions / Decisions

> [!IMPORTANT]
> **Crowd Overlay architecture**: The crowd overlay will use Overpass to find POIs in the current bounding box. On large zoom levels (viewing a whole city), there could be hundreds of POIs fetched. Should we cap it at the current map viewport bounding box only, or should there be a radius limit (e.g. 5km from center)?

> [!NOTE]  
> **Time Machine tiles**: OpenHistoricalMap tiles are community-maintained and may have gaps in coverage for some regions/years. The feature will gracefully fall back to the standard tile layer if OHM tiles 404.

> [!TIP]
> **Weather right-click vs button**: Right-click may conflict on mobile. Alternative: a crosshair button that enables "weather probe mode" — next map click fetches weather. Which UX do you prefer?
