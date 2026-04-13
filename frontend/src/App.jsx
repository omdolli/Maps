import { useState, useEffect, useRef, useCallback } from 'react';
import { FiMoon, FiSun, FiNavigation, FiSearch, FiCrosshair, FiVolume2, FiVolumeX } from 'react-icons/fi';
import Map from './components/Map';
import Sidebar from './components/Sidebar';
import MoodPicker from './components/MoodPicker';
import CheckInModal from './components/CheckInModal';
import { getMemories, getMoodRecommendations, getCheckIns, addCheckIn, toggleLike, deleteCheckIn } from './services/api';
import './App.css';

function App() {
  const [userLocation, setUserLocation] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [route, setRoute] = useState(null);
  const [travelMode, setTravelMode] = useState('driving');
  const [routeDetails, setRouteDetails] = useState(null);
  const [placesRefresh, setPlacesRefresh] = useState(0);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchResults, setSearchResults] = useState([]);
  const [telemetry, setTelemetry] = useState({ speed: 0, heading: 0 });
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [lastSpoken, setLastSpoken] = useState("");
  const [waypoints, setWaypoints] = useState([]);
  const [hasPrompted, setHasPrompted] = useState(
    () => localStorage.getItem('maps_location_prompt_v2') === 'true'
  );
  const [activeRouteIndex, setActiveRouteIndex] = useState(0);
  const [lastSpokeTime, setLastSpokeTime] = useState(0);
  const [memories, setMemories] = useState([]);
  const [moodResults, setMoodResults] = useState([]);
  const [activeMood, setActiveMood] = useState(null);
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodError, setMoodError] = useState(null);
  const [mapCenter, setMapCenter] = useState({ lat: 51.505, lng: -0.09 });

  // ── Community Feed (Check-Ins) State ──────────────────────────────────────
  const [checkIns, setCheckIns] = useState([]);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInLocation, setCheckInLocation] = useState(null);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkInError, setCheckInError] = useState(null);
  const [checkInSuccessToast, setCheckInSuccessToast] = useState(false);
  const showCheckInModalRef = useRef(false);
  const mapCenterRef = useRef({ lat: 51.505, lng: -0.09 });
  
  useEffect(() => {
    getMemories().then(data => setMemories(data || [])).catch(console.error);
  }, [placesRefresh]);

  // Keep modal ref in sync (so polling can check without stale closure)
  useEffect(() => {
    showCheckInModalRef.current = showCheckInModal;
  }, [showCheckInModal]);

  // Keep mapCenter ref in sync
  useEffect(() => {
    mapCenterRef.current = mapCenter;
  }, [mapCenter]);

  // Fetch check-ins silently (no error toast for background polls)
  const fetchCheckIns = useCallback(async () => {
    if (showCheckInModalRef.current) return; // Never interrupt open form
    try {
      const { lat, lng } = mapCenterRef.current;
      if (!lat || !lng) return;
      const results = await getCheckIns(lat, lng, 10000);
      setCheckIns(results || []);
    } catch {
      // Silently ignore background poll failures
    }
  }, []);

  // Initial fetch + 30s polling
  useEffect(() => {
    fetchCheckIns();
    const interval = setInterval(fetchCheckIns, 30000);
    return () => clearInterval(interval);
  }, [fetchCheckIns]);

  const handleCheckInSubmit = async (formData) => {
    setCheckInLoading(true);
    setCheckInError(null);
    try {
      await addCheckIn(formData);
      setShowCheckInModal(false);
      setCheckInLocation(null);
      await fetchCheckIns(); // Immediate refresh
      setCheckInSuccessToast(true);
      setTimeout(() => setCheckInSuccessToast(false), 3000);
    } catch (err) {
      setCheckInError(err?.response?.data?.message || 'Failed to check in. Try again.');
    } finally {
      setCheckInLoading(false);
    }
  };

  const handleToggleLike = async (checkInId) => {
    // Optimistic update
    setCheckIns(prev => prev.map(c =>
      c._id === checkInId
        ? { ...c, likesCount: c.likedByMe ? c.likesCount - 1 : c.likesCount + 1, likedByMe: !c.likedByMe }
        : c
    ));
    try {
      const result = await toggleLike(checkInId);
      // Reconcile with server truth
      setCheckIns(prev => prev.map(c =>
        c._id === checkInId ? { ...c, likesCount: result.likesCount, likedByMe: result.likedByMe } : c
      ));
    } catch {
      // Revert optimistic on failure
      setCheckIns(prev => prev.map(c =>
        c._id === checkInId
          ? { ...c, likesCount: c.likedByMe ? c.likesCount + 1 : c.likesCount - 1, likedByMe: !c.likedByMe }
          : c
      ));
    }
  };

  const handleDeleteCheckIn = async (checkInId) => {
    // Optimistic remove
    setCheckIns(prev => prev.filter(c => c._id !== checkInId));
    try {
      await deleteCheckIn(checkInId);
    } catch {
      // Restore on failure
      await fetchCheckIns();
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('maps_dark_mode');
    if (saved) setIsDarkMode(JSON.parse(saved));
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('maps_dark_mode', JSON.stringify(next));
      if (next) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      return next;
    });
  };

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  const clearMoodResults = () => {
    setMoodResults([]);
    setActiveMood(null);
    setMoodError(null);
  };

  const handleMoodSelect = async (mood) => {
    setActiveMood(mood);
    setMoodLoading(true);
    setMoodError(null);
    
    const lat = userLocation?.lat || mapCenter.lat;
    const lng = userLocation?.lon || userLocation?.lng || mapCenter.lng;
    
    try {
      const results = await getMoodRecommendations(mood, lat, lng);
      setMoodResults(results);
      setIsSidebarOpen(true);
    } catch (err) {
      setMoodError("Could not find places. Try again.");
      setMoodResults([]);
    } finally {
      setMoodLoading(false);
    }
  };
 
  // Handle URL Sharing (Phase 2)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lat = params.get('lat');
    const lng = params.get('lng');
    const zoom = params.get('zoom');
 
    if (lat && lng) {
      const sharedPlace = {
        lat: parseFloat(lat),
        lon: parseFloat(lng),
        display_name: "Shared Location",
        name: "Shared Location",
        isShared: true,
        zoom: zoom ? parseInt(zoom) : 14
      };
      setSelectedPlace(sharedPlace);
    }
  }, []);

  const requestUserLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lon: pos.coords.longitude, name: "Your Location", display_name: "Your Location" };
          setUserLocation(loc);
        },
        (err) => console.log('Geolocation permission denied or failed'),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    }
  };

  // Real-time hardware telemetry engine for Navigation Mode
  useEffect(() => {
    let watchId;
    if (isNavigating && "geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            name: "Your Location",
            display_name: "Your Location"
          });
          setTelemetry({
            speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0, // m/s to km/h
            heading: pos.coords.heading || 0
          });
        },
        (err) => console.log('Live tracking lost:', err),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
      );
    } else {
      setTelemetry({ speed: 0, heading: 0 }); // Reset when exiting navigation
    }
    
    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [isNavigating]);

  const getNextInstruction = () => {
    if (!routeDetails || !routeDetails.steps || routeDetails.steps.length === 0) return { type: 'Head', text: 'onto the route' };
    const step = routeDetails.steps[0];
    const maneuver = step.maneuver || {};
    const type = maneuver.type || 'Head';
    const modifier = maneuver.modifier ? maneuver.modifier.replace(/-/g, ' ') : '';
    const text = `${modifier ? modifier + ' ' : ''}onto ${step.name || 'unnamed road'}`;
    return { type: type.replace(/-/g, ' '), text };
  };

  // Web Speech Implementation with Phase 3 Debounce
  useEffect(() => {
    if (isNavigating && voiceEnabled && routeDetails?.steps?.length > 0) {
      const instruction = getNextInstruction();
      const sentence = `${instruction.type} ${instruction.text}`;
      const now = Date.now();
      
      // Debounce: Only speak if instruction changed OR 10 seconds passed since last speech
      const isNewInstruction = lastSpoken !== sentence;
      const isCooldownOver = (now - lastSpokeTime > 10000);

      if ((isNewInstruction || isCooldownOver) && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
        setLastSpoken(sentence);
        setLastSpokeTime(now);
      }
    }
  }, [isNavigating, routeDetails, voiceEnabled, lastSpoken, lastSpokeTime]);

  const handlePlaceSelect = (place) => {
    setSelectedPlace(place);
  };

  const handleRouteRequest = (destination, mode = 'driving', startLoc = null) => {
    setRoute(destination);
    setTravelMode(mode);
    if (startLoc) {
      setSelectedPlace(startLoc);
    }
  };

  const triggerPlacesRefresh = () => {
    setPlacesRefresh(prev => prev + 1);
  };

  const handleOpenCheckIn = (location) => {
    setCheckInLocation(location);
    setCheckInError(null);
    setShowCheckInModal(true);
  };

  return (
    <div className={`h-screen w-full relative overflow-hidden bg-gray-50 dark:bg-gray-900 ${isDarkMode ? 'dark' : ''}`}>
      {/* Dark Mode Toggle */}
      <button 
        onClick={toggleDarkMode}
        title="Toggle Dark Mode"
        className="absolute bottom-[90px] right-[10px] z-[1000] bg-white dark:bg-gray-800 p-3 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
      >
        {isDarkMode ? <FiSun size={20} /> : <FiMoon size={20} />}
      </button>

      {/* Main Map Area takes full space */}
      <div className="absolute inset-0 z-0">
        <Map 
          selectedPlace={selectedPlace} 
          searchResults={searchResults}
          routeDestination={route}
          travelMode={travelMode}
          liveLocation={userLocation}
          telemetry={telemetry}
          isNavigating={isNavigating}
          memories={memories}
          moodResults={moodResults}
          checkIns={checkIns}
          onMapCenterChange={setMapCenter}
          onMemoryMarkerClick={(memory) => {
            // Re-use handlePlaceSelect but append memory flag maybe? Or just select it.
            handlePlaceSelect({ ...memory, isMemory: true, display_name: memory.address || memory.name });
            if (!isSidebarOpen) setIsSidebarOpen(true);
          }}
          onMapClick={(place) => {
            // Guardrail: If we are navigating OR just previewing a route, map clicks shouldn't move the starting point.
            // This prevents the "route dislocation" bug the user reported.
            if (isNavigating || route) return; 
            handlePlaceSelect(place);
            triggerPlacesRefresh();
          }}
          onRouteUpdate={setRouteDetails}
          activeRouteIndex={activeRouteIndex}
          onRouteIndexChange={setActiveRouteIndex}
          waypoints={waypoints}
          onRequestLocation={requestUserLocation}
          onRequestReroute={(liveLoc) => {
            if ('speechSynthesis' in window) {
              const u = new SpeechSynthesisUtterance("Rerouting, generating new travel path.");
              u.rate = 0.95;
              window.speechSynthesis.speak(u);
            }
            handlePlaceSelect({ ...liveLoc, display_name: "Your Location" });
          }}
        />
      </div>

      {/* Sidebar floats on top. Handles its own responsiveness */}
      {!isNavigating && isSidebarOpen && (
        <Sidebar 
          selectedPlace={selectedPlace}
          onPlaceSelect={handlePlaceSelect} 
          onRouteRequest={handleRouteRequest}
          placesRefresh={placesRefresh}
          triggerPlacesRefresh={triggerPlacesRefresh}
          routeDetails={routeDetails}
          userLocation={userLocation}
          searchResults={searchResults}
          setSearchResults={setSearchResults}
          memories={memories}
          moodResults={moodResults}
          activeMood={activeMood}
          clearMoodResults={clearMoodResults}
          onStartNavigation={() => setIsNavigating(true)}
          onHideSidebar={() => setIsSidebarOpen(false)}
          activeRouteIndex={activeRouteIndex}
          onRouteIndexChange={setActiveRouteIndex}
          waypoints={waypoints}
          onAddWaypoint={() => setWaypoints([...waypoints, null])}
          onRemoveWaypoint={(idx) => setWaypoints(waypoints.filter((_, i) => i !== idx))}
          onUpdateWaypoint={(idx, val) => {
            setWaypoints(prev => {
              const newWps = [...prev];
              newWps[idx] = val;
              return newWps;
            });
          }}
          onRequestLocation={() => {
            localStorage.setItem('maps_location_prompt_v2', 'true');
            setHasPrompted(true);
            requestUserLocation();
          }}
          hasPrompted={hasPrompted}
          checkIns={checkIns}
          onCheckIn={handleOpenCheckIn}
          onToggleLike={handleToggleLike}
          onDeleteCheckIn={handleDeleteCheckIn}
          onRefreshFeed={fetchCheckIns}
          mapCenter={mapCenter}
        />
      )}

      {/* Button to restore Sidebar if hidden */}
      {!isNavigating && !isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="absolute top-4 left-4 z-[1000] bg-white dark:bg-gray-800 p-4 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 text-blue-600 dark:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
          title="Open Search"
        >
          <FiSearch size={24} />
        </button>
      )}

      {!isNavigating && (
        <MoodPicker 
           activeMood={activeMood} 
           onMoodSelect={handleMoodSelect} 
           moodLoading={moodLoading} 
           moodError={moodError} 
           clearMoodResults={clearMoodResults} 
        />
      )}

      {/* Check-In Modal */}
      {showCheckInModal && checkInLocation && (
        <CheckInModal
          location={checkInLocation}
          onSubmit={handleCheckInSubmit}
          onCancel={() => { setShowCheckInModal(false); setCheckInError(null); }}
          isLoading={checkInLoading}
          error={checkInError}
        />
      )}

      {/* Success Toast */}
      {checkInSuccessToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[3000] bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl font-bold text-sm flex items-center gap-2 animate-fade-in-up">
          <span>🎉</span> Checked in successfully!
        </div>
      )}

      {/* Navigation Mode Overlays */}
      {!userLocation && !hasPrompted && (
         <div className="absolute inset-0 bg-black/60 z-[2000] flex items-center justify-center p-4 backdrop-blur-sm transition-all duration-300">
           <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] max-w-sm w-full text-center border border-gray-100 dark:border-gray-700 animate-fade-in-up">
             <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <FiCrosshair size={40} />
             </div>
             <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-3">Enable Live Location</h2>
             <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
                To search for nearby places and access live navigation, this app requires your location.
             </p>
             <div className="flex gap-4">
               <button 
                 onClick={() => {
                   localStorage.setItem('maps_location_prompt_v2', 'true');
                   setHasPrompted(true);
                 }}
                 className="flex-1 py-3.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold transition"
               >
                 Later
               </button>
               <button 
                 onClick={() => {
                   localStorage.setItem('maps_location_prompt_v2', 'true');
                   setHasPrompted(true);
                   requestUserLocation();
                 }}
                 className="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition shadow-lg shadow-blue-500/30"
               >
                 Allow
               </button>
             </div>
           </div>
         </div>
      )}

      {isNavigating && routeDetails && (
        <>
          {/* Live Speedometer (Google Maps Style) */}
          <div className="absolute bottom-32 left-4 md:bottom-[100px] md:left-8 bg-white dark:bg-gray-800 w-[72px] h-[72px] rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.25)] flex flex-col items-center justify-center z-[1000] border-[5px] border-gray-50 dark:border-gray-700 animate-fade-in-up">
            <span className="text-2xl font-black text-gray-800 dark:text-white leading-none tracking-tighter mt-1">
              {telemetry.speed}
            </span>
            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest leading-none mt-1">
              km/h
            </span>
          </div>

          {/* Top Panel: Next Instruction & Voice Toggle */}
          <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-green-600 text-white p-4 rounded-2xl shadow-2xl z-[1000] w-11/12 md:w-[400px] flex flex-col items-center justify-center text-center opacity-95 relative transition-all duration-300 border border-green-500">
            <button 
              className="absolute top-1/2 -translate-y-1/2 right-4 bg-green-700/50 hover:bg-green-700 p-2.5 rounded-full transition shadow-inner"
              onClick={() => {
                const newState = !voiceEnabled;
                setVoiceEnabled(newState);
                if (newState && 'speechSynthesis' in window) {
                   const u = new SpeechSynthesisUtterance("Voice guidance enabled");
                   u.rate = 0.95;
                   window.speechSynthesis.speak(u);
                } else if ('speechSynthesis' in window) {
                   window.speechSynthesis.cancel();
                }
              }}
              title={voiceEnabled ? "Mute Voice Navigation" : "Enable Voice Navigation"}
            >
              {voiceEnabled ? <FiVolume2 size={18} /> : <FiVolumeX size={18} />}
            </button>
            <h2 className="text-2xl font-bold flex items-center justify-center gap-3 capitalize drop-shadow-sm px-8 pr-10">
              <FiNavigation className="animate-pulse shrink-0" /> {getNextInstruction().type}
            </h2>
            <p className="text-green-100 font-semibold text-sm mt-1 drop-shadow-sm truncate max-w-[85%] mx-auto">
               {getNextInstruction().text}
            </p>
          </div>

          {/* Bottom Panel: Stats and Exit */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white dark:bg-gray-800 p-2 pl-6 rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.3)] z-[1000] flex items-center gap-6 border border-gray-100 dark:border-gray-700">
             <div className="text-center flex gap-4 items-center">
                <div className="text-2xl font-extrabold text-green-600 dark:text-green-500">{Math.round(routeDetails.duration / 60)} min</div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{(routeDetails.distance / 1000).toFixed(1)} km</div>
             </div>
             <button 
               onClick={() => {
                 setIsNavigating(false);
                 setRoute(null);
               }} 
               className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-full transition shadow-md"
             >
               Exit
             </button>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
