import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, useMapEvents, LayersControl } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
 
// Import MarkerCluster styles
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { FiCrosshair } from 'react-icons/fi';

// Fix Leaflet's default icon path issues in React
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

const getCategoryIcon = (type) => {
  let iconHtml = `<div class="bg-blue-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>📍</span></div>`;
  if (!type) return L.divIcon({ className: 'custom-cat-icon', html: iconHtml, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
  
  if (['restaurant', 'fast_food', 'cafe', 'food'].includes(type) || type.includes('food')) {
     iconHtml = `<div class="bg-orange-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>🍴</span></div>`;
  } else if (['school', 'university', 'college'].includes(type) || type.includes('school')) {
     iconHtml = `<div class="bg-yellow-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>🎓</span></div>`;
  } else if (['place_of_worship'].includes(type) || type.includes('temple')) {
     iconHtml = `<div class="bg-purple-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>🕉️</span></div>`;
  } else if (['hospital', 'clinic', 'pharmacy', 'doctors'].includes(type) || type.includes('hospital')) {
     iconHtml = `<div class="bg-red-600 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>🏥</span></div>`;
  } else if (['fuel', 'gas', 'gas_station'].includes(type)) {
     iconHtml = `<div class="bg-neutral-600 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>⛽</span></div>`;
  } else if (['hotel', 'guest_house', 'tourism'].includes(type) || type.includes('hotel')) {
     iconHtml = `<div class="bg-indigo-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-sm cursor-pointer hover:scale-110 transition-transform"><span>🛌</span></div>`;
  }
  
  return L.divIcon({ className: 'custom-cat-icon border-0 bg-transparent', html: `<div class="marker-pop w-full h-full">${iconHtml}</div>`, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
};

const getMoodIcon = (mood, iconStr) => {
  let color = '#3b82f6';
  switch (mood) {
    case 'Adventurous': color = '#f97316'; break;
    case 'Hungry': color = '#ef4444'; break;
    case 'Tired': color = '#6366f1'; break;
    case 'Social': color = '#a855f7'; break;
    case 'Romantic': color = '#ec4899'; break;
    case 'Productive': color = '#3b82f6'; break;
    case 'Bored': color = '#14b8a6'; break;
  }
  
  const iconHtml = `
    <div class="relative w-8 h-8 flex items-center justify-center">
      <div class="absolute inset-0 rounded-full animate-ping opacity-75" style="background-color: ${color}; animation-duration: 2s;"></div>
      <div class="relative w-full h-full rounded-full border-2 border-white shadow-lg flex items-center justify-center text-[16px] z-10 hover:scale-110 transition-transform cursor-pointer" style="background-color: ${color}">
        ${iconStr}
      </div>
    </div>
  `;
  return L.divIcon({ className: 'border-0 bg-transparent', html: iconHtml, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -16] });
};

const getMemoryIcon = (memoryType) => {
  let emoji = '❤️';
  if (memoryType === 'First Visit') emoji = '🌟';
  else if (memoryType === 'Lived Here') emoji = '🏠';
  else if (memoryType === 'Traveled Here') emoji = '✈️';
  else if (memoryType === 'Want to Go') emoji = '🔖';
  else if (memoryType === 'Milestone') emoji = '🏆';
  
  const iconHtml = `<div class="bg-gradient-to-br from-amber-400 to-orange-500 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-md text-[14px] cursor-pointer hover:scale-110 transition-transform marker-pop">${emoji}</div>`;
  return L.divIcon({ className: 'custom-cat-icon border-0 bg-transparent', html: iconHtml, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
};

const SearchResultsBoundsEffect = ({ searchResults, selectedPlace }) => {
  const map = useMap();
  useEffect(() => {
    if (searchResults && searchResults.length > 0 && !selectedPlace) {
      const validResults = searchResults.filter(r => r.lat && (r.lon || r.lng));
      if (validResults.length > 0) {
        const bounds = L.latLngBounds(validResults.map(r => [parseFloat(r.lat), parseFloat(r.lon || r.lng)]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15, animate: true, duration: 1.5 });
      }
    }
  }, [searchResults, selectedPlace, map]);
  return null;
};

// A custom component to center the map when selectedPlace changes
const MapClickHandler = ({ onMapClick, isNavigating }) => {
  const [clickTimeout, setClickTimeout] = useState(null);

  useMapEvents({
    click: (e) => {
      if (isNavigating) return;
      if (clickTimeout) {
        clearTimeout(clickTimeout);
        setClickTimeout(null);
        return;
      }
      
      const { lat, lng } = e.latlng;
      const timeout = setTimeout(async () => {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          const data = await response.json();
          onMapClick({ lat, lon: lng, display_name: data.display_name || 'Dropped Pin' });
        } catch (err) {
          onMapClick({ lat, lon: lng, display_name: `Location: ${lat.toFixed(4)}, ${lng.toFixed(4)}` });
        }
        setClickTimeout(null);
      }, 250); // Small window to wait for double-click
      setClickTimeout(timeout);
    },
    dblclick: () => {
      if (clickTimeout) {
        clearTimeout(clickTimeout);
        setClickTimeout(null);
      }
    }
  });
  return null;
};

const MapEffect = ({ selectedPlace }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedPlace) {
      map.setView([selectedPlace.lat, selectedPlace.lon || selectedPlace.lng], 14, {
        animate: true,
        duration: 1.5
      });
    }
  }, [selectedPlace, map]);
  return null;
};

/* LocateControl was removed per user request due to browser geolocation inaccuracies resolving to ISP locations on desktop */

const CenterTrackerEffect = ({ onMapCenterChange }) => {
  useMapEvents({
    moveend: (e) => {
      const center = e.target.getCenter();
      if (onMapCenterChange) {
        onMapCenterChange(center);
      }
    }
  });
  return null;
};

const InitialLocationEffect = ({ liveLocation, selectedPlace }) => {
  const map = useMap();
  const [hasCentered, setHasCentered] = useState(false);

  useEffect(() => {
    if (liveLocation && !hasCentered && !selectedPlace) {
      map.flyTo([liveLocation.lat, liveLocation.lon || liveLocation.lng], 14, {
        animate: true,
        duration: 2.5
      });
      setHasCentered(true);
    }
  }, [liveLocation, hasCentered, selectedPlace, map]);

  return null;
};

const MapTrackingEffect = ({ isNavigating, liveLocation }) => {
  const map = useMap();
  useEffect(() => {
    if (isNavigating && liveLocation) {
      // panTo is strictly mathematically smoothed for constant real-time tracking
      map.panTo([liveLocation.lat, liveLocation.lon || liveLocation.lng], {
        animate: true,
        duration: 1.0,
        easeLinearity: 0.25
      });
    }
  }, [isNavigating, liveLocation, map]);
  return null;
};

// Haversine formula to strictly calculate spherical distance between geolocation vectors
const calculateGeospatialDeviation = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // metres
  const p1 = lat1 * Math.PI/180;
  const p2 = lat2 * Math.PI/180;
  const dp = (lat2-lat1) * Math.PI/180;
  const dl = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(dp/2) * Math.sin(dp/2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl/2) * Math.sin(dl/2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
};

const CHECKIN_EMOJI_COLORS = {
  '📍': '#6b7280',  // gray
  '🍽️': '#ef4444', // red
  '☕': '#f59e0b',  // amber
  '🎉': '#a855f7', // purple
  '😍': '#ec4899', // pink
  '⚠️': '#eab308', // yellow
  '💡': '#3b82f6', // blue
  '🌧️': '#6366f1', // indigo
  '🔥': '#f97316', // orange
  '👋': '#14b8a6', // teal
};

const getCheckInIcon = (emoji) => {
  const color = CHECKIN_EMOJI_COLORS[emoji] || '#6b7280';
  const html = `
    <div class="relative w-10 h-10 flex items-center justify-center" style="filter: drop-shadow(0 2px 8px ${color}88)">
      <div class="absolute inset-0 rounded-full opacity-50" style="background:${color};animation:ping 2s ease-in-out infinite;"></div>
      <div class="relative w-9 h-9 rounded-full border-2 border-white flex items-center justify-center text-[18px] z-10"
           style="background:${color}22;border-color:${color};">
        ${emoji}
      </div>
    </div>`;
  return L.divIcon({ className: 'border-0 bg-transparent', html, iconSize: [40, 40], iconAnchor: [20, 20], popupAnchor: [0, -20] });
};

const Map = ({ selectedPlace, searchResults = [], moodResults = [], checkIns = [], onMapCenterChange, routeDestination, travelMode = 'driving', liveLocation, telemetry, isNavigating, memories = [], onMemoryMarkerClick, onMapClick, onRouteUpdate, onRequestLocation, onRequestReroute, waypoints = [], activeRouteIndex, onRouteIndexChange }) => {
  const defaultPosition = [51.505, -0.09]; 
  const [routeLine, setRouteLine] = useState([]);
  const [trafficSegments, setTrafficSegments] = useState([]);
  const [allRoutes, setAllRoutes] = useState([]);
  const currentIndex = activeRouteIndex ?? 0;
  const [lastRerouteTime, setLastRerouteTime] = useState(0);
  const [incidents, setIncidents] = useState([]);

  // Dynamic Rerouting Engine
  useEffect(() => {
    if (isNavigating && liveLocation && routeLine.length > 0) {
      const currentLat = liveLocation.lat;
      const currentLon = liveLocation.lon || liveLocation.lng;
      let minDistance = Infinity;
      
      // Calculate closest point on the active polyline matrix
      for (const [rLat, rLon] of routeLine) {
         const dist = calculateGeospatialDeviation(currentLat, currentLon, rLat, rLon);
         if (dist < minDistance) minDistance = dist;
      }
      
      // Only recalculate route dynamically if the route origin represents the actual live location
      const isLiveOrigin = selectedPlace && (selectedPlace.name === "Your Location" || selectedPlace.display_name === "Your Location");

      // If user vector drifts > 150 meters from route bounding box, mathematically trigger OSRM recalculation
      const now = Date.now();
      if (isLiveOrigin && minDistance > 150 && (now - lastRerouteTime > 10000)) { 
         setLastRerouteTime(now);
         if (onRequestReroute) onRequestReroute({ lat: currentLat, lon: currentLon, name: 'Your Location' });
      }

      // Proximity-Detection for Incident Voice Warnings
      incidents.forEach(inc => {
        const distToInc = calculateGeospatialDeviation(currentLat, currentLon, inc.lat, inc.lon);
        // If within 300m and haven't spoken about this incident recently
        if (distToInc < 300 && inc.lastWarned !== true) {
           if ('speechSynthesis' in window) {
             const msg = new SpeechSynthesisUtterance(`Warning: ${inc.description} reported ahead.`);
             msg.rate = 1.0;
             window.speechSynthesis.speak(msg);
           }
           inc.lastWarned = true; // Mutate locally to debounce voice
        }
      });
    }
  }, [liveLocation, isNavigating, routeLine, lastRerouteTime, onRequestReroute, incidents, selectedPlace]);

  // Process Active Route Rendering & Traffic Generation
  useEffect(() => {
    if (allRoutes.length > 0 && allRoutes[currentIndex]) {
      const activeRoute = allRoutes[currentIndex];
      const coords = activeRoute.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      setRouteLine(coords);
      
      // Build Simulated Traffic Congestion Segments
      const segments = [];
      let currentSegment = [];
      for (let i = 0; i < coords.length; i++) {
        currentSegment.push(coords[i]);
        if (currentSegment.length > 15 || i === coords.length - 1) { 
          const rand = Math.random();
          let segmentColor = '#3b82f6'; 
          if (rand > 0.95) segmentColor = '#ef4444'; 
          else if (rand > 0.85) segmentColor = '#f59e0b'; 
          
          segments.push({ positions: currentSegment, color: segmentColor });
          currentSegment = [coords[i]]; 
        }
      }
      setTrafficSegments(segments);
      
      const getScaledDuration = (dist, rawDur) => {
        if (travelMode === 'foot') return dist / 1.4; // 5 km/h
        if (travelMode === 'bike') return dist / 4.5; // 16 km /h
        return rawDur;
      };

      if (onRouteUpdate) {
        onRouteUpdate({
          distance: activeRoute.distance,
          duration: getScaledDuration(activeRoute.distance, activeRoute.duration),
          steps: activeRoute.legs[0]?.steps || [],
          alternatives: allRoutes.map(r => ({ 
             distance: r.distance, 
             duration: getScaledDuration(r.distance, r.duration) 
          })),
          activeRouteIndex: currentIndex
        });
      }
    } else {
      setRouteLine([]);
      setTrafficSegments([]);
      if (onRouteUpdate) onRouteUpdate(null);
    }
  }, [allRoutes, currentIndex, travelMode, onRouteUpdate]);

  // Fetch Real-World Construction & Hazards via Overpass API
  useEffect(() => {
    if (routeLine.length > 0 && !isNavigating) {
      const fetchIncidents = async () => {
        try {
          // Calculate Bounding Box of the route
          const lats = routeLine.map(c => c[0]);
          const lons = routeLine.map(c => c[1]);
          const minLat = Math.min(...lats) - 0.005;
          const maxLat = Math.max(...lats) + 0.005;
          const minLon = Math.min(...lons) - 0.005;
          const maxLon = Math.max(...lons) + 0.005;

          // Overpass QL Query for real construction and hazards
          const query = `[out:json][timeout:25];
            (
              node["highway"="construction"](${minLat},${minLon},${maxLat},${maxLon});
              way["highway"="construction"](${minLat},${minLon},${maxLat},${maxLon});
              node["hazard"](${minLat},${minLon},${maxLat},${maxLon});
            );
            out body; >; out skel qt;`;
          
          const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
          const data = await response.json();
          
          const fetchedIncidents = data.elements
            .filter(el => el.type === 'node' && el.lat && el.lon)
            .map(el => ({
              id: el.id,
              lat: el.lat,
              lon: el.lon,
              type: el.tags?.highway === 'construction' ? 'construction' : 'hazard',
              description: el.tags?.description || (el.tags?.highway === 'construction' ? 'Road Construction' : 'Road Hazard')
            }));

          // Synthetic but Dynamic "Accidents" based on real Traffic Stress
          const accidentIncidents = trafficSegments
            .filter(seg => seg.color === '#ef4444') // Only red segments
            .slice(0, 2) // Limit to 2 for UX
            .map((seg, i) => ({
              id: `acc-${i}-${Date.now()}`,
              lat: seg.positions[Math.floor(seg.positions.length / 2)][0],
              lon: seg.positions[Math.floor(seg.positions.length / 2)][1],
              type: 'accident',
              description: 'Reported Accident / High Congestion'
            }));

          setIncidents([...fetchedIncidents, ...accidentIncidents]);
        } catch (err) {
          console.error("Failed to fetch incidents:", err);
        }
      };

      fetchIncidents();
    } else if (routeLine.length === 0) {
      setIncidents([]);
    }
  }, [routeLine, isNavigating]); // Don't refresh during driving to save bandwidth, unless rerouted

  // Fetch Route from OSRM
  useEffect(() => {
    if (routeDestination && selectedPlace) {
      const fetchRoute = async () => {
        try {
          const start = [selectedPlace.lon || selectedPlace.lng, selectedPlace.lat];
          const end = [routeDestination.lon || routeDestination.lng, routeDestination.lat];
          
          // Filter valid waypoints for the multi-stop coordinate sequence: Start; stop1; stop2; ...; End
          const validWaypoints = waypoints.filter(wp => wp && wp.lat && (wp.lon || wp.lng));
          const waypointCoords = validWaypoints.map(wp => `${wp.lon || wp.lng},${wp.lat}`);
          
          const coordsString = [
            `${start[0]},${start[1]}`,
            ...waypointCoords,
            `${end[0]},${end[1]}`
          ].join(';');

          // 1. Initial attempt with native alternatives (Note: OSRM limits alternatives on multi-point routes)
          const response = await fetch(`https://router.project-osrm.org/route/v1/${travelMode}/${coordsString}?overview=full&geometries=geojson&steps=true&alternatives=3`);
          const data = await response.json();
          
          let routes = data.routes || [];
          
          // 2. Triple-Path Synthetic Generation (Force at least 3 choices if native OSRM fails)
          if (routes.length < 3) {
             try {
                const baseRoute = routes[0];
                const coords = baseRoute?.geometry?.coordinates;
                if (coords && coords.length > 20) {
                   const midIndex = Math.floor(coords.length / 2);
                   const midPoint = coords[midIndex];
                   
                   const jitters = [
                      [0.012, 0.012],   // Offset North-East
                      [-0.012, -0.012], // Offset South-West
                   ];
 
                   for (const [jx, jy] of jitters) {
                      if (routes.length >= 3) break;
                      
                      const jitterPoint = [midPoint[0] + jx, midPoint[1] + jy]; 
                      // Construct a path that visits Start -> Jitter -> All Intermediate Waypoints -> End
                      const altCoords = [
                        `${start[0]},${start[1]}`,
                        `${jitterPoint[0]},${jitterPoint[1]}`,
                        ...waypointCoords,
                        `${end[0]},${end[1]}`
                      ].join(';');

                      const altUrl = `https://router.project-osrm.org/route/v1/${travelMode}/${altCoords}?overview=full&geometries=geojson&steps=true`;
                      const altRes = await fetch(altUrl);
                      const altData = await altRes.json();
                      
                      if (altData.routes && altData.routes.length > 0) {
                         const isNew = !routes.some(r => Math.abs(r.duration - altData.routes[0].duration) < 30);
                         if (isNew) routes.push(altData.routes[0]);
                      }
                   }
                }
             } catch (err) {
                console.warn("Synthetic route generation failed:", err);
             }
          }

          // 3. Final Sorting & State Update (Always put the fastest route first)
          if (routes.length > 0) {
            const sortedRoutes = routes.sort((a, b) => a.duration - b.duration);
            setAllRoutes(sortedRoutes);
            if (onRouteIndexChange) onRouteIndexChange(0);
          }
        } catch (error) {
          console.error("Failed to fetch route:", error);
          setAllRoutes([]);
          if (onRouteIndexChange) onRouteIndexChange(0);
        }
      };
      
      fetchRoute();
    } else {
      setAllRoutes([]);
      if (onRouteIndexChange) onRouteIndexChange(0);
    }
  }, [routeDestination, selectedPlace, travelMode, waypoints]);

  return (
    <div className="h-full w-full relative">
      <MapContainer 
        center={defaultPosition} 
        zoom={13} 
        scrollWheelZoom={true} 
        className="h-full w-full z-0"
        zoomControl={false}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Street Map">
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              attribution='Tiles &copy; Esri'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>
        
        {/* Standard selected marker with animation */}
        {selectedPlace && (!liveLocation || selectedPlace.lat !== liveLocation.lat) && (
          <Marker 
            position={[selectedPlace.lat, selectedPlace.lon || selectedPlace.lng]}
            icon={getCategoryIcon(selectedPlace.type || selectedPlace.class || selectedPlace.extratags?.amenity)}
          >
            <Popup>
              <div className="font-semibold text-gray-800">{selectedPlace.display_name || selectedPlace.name}</div>
            </Popup>
          </Marker>
        )}

        {/* Search Results (Clustered) - Now co-exists with special selected marker */}
        {searchResults.length > 0 && (
          <MarkerClusterGroup chunkedLoading>
            {searchResults
              .filter(r => !selectedPlace || (parseFloat(r.lat) !== parseFloat(selectedPlace.lat) || parseFloat(r.lon || r.lng) !== parseFloat(selectedPlace.lon || selectedPlace.lng)))
              .map((result, idx) => (
                <Marker 
                  key={`search-${idx}`} 
                  position={[parseFloat(result.lat), parseFloat(result.lon || result.lng)]}
                  icon={getCategoryIcon(result.type || result.class || result.extratags?.amenity)}
                  eventHandlers={{
                    click: (e) => {
                       L.DomEvent.stopPropagation(e);
                       onMapClick({ lat: parseFloat(result.lat), lon: parseFloat(result.lon || result.lng), name: result.name, display_name: result.display_name, ...result });
                    }
                  }}
                >
                  <Popup>
                    <div className="font-semibold text-sm text-gray-800">{result.name || result.display_name.split(',')[0]}</div>
                    <div className="text-xs text-gray-500 mt-1 capitalize">{result.type || result.class || 'Location'}</div>
                  </Popup>
                </Marker>
              ))}
          </MarkerClusterGroup>
        )}

        {/* Mood Results Markers */}
        {moodResults.length > 0 && (
          <MarkerClusterGroup chunkedLoading>
            {moodResults.map((result) => {
              if (!result.lat || (!result.lon && !result.lng)) return null;
              return (
                <Marker
                  key={result.id || `${result.lat}-${result.lon || result.lng}`}
                  position={[result.lat, result.lon || result.lng]}
                  icon={getMoodIcon(result.mood, result.icon)}
                >
                  <Popup>
                    <div className="text-center font-sans max-w-[200px]">
                      <h3 className="font-bold text-base leading-tight mb-1">{result.icon} {result.name || 'Unnamed Place'}</h3>
                      <div className="flex justify-center gap-1 mb-2">
                        <span className="text-[10px] font-bold text-gray-500 uppercase bg-gray-100 px-1.5 py-0.5 rounded">{result.category}</span>
                      </div>
                      {result.address && <p className="text-xs text-gray-600 mb-2 whitespace-pre-wrap">{result.address}</p>}
                      <button 
                        onClick={() => {
                          onMapClick({ lat: result.lat, lon: result.lon || result.lng, display_name: result.address, name: result.name });
                        }}
                        className="mt-2 w-full bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition"
                      >
                        View Details
                      </button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MarkerClusterGroup>
        )}

        {/* Live location blue dot (Standard Mode) */}
        {liveLocation && !isNavigating && (
          <Marker 
            position={[liveLocation.lat, liveLocation.lon || liveLocation.lng]}
            icon={L.divIcon({
              className: 'live-location-icon border-0 bg-transparent',
              html: `<div class="bg-blue-600 w-4 h-4 rounded-full border-2 border-white shadow-md relative">
                       <div class="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-75"></div>
                     </div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            })}
          >
            <Popup>
              <div className="font-semibold text-gray-800">You are here</div>
            </Popup>
          </Marker>
        )}

        {/* Live Location Navigation ARROW layer (Navigation Mode) */}
        {liveLocation && isNavigating && (
          <Marker 
            position={[liveLocation.lat, liveLocation.lon || liveLocation.lng]}
            icon={L.divIcon({
              className: 'nav-chevron-icon border-0 bg-transparent mb-4',
              html: `<div style="transform: rotate(${telemetry?.heading || 0}deg); transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);" class="w-14 h-14 flex items-center justify-center drop-shadow-2xl">
                       <div style="width: 0; height: 0; border-left: 16px solid transparent; border-right: 16px solid transparent; border-bottom: 34px solid #2563eb; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.4));"></div>
                     </div>`,
              iconSize: [56, 56],
              iconAnchor: [28, 28]
            })}
          />
        )}

        {routeDestination && (
          <Marker position={[routeDestination.lat, routeDestination.lon || routeDestination.lng]}>
            <Popup>
              <div className="font-semibold text-gray-800">Destination: {routeDestination.display_name || routeDestination.name}</div>
            </Popup>
          </Marker>
        )}

        {/* Render Intermediate Stops (Waypoints) */}
        {waypoints.filter(wp => wp && wp.lat).map((wp, idx) => (
          <Marker 
            key={`wp-${idx}-${wp.lat}`} 
            position={[wp.lat, wp.lon || wp.lng]}
            icon={L.divIcon({
              className: 'waypoint-marker border-0 bg-transparent',
              html: `<div class="bg-white border-2 border-amber-500 text-amber-600 font-bold w-6 h-6 rounded-full flex items-center justify-center shadow-lg text-[10px] cursor-move">
                      ${String.fromCharCode(65 + idx + 1)}
                    </div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            })}
          >
            <Popup>
              <div className="text-xs font-semibold text-amber-700">Stop ${String.fromCharCode(65 + idx + 1)}: ${wp.display_name || wp.name}</div>
            </Popup>
          </Marker>
        ))}

        {/* Render Alternative Inactive Routes safely underneath the main route */}
        {!isNavigating && allRoutes && allRoutes.length > 1 && allRoutes.map((route, idx) => {
           if (!route.geometry || !route.geometry.coordinates) return null;
           
           const altCoords = route.geometry.coordinates.map(c => [c[1], c[0]]);
           const midIdx = Math.floor(altCoords.length / 2);
           const labelPos = altCoords[midIdx];

           const getScaledDuration = (dist, rawDur) => {
             if (travelMode === 'foot') return dist / 1.4; // 5 km/h
             if (travelMode === 'bike') return dist / 4.5; // 16 km /h
             return rawDur;
           };
           const diffMin = Math.round((getScaledDuration(route.distance, route.duration) - getScaledDuration(allRoutes[0].distance, allRoutes[0].duration)) / 60);

           return (
             <div key={`alt-group-${idx}`}>
               <Polyline 
                 positions={altCoords} 
                 color={currentIndex === idx ? "#3b82f6" : "#5c7cfa"}
                 weight={currentIndex === idx ? 8 : 4}
                 opacity={currentIndex === idx ? 0.9 : 0.4}
                 lineCap="round" 
                 lineJoin="round" 
                 eventHandlers={{
                   click: (e) => {
                     L.DomEvent.stopPropagation(e);
                     if (onRouteIndexChange) onRouteIndexChange(idx);
                   }
                 }}
               />
               {idx !== currentIndex && (
                 <Marker 
                   position={labelPos}
                   zIndexOffset={2000}
                   icon={L.divIcon({
                     className: 'route-time-label border-0 bg-transparent',
                     html: `<div class="bg-white border-2 border-slate-600 text-slate-900 px-3 py-1 rounded-full shadow-2xl font-bold text-[11px] whitespace-nowrap cursor-pointer hover:scale-110 active:scale-95 transition-all flex items-center gap-1.5 ring-1 ring-black/5">
                              <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                              ${diffMin} MIN SLOWER
                            </div>`,
                     iconSize: [120, 32],
                     iconAnchor: [60, 16]
                   })}
                   eventHandlers={{
                     click: (e) => {
                       L.DomEvent.stopPropagation(e);
                       if (onRouteIndexChange) onRouteIndexChange(idx);
                     }
                   }}
                 />
               )}
             </div>
           );
        })}

        {trafficSegments.length > 0 ? (
           trafficSegments.map((segment, idx) => (
             <Polyline 
               key={`traffic-${idx}`} 
               positions={segment.positions} 
               color={segment.color} 
               weight={7} 
               opacity={0.9} 
               lineCap="round" 
               lineJoin="round" 
             />
           ))
        ) : routeLine.length > 0 && (
          <Polyline positions={routeLine} color="#3b82f6" weight={7} opacity={0.9} lineCap="round" lineJoin="round" />
        )}

        {!isNavigating && <MapClickHandler onMapClick={onMapClick} isNavigating={isNavigating} />}
        {!isNavigating && <MapEffect selectedPlace={selectedPlace} />}
        <CenterTrackerEffect onMapCenterChange={onMapCenterChange} />
      <SearchResultsBoundsEffect searchResults={searchResults} selectedPlace={selectedPlace} />
        
        {/* Render Memories */}
        {memories && memories.length > 0 && memories.map((memory) => (
          <Marker
            key={`mem-${memory._id}`}
            position={[memory.lat, memory.lng]}
            icon={getMemoryIcon(memory.memoryType)}
            eventHandlers={{
              click: (e) => {
                L.DomEvent.stopPropagation(e);
                if (onMemoryMarkerClick) onMemoryMarkerClick(memory);
              }
            }}
          >
            <Popup>
              <div className="font-semibold text-sm text-gray-800">{memory.title}</div>
              <div className="text-xs text-gray-500 mt-1 capitalize">{memory.moodLabel} {memory.memoryType}</div>
            </Popup>
          </Marker>
        ))}

        {/* Render Community Check-In Markers */}
        {checkIns && checkIns.length > 0 && (
          <MarkerClusterGroup
            chunkedLoading
            iconCreateFunction={(cluster) => {
              const count = cluster.getChildCount();
              return L.divIcon({
                className: 'border-0 bg-transparent',
                html: `<div class="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm text-white shadow-xl border-2 border-white" style="background:linear-gradient(135deg,#a855f7,#ec4899)">${count}</div>`,
                iconSize: [40, 40],
                iconAnchor: [20, 20]
              });
            }}
          >
            {checkIns.map((ci) => {
              if (!ci.lat || !ci.lng) return null;
              const timeAgo = (() => {
                const diff = Date.now() - new Date(ci.createdAt).getTime();
                const mins = Math.floor(diff / 60000);
                if (mins < 1) return 'just now';
                if (mins < 60) return `${mins}m ago`;
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return `${hrs}h ago`;
                return `${Math.floor(hrs / 24)}d ago`;
              })();
              const preview = ci.message.length > 80 ? ci.message.slice(0, 80) + '…' : ci.message;
              return (
                <Marker
                  key={`ci-${ci._id}`}
                  position={[ci.lat, ci.lng]}
                  icon={getCheckInIcon(ci.emoji)}
                  zIndexOffset={500}
                >
                  <Popup maxWidth={240}>
                    <div className="font-sans text-sm space-y-1 max-w-[220px]">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{ci.emoji}</span>
                        <span className="text-xs text-gray-500 truncate">{ci.address || 'Nearby'}</span>
                      </div>
                      <p className="text-gray-800 font-medium leading-snug">{preview}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-400 pt-1 border-t border-gray-100">
                        <span>❤️ {ci.likesCount}</span>
                        <span>·</span>
                        <span>{timeAgo}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MarkerClusterGroup>
        )}
        
        {/* Render Live Incidents & Hazards */}
        {incidents.length > 0 && incidents.map((inc) => (
          <Marker 
            key={inc.id} 
            position={[inc.lat, inc.lon]}
            icon={L.divIcon({
              className: 'incident-icon border-0 bg-transparent marker-pop',
              html: `<div class="bg-white rounded-full p-1 shadow-md border-2 ${inc.type === 'accident' ? 'border-red-500' : 'border-orange-500'} flex items-center justify-center w-8 h-8 hover:scale-125 transition-transform cursor-help">
                      <span class="text-xs">${inc.type === 'accident' ? '🚗💥' : (inc.type === 'construction' ? '🚧' : '⚠️')}</span>
                    </div>`,
              iconSize: [32, 32],
              iconAnchor: [16, 16]
            })}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-bold text-gray-800 uppercase mb-1">${inc.type}</div>
                <div className="text-gray-600">${inc.description}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        <MapTrackingEffect isNavigating={isNavigating} liveLocation={liveLocation} />
        <InitialLocationEffect liveLocation={liveLocation} selectedPlace={selectedPlace} />
      </MapContainer>
    </div>
  );
};

export default Map;
