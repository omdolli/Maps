# Google Maps Clone - Walkthrough

````carousel
![Phase 1 Demo - Searching and Routing](C:/Users/priya/.gemini/antigravity/brain/476c5d54-b46d-48e1-b093-1a54404670e2/google_maps_clone_1774245430496.webp)
<!-- slide -->
![Phase 2 Demo - Layers, Floating UI, Geoloc](C:/Users/priya/.gemini/antigravity/brain/476c5d54-b46d-48e1-b093-1a54404670e2/advanced_maps_features_1774246705702.webp)
````

## Completed Features
The application has been successfully built using the MERN stack with Leaflet for maps, as requested.

### Frontend
- **Interactive Map:** Powered by React-Leaflet and OpenStreetMap.
- **Search System:** Search locations globally using the Nominatim geocoding API.
- **Directions/Routing:** Fetch and draw driving routes using the Free OSRM sequence API.
- **Pin Dropping:** Click anywhere on the map to drop a pin and retrieve the address/coordinates.
- **Responsive Sidebar:** A sleek UI built with Tailwind CSS that allows toggling between Explore and Saved Tabs.
- **Premium Design:** Micro-animations for the sidebar, rich UI, and nice layout.

### Advanced Features (Updates)
- **Floating UI & Bottom Sheet:** The desktop view now features a floating sidebar over the map. On mobile devices, it auto-collapses into a bottom sheet for a true native Google Maps feel!
- **Current Location (Find Me):** A floating button added to the map canvas that centers to your GPS location.
- **Map Layers / Satellite View:** Easily toggle between Standard Street Map and Esri Satellite Imagery using the top right layer control tool.
- **Route ETA & Distance:** When you select "Directions", the app now calculates the real-time distance and estimated driving time, displaying it beautifully in the sidebar.
- **Quick Categories:** One-click chips below the search bar to instantly find "Restaurants", "Hotels", "Gas Stations", and more.

### Phase 3 Refinements 
- **Nearby Search Priority:** The Nominatim search engine is now dynamically bound to a 20km radius around your detected location, ensuring local results appear first!
- **Robust Navigation UX:** Clicking "Directions" now opens a dedicated mini-UI. It auto-routes from your location if available, but importantly, it allows you to manually search and set a valid custom starting point if your browser blocks geolocation!
- **Live GPS Tracking:** The map now actively watches your position. You're represented by a premium pulsing blue dot, exactly like native mobile maps, which updates in real-time as you move!

### Backend
- **Express Server:** Connects securely to MongoDB.
- **Places API:** Full CRUD (Create, Read, Delete) for favorite places securely to the DB.

## How to Run

### Backend
1. Ensure your MongoDB instance is running locally, OR you have a MongoDB URI.
2. In the `backend/` folder, create a `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/maps_app
```
3. Run the server:
```bash
cd backend
npm run dev
```

### Frontend
1. Open a new terminal.
2. Start the Vite development server:
```bash
cd frontend
npm run dev
```
3. Open `http://localhost:5173` in your browser.
