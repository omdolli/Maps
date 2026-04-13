import React, { useState, useEffect } from "react";
import SearchBar from "./SearchBar";
import {
  searchOSM,
  getSavedPlaces,
  savePlace,
  deletePlace,
  getOSMDetails,
  addMemory,
  updateMemory,
  deleteMemory,
} from "../services/api";
import {
  FiMapPin,
  FiNavigation,
  FiBookmark,
  FiTrash2,
  FiClock,
  FiCrosshair,
  FiChevronLeft,
  FiChevronDown,
  FiSearch,
  FiCopy,
  FiCheck,
  FiBook,
  FiImage,
  FiEdit2,
} from "react-icons/fi";

const semanticDictionary = {
  "laptop service": "[shop=computer]",
  "laptop repair": "[shop=computer]",
  "computer repair": "[shop=computer]",
  "mobile repair": "[shop=mobile_phone]",
  "electronics": "[shop=electronics]",
  "coffee": "[amenity=cafe]",
  "tea": "[amenity=cafe]",
  "drinks": "[amenity=bar]",
  "pub": "[amenity=pub]",
  "fast food": "[amenity=fast_food]",
  "dinner": "[amenity=restaurant]",
  "lunch": "[amenity=restaurant]",
  "breakfast": "[amenity=restaurant]",
  "restaurant": "[amenity=restaurant]",
  "restaurants": "[amenity=restaurant]",
  "hotel": "[tourism=hotel]",
  "hotels": "[tourism=hotel]",
  "cafe": "[amenity=cafe]",
  "cafes": "[amenity=cafe]",
  "groceries": "[shop=supermarket]",
  "supermarket": "[shop=supermarket]",
  "mall": "[shop=mall]",
  "malls": "[shop=mall]",
  "shopping": "[shop=mall]",
  "gym": "[leisure=fitness_centre]",
  "fitness": "[leisure=fitness_centre]",
  "medicine": "[amenity=pharmacy]",
  "pharmacy": "[amenity=pharmacy]",
  "doctor": "[amenity=clinic]",
  "hospital": "[amenity=hospital]",
  "hospitals": "[amenity=hospital]",
  "train": "[railway=station]",
  "bus": "[highway=bus_stop]",
  "airport": "[aeroway=aerodrome]",
  "cash": "[amenity=atm]",
  "atm": "[amenity=atm]",
  "bank": "[amenity=bank]",
  "temple": "[amenity=place_of_worship]",
  "temples": "[amenity=place_of_worship]"
};

const translateQuery = (q) => {
  if (!q) return q;
  const lowerQ = q.toLowerCase().trim();
  return semanticDictionary[lowerQ] || q;
};

const Sidebar = ({
  selectedPlace,
  onPlaceSelect,
  onRouteRequest,
  placesRefresh,
  routeDetails,
  userLocation,
  onStartNavigation,
  onHideSidebar,
  onRequestLocation,
  hasPrompted,
  searchResults,
  setSearchResults,
  waypoints = [],
  onAddWaypoint,
  onRemoveWaypoint,
  onUpdateWaypoint,
  activeRouteIndex,
  onRouteIndexChange,
  memories = [],
  triggerPlacesRefresh,
  moodResults = [],
  activeMood,
  clearMoodResults,
  // Community Feed
  checkIns = [],
  onCheckIn,
  onToggleLike,
  onDeleteCheckIn,
  onRefreshFeed,
  mapCenter,
}) => {
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState("explore");
  const [selectedResult, setSelectedResult] = useState(null);
  const [placeImage, setPlaceImage] = useState(null);
  const [directionsMode, setDirectionsMode] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customStartLoc, setCustomStartLoc] = useState(null);
  const [customEnd, setCustomEnd] = useState("");
  const [customEndLoc, setCustomEndLoc] = useState(null);
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [endSuggestions, setEndSuggestions] = useState([]);
  const [travelMode, setTravelMode] = useState("driving");
  const [showFromDropdown, setShowFromDropdown] = useState(false);
  const [showEndDropdown, setShowEndDropdown] = useState(false);
  const [activeWaypointIndex, setActiveWaypointIndex] = useState(null);
  const [waypointSuggestions, setWaypointSuggestions] = useState([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [lastQuery, setLastQuery] = useState("");
  const [showCopied, setShowCopied] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Other");
  const [favFilter, setFavFilter] = useState("All");
  const [osmDetails, setOsmDetails] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isPlacesLoading, setIsPlacesLoading] = useState(false);

  // Memories State
  const [showMemoryForm, setShowMemoryForm] = useState(false);
  const [memoryFormData, setMemoryFormData] = useState({
    title: "", date: new Date().toISOString().split("T")[0], memoryType: "First Visit", moodLabel: "Happy", photo: "", note: ""
  });
  const [memorySort, setMemorySort] = useState("Newest First");
  const [memoryFilter, setMemoryFilter] = useState("All");
  const [editingMemoryId, setEditingMemoryId] = useState(null);
  const [isSubmittingMemory, setIsSubmittingMemory] = useState(false);
  const [memoryError, setMemoryError] = useState("");

  // Feed (Check-Ins) State
  const [deletingCheckInId, setDeletingCheckInId] = useState(null); // for delete confirm UI
  const [feedLoading, setFeedLoading] = useState(false);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMemoryError("Photo must be under 2MB");
      return;
    }
    setMemoryError("");
    const reader = new FileReader();
    reader.onloadend = () => {
      setMemoryFormData(prev => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMemory = async () => {
    if (!memoryFormData.title.trim()) { setMemoryError("Title is required"); return; }
    setIsSubmittingMemory(true);
    setMemoryError("");
    try {
      if (editingMemoryId) {
        await updateMemory(editingMemoryId, memoryFormData);
      } else {
        await addMemory({
          ...memoryFormData,
          lat: selectedResult.lat,
          lng: selectedResult.lon || selectedResult.lng,
          address: selectedResult.display_name
        });
      }
      setShowMemoryForm(false);
      setEditingMemoryId(null);
      if (triggerPlacesRefresh) triggerPlacesRefresh();
      setActiveTab("memories");
    } catch (err) {
      setMemoryError("Failed to save memory.");
    } finally {
      setIsSubmittingMemory(false);
    }
  };

  const handleEditMemory = (memory) => {
    setEditingMemoryId(memory._id);
    setMemoryFormData({
      title: memory.title,
      date: memory.date ? memory.date.split("T")[0] : new Date().toISOString().split("T")[0],
      memoryType: memory.memoryType,
      moodLabel: memory.moodLabel,
      photo: memory.photo || "",
      note: memory.note || ""
    });
    setShowMemoryForm(true);
  };

  const handleDeleteMemory = async (id) => {
    if(!window.confirm("Delete this memory?")) return;
    try {
      await deleteMemory(id);
      if (triggerPlacesRefresh) triggerPlacesRefresh();
    } catch(err) {}
  };


  useEffect(() => {
    if (selectedPlace) {
      setSelectedResult(selectedPlace);
      setActiveTab("explore");
    }
  }, [selectedPlace]);

  useEffect(() => {
    if (!customStart.trim() || customStart === 'Your Location') {
      setStartSuggestions([]);
    } else {
      const timer = setTimeout(async () => {
        try {
          const reqLat = userLocation?.lat ?? null;
          const reqLon = userLocation?.lon ?? null;
          const results = await searchOSM(translateQuery(customStart), reqLat, reqLon, false);
          setStartSuggestions(results);
        } catch (err) { console.error(err); }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [customStart, userLocation]);

  useEffect(() => {
    if (!customEnd.trim() || customEnd === 'Your Location' || customEnd === selectedResult?.name) {
      setEndSuggestions([]);
    } else {
      const timer = setTimeout(async () => {
        try {
          const reqLat = userLocation?.lat ?? null;
          const reqLon = userLocation?.lon ?? null;
          const results = await searchOSM(translateQuery(customEnd), reqLat, reqLon, false);
          setEndSuggestions(results);
        } catch (err) { console.error(err); }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [customEnd, userLocation, selectedResult]);

  useEffect(() => {
    if (selectedResult) {
      setPlaceImage(null); // Show skeleton/loading state while fetching
      const fetchImage = async () => {
        const categoryImages = {
          hotel:
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          restaurant:
            "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          hospital:
            "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          place_of_worship:
            "https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          fuel: "https://images.unsplash.com/photo-1572044162444-ad60f128bdea?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          bank: "https://images.unsplash.com/photo-1501167733271-e4f1845bb004?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          park: "https://images.unsplash.com/photo-1506509420015-fa0c70d4dc44?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          school:
            "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          cafe: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          supermarket:
            "https://images.unsplash.com/photo-1578916171728-46686eac8d58?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          default:
            "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        };

        let type =
          selectedResult.type ||
          selectedResult.extratags?.amenity ||
          selectedResult.extratags?.tourism ||
          "default";
        if (!categoryImages[type]) type = "default";

        try {
          const query =
            selectedResult.name || selectedResult.display_name.split(",")[0];
          const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&piprop=original&titles=${encodeURIComponent(query)}&origin=*`;
          const res = await fetch(wikiUrl);
          const data = await res.json();
          const pages = data.query?.pages;
          if (pages) {
            const pageId = Object.keys(pages)[0];
            if (pageId !== "-1" && pages[pageId].original) {
              setPlaceImage(pages[pageId].original.source);
              return;
            }
          }
          setPlaceImage(categoryImages[type]);
        } catch (e) {
          setPlaceImage(categoryImages[type]);
        }
      };
      fetchImage();
    }
  }, [selectedResult]);
 
  useEffect(() => {
    if (selectedResult && selectedResult.osm_id && selectedResult.osm_type) {
      const fetchDetails = async () => {
        setIsDetailLoading(true);
        try {
          const details = await getOSMDetails(selectedResult.osm_id, selectedResult.osm_type);
          setOsmDetails(details);
        } catch (err) {
          console.error("Failed to fetch OSM details:", err);
          setOsmDetails(null);
        } finally {
          setIsDetailLoading(false);
        }
      };
      fetchDetails();
    } else {
      setOsmDetails(null);
    }
  }, [selectedResult]);

  useEffect(() => {
    fetchSavedPlaces();
  }, [placesRefresh]);

  const fetchSavedPlaces = async () => {
    setIsPlacesLoading(true);
    try {
      const places = await getSavedPlaces();
      setSavedPlaces(places);
    } catch (err) {
      console.error("Failed to load saved places:", err);
    } finally {
      setIsPlacesLoading(false);
    }
  };

  const handleSearch = async (query, resultObject = null) => {
    setLastQuery(query);
    // If a full result object was passed (from autocomplete), use it directly
    if (resultObject) {
      setSelectedResult(resultObject);
      setDirectionsMode(false);
      const placeData = {
        lat: parseFloat(resultObject.lat),
        lon: parseFloat(resultObject.lon || resultObject.lng),
        name: resultObject.display_name,
        ...resultObject,
      };
      onPlaceSelect(placeData);
      // setSearchResults([resultObject]); // REMOVED: Keep existing search results visible for context
      setIsSearching(false);
      return;
    }

    // Otherwise, perform a full search
    setIsSearching(true);
    setActiveTab("search");
    setDirectionsMode(false);

    let lat = userLocation ? userLocation.lat : null;
    let lon = userLocation ? userLocation.lon : null;

    if (lat === null && navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } catch (e) {
        console.warn("Could not fetch location for search bias.");
      }
    }

    try {
      const lowerQ = query.toLowerCase().trim();
      const isNearMe = lowerQ.includes("near me") || lowerQ.includes("near here");
      
      const translated = isNearMe ? translateQuery(lowerQ.replace(/near (me|here)/g, "").trim()) : translateQuery(query);
      
      // Intent mapping: If query specifies a specific location ("in Delhi", "around Hubli"), do NOT strict bound.
      // But if it's "near me", we DO want to strict bound.
      const hasSpecificLocationIntent = (lowerQ.includes(" in ") || lowerQ.includes(" near ") || lowerQ.includes(" at ") || lowerQ.includes(" around ")) && !isNearMe;
      const isSemantic = isNearMe || (translated.startsWith("[") || semanticDictionary[lowerQ]) && !hasSpecificLocationIntent;
      
      const results = await searchOSM(translated, lat, lon, !!(isSemantic && userLocation));
      setSearchResults(results);
      setSelectedResult(null); // Reset detail view
      onPlaceSelect(null); // Clear map marker from previous viewing
    } catch (error) {
      console.error("Search failed:", error);
      alert("Search failed. Please check network or OSM rate limits.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPlace = (place) => {
    setSelectedResult(place);
    setDirectionsMode(false);
    const placeData = {
      lat: parseFloat(place.lat),
      lon: parseFloat(place.lon),
      name: place.display_name,
      ...place,
    };
    onPlaceSelect(placeData);
    onRouteRequest(null); // Clear routing when selecting a new place
  };

  const handleSavePlace = async (place) => {
    const data = {
      name: place.name || place.display_name.split(",")[0],
      address: place.display_name,
      lat: parseFloat(place.lat),
      lng: parseFloat(place.lon || place.lng),
      category: selectedCategory,
      osm_id: place.osm_id,
      osm_type: place.osm_type
    };
    try {
      await savePlace(data);
      alert(`${data.name} saved as ${selectedCategory}!`);
      fetchSavedPlaces();
    } catch (err) {
      alert("Failed to save place.");
    }
  };

  const handleDeletePlace = async (id) => {
    try {
      await deletePlace(id);
      fetchSavedPlaces();
      alert("Place deleted.");
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const handleUseMyLocation = () => {
    if (userLocation) {
      setCustomStart("Your Location");
      navigateFromLocation(userLocation);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            name: "Your Location",
          };
          setCustomStart("Your Location");
          navigateFromLocation(loc);
        },
        (err) => {
          alert("Could not determine your location automatically.");
        },
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const handleDirectionsClick = () => {
    setDirectionsMode(true);
    setCustomStart("Your Location");
    setCustomStartLoc(userLocation);
    const destName = selectedResult?.name || selectedResult?.display_name?.split(',')[0] || "";
    setCustomEnd(destName);
    setCustomEndLoc(selectedResult ? { lat: selectedResult.lat, lon: selectedResult.lon || selectedResult.lng, name: destName } : null);
  };

  const handleModeChange = (mode) => {
    setTravelMode(mode);
    if (selectedResult) {
      onRouteRequest(selectedResult, mode);
    }
  };

  const navigateFromLocation = (startLoc, name = "Your Location") => {
    // Only set the UI state, don't execute routing yet
    setCustomStartLoc({ lat: startLoc.lat, lon: startLoc.lon || startLoc.lng, name });
  };

  const handleCalculateRoute = async () => {
    setIsCalculating(true);

    try {
      // 0. Resolve End Location
      let finalDest = null;
      
      if (customEndLoc && customEndLoc.name === customEnd) {
        finalDest = customEndLoc;
      } else if (customEnd && customEnd !== "") {
        const endResults = await searchOSM(translateQuery(customEnd), userLocation?.lat, userLocation?.lon, false);
        if (endResults.length > 0) {
          finalDest = {
            lat: parseFloat(endResults[0].lat),
            lon: parseFloat(endResults[0].lon),
            name: endResults[0].name || endResults[0].display_name.split(',')[0],
            display_name: endResults[0].display_name
          };
          setCustomEndLoc(finalDest); // Store it
        } else {
           alert("Could not find destination. Try being more specific.");
           setIsCalculating(false);
           return;
        }
      }

      if (!finalDest) {
         alert("Please enter a valid destination.");
         setIsCalculating(false);
         return;
      }

      // 1. Resolve Start Location
      let startPoint = userLocation;
      if (customStartLoc && customStartLoc.name === customStart) {
        startPoint = customStartLoc;
      } else if (customStart !== "Your Location" && customStart.trim() !== "") {
        const startResults = await searchOSM(translateQuery(customStart), userLocation?.lat, userLocation?.lon, false);
        if (startResults.length > 0) {
          startPoint = {
            lat: parseFloat(startResults[0].lat),
            lon: parseFloat(startResults[0].lon),
            name: startResults[0].name || startResults[0].display_name.split(',')[0]
          };
          setCustomStartLoc(startPoint); // Store it
        } else {
          alert("Could not resolve your starting location.");
          setIsCalculating(false);
          return;
        }
      } else if (customStart === "Your Location" && !userLocation) {
        alert("Please enable location first or type a starting point.");
        setIsCalculating(false);
        return;
      }

      // 2. Resolve Unresolved Waypoints
      const resolvedWaypoints = await Promise.all(
        waypoints.map(async (wp) => {
          if (wp && wp.lat) return wp;
          if (wp && wp.display_name && wp.display_name.trim() !== "") {
            const results = await searchOSM(translateQuery(wp.display_name), userLocation?.lat, userLocation?.lon, false);
            if (results.length > 0) {
              return {
                ...results[0],
                lat: parseFloat(results[0].lat),
                lon: parseFloat(results[0].lon),
                display_name: results[0].display_name
              };
            }
          }
          return null;
        })
      );
      
      // Update waypoints in parent state so Map.jsx sees them
      resolvedWaypoints.forEach((wp, idx) => {
         if (wp) onUpdateWaypoint(idx, wp);
      });

      // 3. Trigger Route Request
      const destination = {
        lat: finalDest.lat,
        lon: finalDest.lon || finalDest.lng,
        name: finalDest.name || finalDest.display_name
      };
      onRouteRequest(destination, travelMode, startPoint);
    } catch (err) {
      console.error("Routing resolution failed:", err);
      alert("Unable to calculate route. The geocoding service may be temporarily unavailable.");
    } finally {
      setIsCalculating(false);
    }
  };

  const handleCustomStartSearch = async (e) => {
    e.preventDefault();
    if (!customStart.trim()) {
      alert("Please enter a starting location to go from.");
      return;
    }
    if (customStart === "Your Location") {
      handleUseMyLocation();
      return;
    }
    try {
      // Ensure null is explicitly passed instead of undefined to prevent API crashes
      const reqLat = userLocation?.lat ?? null;
      const reqLon = userLocation?.lon ?? null;
      const results = await searchOSM(
        translateQuery(customStart),
        reqLat,
        reqLon,
        false
      );
      if (results.length > 0) {
        navigateFromLocation(
          { lat: parseFloat(results[0].lat), lon: parseFloat(results[0].lon) },
          results[0].name || results[0].display_name.split(",")[0],
        );
      } else {
        alert("Start location not found.");
      }
    } catch (err) {
      console.error(err);
      alert("Network search failed. Please try typing a different location.");
    }
  };

  const handleCopyCoords = () => {
    const coords = `${parseFloat(selectedResult.lat).toFixed(6)}, ${parseFloat(selectedResult.lon || selectedResult.lng).toFixed(6)}`;
    navigator.clipboard.writeText(coords);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  const handleShareLink = () => {
    const lat = parseFloat(selectedResult.lat);
    const lng = parseFloat(selectedResult.lon || selectedResult.lng);
    const url = `${window.location.origin}${window.location.pathname}?lat=${lat}&lng=${lng}&zoom=16`;
    navigator.clipboard.writeText(url);
    alert("Shareable link copied to clipboard!");
  };

  return (
    <div className="absolute md:top-4 md:left-4 bottom-0 left-0 w-full md:w-96 glass-panel h-[60vh] md:h-auto md:max-h-[calc(100vh-2rem)] md:rounded-2xl rounded-t-3xl shadow-[0_-4px_30px_rgba(0,0,0,0.1)] md:shadow-2xl z-20 flex flex-col pt-2 md:pt-4 overflow-hidden md:border transition-transform duration-300">
      {/* Drag handle for mobile */}
      <div className="md:hidden w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-4 shrink-0 shadow-inner"></div>

      <div className="px-4 shrink-0 flex items-center justify-between mb-3 mt-1 md:mt-0">
        <h1 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 flex items-center gap-2">
          Maps Browser
        </h1>
        <button
          onClick={onHideSidebar}
          className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 rounded-full transition"
          title="Hide Sidebar"
        >
          <FiChevronLeft size={20} className="md:block hidden" />
          <FiChevronDown size={20} className="md:hidden block" />
        </button>
      </div>

      <div className="px-4 shrink-0">
        {!userLocation && hasPrompted && (
          <div className="mb-4 bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 p-3 rounded-2xl shadow-sm text-sm flex items-center justify-between border border-blue-100 dark:border-blue-800">
            <div className="flex items-center gap-2 font-medium">
              <FiCrosshair className="animate-pulse" /> Location access required
            </div>
            <button
              onClick={onRequestLocation}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition shadow-sm"
            >
              Enable
            </button>
          </div>
        )}
        <SearchBar
          onSearch={handleSearch}
          isSearching={isSearching}
          userLocation={userLocation}
        />

        {/* Quick Categories */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar">
          {[
            "Restaurants",
            "Hotels",
            "Gas Stations",
            "Hospitals",
            "Temples",
          ].map((cat) => {
            const getSearchQuery = (c) => {
              if (c === "Gas Stations") return "[amenity=fuel]";
              if (c === "Temples") return "[amenity=place_of_worship]";
              if (c === "Hospitals") return "[amenity=hospital]";
              if (c === "Restaurants") return "[amenity=restaurant]";
              if (c === "Hotels") return "[tourism=hotel]";
              return c;
            };
            return (
              <button
                key={cat}
                onClick={() => handleSearch(getSearchQuery(cat))}
                className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-full whitespace-nowrap transition dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200"
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 shrink-0 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: "explore",   label: "Explore" },
            { id: "saved",     label: `Saved (${savedPlaces.length})` },
            { id: "memories",  label: "📔 Memories" },
            { id: "feed",      label: "🌍 Feed" },
          ].map(({ id, label }) => (
            <button
              key={id}
              className={`flex-1 min-w-max py-3 px-4 rounded-xl text-sm font-black uppercase tracking-wider transition-all duration-300 active:scale-95 ${
                activeTab === id
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                  : "bg-gray-100/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar">
        {/* Loading State - Skeletons */}
        {isSearching && (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-4 p-3 border border-gray-100 dark:border-gray-700/30 rounded-xl">
                <div className="w-12 h-12 skeleton rounded-lg shrink-0"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 skeleton w-3/4 rounded-md"></div>
                  <div className="h-3 skeleton w-1/2 rounded-md"></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Search Results List */}
        {activeTab === "explore" && !isSearching && (
          <div className="space-y-4">
            
            {/* Mood Results Section overrides selectedPlace if active */}
            {activeMood && moodResults.length > 0 && (
              <div className="space-y-2 mb-6">
                <div className="flex justify-between items-center px-1 mb-2">
                  <h3 className="font-black text-gray-800 dark:text-gray-100 uppercase tracking-tight flex items-center gap-2 text-sm">
                    <span className="text-xl">✨</span> {activeMood} Places Nearby
                  </h3>
                  <button 
                    onClick={clearMoodResults}
                    className="text-xs font-bold text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md"
                  >
                    Clear
                  </button>
                </div>
                
                {moodResults.map((result) => (
                    <div
                      key={result.id || Math.random().toString()}
                      className="p-3 glass-card rounded-xl border border-gray-100 dark:border-gray-800/60 shadow-sm hover:shadow-md transition-all group group-hover:border-amber-200 cursor-pointer"
                      onClick={() => onPlaceSelect({ lat: result.lat, lon: result.lng, display_name: result.address, name: result.name })}
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-3xl shrink-0 drop-shadow-sm mt-0.5">{result.icon}</div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 dark:text-gray-100 leading-tight mb-1">{result.name}</h4>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-50 dark:bg-amber-900/30 px-1.5 py-0.5 rounded">{result.category}</span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{result.address}</p>
                          
                          <div className="flex gap-2 mt-3 mb-1">
                             <button
                               onClick={(e) => {
                                 e.stopPropagation();
                                 onPlaceSelect({ lat: result.lat, lon: result.lng, display_name: result.address, name: result.name });
                                 setDirectionsMode(true);
                               }}
                               className="flex-1 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-[11px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 hover:bg-blue-100 transition"
                             >
                               <FiNavigation size={12} /> Directions
                             </button>
                             <button
                               onClick={(e) => {
                                 e.stopPropagation();
                                 handleSavePlace({ lat: result.lat, lon: result.lng, display_name: result.address, name: result.name });
                               }}
                               className="flex-1 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-[11px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 hover:bg-gray-100 transition"
                             >
                               <FiBookmark size={12} /> Save
                             </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            {/* standard Empty State for Moods */}
            {moodResults.length === 0 && activeMood && !isSearching && (
               <div className="flex flex-col items-center justify-center py-8 text-center bg-gray-50 dark:bg-gray-800/30 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 mb-6 mx-1">
                 <div className="text-3xl mb-2 opacity-50">🔭</div>
                 <p className="text-sm text-gray-500 dark:text-gray-400 px-4 mb-3">No {activeMood.toLowerCase()} places found nearby. Try increasing your search area or pick a different mood.</p>
                 <button onClick={clearMoodResults} className="text-xs font-bold bg-white text-gray-700 dark:bg-gray-700 dark:text-gray-200 px-3 py-1.5 rounded-lg shadow-sm border border-gray-100 dark:border-gray-600">Try Again</button>
               </div>
            )}

            {/* Standard Search Results (Hidden if selectedResult is active) */}
            {!selectedResult && searchResults.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-400 uppercase px-2 py-3">
                  Found {searchResults.length} results
                </div>
              {searchResults.map((result, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 hover:bg-blue-50 dark:hover:bg-gray-700/50 rounded-lg cursor-pointer transition-colors border border-gray-100 dark:border-gray-700/30"
                  onClick={() => handleSelectPlace(result)}
                >
                  <div className="bg-blue-100 dark:bg-blue-900/50 p-2.5 rounded-lg mt-0.5 shrink-0">
                    <FiMapPin
                      className="text-blue-600 dark:text-blue-400"
                      size={18}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-1 leading-tight">
                      {result.name || result.display_name.split(",")[0]}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-tight mt-0.5">
                      {result.display_name}
                    </p>
                  </div>
                </div>
              ))}
                </div>
              )}
            </div>
          )}

        {/* Saved Places Tab */}
        {activeTab === "saved" && (
          <div className="space-y-4 px-1">
            {/* Category Filter */}
            <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar border-b border-gray-100/50 dark:border-gray-800/50 mb-2">
              {['All', 'Home', 'Work', 'Food', 'Hotel', 'Other'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setFavFilter(filter)}
                  className={`px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-tighter whitespace-nowrap transition-all active:scale-90 ${favFilter === filter ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-100/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 hover:bg-gray-200'}`}
                >
                  {filter}
                </button>
              ))}
            </div>
 
            {isPlacesLoading ? (
               <div className="space-y-3">
                 {[1, 2, 3].map(i => (
                   <div key={i} className="p-4 glass-card rounded-xl border border-gray-100/20 animate-pulse">
                      <div className="h-4 w-32 skeleton rounded mb-2"></div>
                      <div className="h-3 w-48 skeleton rounded"></div>
                   </div>
                 ))}
               </div>
            ) : (
              <>
                {savedPlaces
                  .filter(p => favFilter === 'All' || p.category === favFilter)
                  .map((place) => (
                  <div
                    key={place._id}
                    className="p-4 glass-card rounded-xl border border-gray-100/20 shadow-sm hover:shadow-md transition-all group hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-gray-900 dark:text-gray-100">{place.name}</h4>
                      <button onClick={() => handleDeletePlace(place._id)} className="text-gray-400 hover:text-red-500"><FiTrash2 size={14}/></button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{place.address}</p>
                    <button onClick={() => handleSelectPlace(place)} className="text-[10px] font-black uppercase text-blue-600 hover:underline">View on Map</button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Memories Tab */}
        {activeTab === "memories" && (
          <div className="space-y-4 px-1 animate-fade-in text-gray-800 dark:text-white">
            <div className="flex justify-between items-center mb-2">
               <select className="bg-transparent text-sm font-bold outline-none text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 py-1 px-2 rounded-lg" value={memorySort} onChange={(e) => setMemorySort(e.target.value)}>
                 <option>Newest First</option>
                 <option>Oldest First</option>
               </select>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar border-b border-gray-100/50 dark:border-gray-800/50 mb-2">
              {['All', 'First Visit', 'Lived Here', 'Traveled Here', 'Want to Go', 'Milestone'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setMemoryFilter(filter)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-tighter whitespace-nowrap transition-all active:scale-90 ${memoryFilter === filter ? 'bg-amber-500 text-white shadow-md' : 'bg-gray-100/50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {memories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center opacity-70">
                <div className="text-5xl mb-4">📔</div>
                <h3 className="font-bold text-lg mb-1 dark:text-gray-200">No memories yet</h3>
                <p className="text-sm max-w-[200px] text-gray-500 dark:text-gray-400">Click any location on the map and drop your first memory pin!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {memories
                  .filter(m => memoryFilter === 'All' || m.memoryType === memoryFilter)
                  .sort((a, b) => {
                    const diff = new Date(b.date) - new Date(a.date);
                    return memorySort === 'Newest First' ? diff : -diff;
                  })
                  .map(memory => (
                  <div id={`memory-card-${memory._id}`} key={memory._id} className={`glass-card rounded-2xl overflow-hidden border transition-all hover:shadow-md ${memory._id === editingMemoryId ? 'border-amber-400 shadow-amber-200' : 'border-gray-100 dark:border-gray-800'}`}>
                    {memory.photo ? (
                      <img src={memory.photo} alt={memory.title} className="w-full h-32 object-cover" />
                    ) : (
                      <div className="w-full h-20 bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center">
                        <span className="text-3xl opacity-50">{memory.moodLabel === 'Happy' ? '😄' : memory.moodLabel === 'Excited' ? '🌟' : memory.moodLabel === 'Peaceful' ? '😌' : memory.moodLabel === 'Nostalgic' ? '🥹' : memory.moodLabel === 'Romantic' ? '💕' : memory.moodLabel === 'Sad' ? '😢' : '🔥'}</span>
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-bold text-lg leading-tight dark:text-gray-100">{memory.title}</h4>
                        <div className="flex gap-2">
                          <button onClick={(e) => { e.stopPropagation(); handleEditMemory(memory); }} className="text-gray-400 hover:text-blue-500 transition"><FiEdit2 size={14}/></button>
                          <button onClick={(e) => { e.stopPropagation(); handleDeleteMemory(memory._id); }} className="text-gray-400 hover:text-red-500 transition"><FiTrash2 size={14}/></button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-md flex items-center gap-1"><span className="text-sm">{memory.moodLabel === 'Happy' ? '😄' : memory.moodLabel === 'Excited' ? '🌟' : memory.moodLabel === 'Peaceful' ? '😌' : memory.moodLabel === 'Nostalgic' ? '🥹' : memory.moodLabel === 'Romantic' ? '💕' : memory.moodLabel === 'Sad' ? '😢' : '🔥'}</span> {memory.memoryType}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{new Date(memory.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 line-clamp-1 mb-2 leading-tight">{memory.address}</p>
                      {memory.note && <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 hover:line-clamp-none mb-3 bg-gray-50 dark:bg-gray-800/50 p-2.5 rounded-lg border border-gray-100 dark:border-gray-800">{memory.note}</p>}
                      <button onClick={() => {
                        onPlaceSelect({ ...memory, isMemory: true, display_name: memory.address, name: memory.title, lon: memory.lng });
                      }} className="w-full py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 transition flex justify-center items-center gap-2">
                        <FiNavigation size={12} /> Fly to Pin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Community Feed Tab ─────────────────────────────────────── */}
        {activeTab === "feed" && (
          <div className="space-y-1">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 sticky top-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm py-2 -mx-1 px-1 z-10">
              <div>
                <h3 className="font-black text-gray-900 dark:text-white text-base">Community Feed</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">within 10km · updates every 30s</p>
              </div>
              <button
                onClick={async () => {
                  setFeedLoading(true);
                  try { await onRefreshFeed?.(); } finally { setFeedLoading(false); }
                }}
                className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition ${feedLoading ? 'animate-spin' : ''}`}
                title="Refresh feed"
              >
                🔄
              </button>
            </div>

            {/* Check In Now CTA if no selected place */}
            {!selectedPlace?.lat && (
              <button
                onClick={() => {
                  if (onCheckIn && mapCenter) {
                    onCheckIn({ lat: mapCenter.lat, lng: mapCenter.lng, address: 'Current map area', name: 'Current map area' });
                  }
                }}
                className="w-full mb-4 py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:-translate-y-0.5 transition-all"
              >
                📍 Check In at Current Location
              </button>
            )}

            {/* Loading skeletons (first load) */}
            {feedLoading && checkIns.length === 0 && (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-3 animate-pulse">
                    <div className="flex gap-3 items-start">
                      <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-4/5" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {!feedLoading && checkIns.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-5xl mb-4">🌍</div>
                <p className="font-bold text-gray-800 dark:text-gray-200 text-lg mb-2">No check-ins nearby yet</p>
                <p className="text-gray-400 text-sm mb-6">Be the first to share what's happening!</p>
                <button
                  onClick={() => {
                    if (onCheckIn && mapCenter) {
                      onCheckIn({ lat: mapCenter.lat, lng: mapCenter.lng, address: 'Current map area', name: 'Current map area' });
                    }
                  }}
                  className="py-3 px-8 rounded-full font-bold text-sm bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:-translate-y-0.5 transition-all"
                >
                  Check In Now
                </button>
              </div>
            )}

            {/* Check-In Cards */}
            {checkIns.map((ci) => {
              const timeAgo = (() => {
                const diff = Date.now() - new Date(ci.createdAt).getTime();
                const mins = Math.floor(diff / 60000);
                if (mins < 1) return 'just now';
                if (mins < 60) return `${mins}m ago`;
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return `${hrs}h ago`;
                return `${Math.floor(hrs / 24)}d ago`;
              })();

              const hoursUntilExpiry = ci.expiresAt
                ? Math.floor((new Date(ci.expiresAt).getTime() - Date.now()) / 3600000)
                : null;
              const showExpiry = hoursUntilExpiry !== null && hoursUntilExpiry < 6 && hoursUntilExpiry >= 0;

              return (
                <div
                  key={ci._id}
                  className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700/60 bg-white dark:bg-gray-800/60 shadow-sm hover:shadow-md transition-shadow space-y-3 mb-3"
                >
                  {/* Top row: emoji + address + time */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600">
                      {ci.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate leading-tight">
                        {ci.address || 'Nearby location'}
                      </p>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">{timeAgo}</span>
                    </div>
                    {showExpiry && (
                      <span className="text-[10px] font-bold text-amber-500 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800 shrink-0">
                        ⏱ {hoursUntilExpiry}h left
                      </span>
                    )}
                  </div>

                  {/* Message */}
                  <p className="text-sm text-gray-800 dark:text-gray-100 leading-relaxed line-clamp-4">{ci.message}</p>

                  {/* Photo */}
                  {ci.photo && (
                    <img
                      src={ci.photo}
                      alt="Check-in photo"
                      className="w-full max-h-32 object-cover rounded-xl border border-gray-100 dark:border-gray-700 cursor-pointer"
                      onClick={e => {
                        const el = e.target;
                        el.style.maxHeight = el.style.maxHeight === 'none' ? '8rem' : 'none';
                      }}
                    />
                  )}

                  {/* Bottom row: like + delete */}
                  <div className="flex items-center justify-between pt-1 border-t border-gray-50 dark:border-gray-700/50">
                    <button
                      onClick={() => onToggleLike?.(ci._id)}
                      className={`flex items-center gap-1.5 text-sm font-semibold transition-all active:scale-90 ${
                        ci.likedByMe ? 'text-red-500' : 'text-gray-400 dark:text-gray-500 hover:text-red-400'
                      }`}
                    >
                      {ci.likedByMe ? '❤️' : '🤍'}
                      <span className="tabular-nums">{ci.likesCount}</span>
                    </button>

                    {ci.isOwner && (
                      <div>
                        {deletingCheckInId === ci._id ? (
                          <span className="flex items-center gap-1.5 text-xs">
                            <span className="text-gray-500 dark:text-gray-400">Delete?</span>
                            <button
                              onClick={() => {
                                onDeleteCheckIn?.(ci._id);
                                setDeletingCheckInId(null);
                              }}
                              className="text-red-600 font-bold hover:underline"
                            >Yes</button>
                            <button
                              onClick={() => setDeletingCheckInId(null)}
                              className="text-gray-500 font-bold hover:underline"
                            >No</button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setDeletingCheckInId(ci._id)}
                            className="text-gray-300 hover:text-red-400 dark:text-gray-600 dark:hover:text-red-400 transition text-sm"
                            title="Delete check-in"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State when no moods or searches and not selected */}
        {activeTab === "explore" &&
          !isSearching &&
          !selectedResult &&
          !activeMood &&
          searchResults.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                <FiSearch className="text-gray-400 dark:text-gray-500" size={32} />
              </div>
              {lastQuery ? (
                <>
                  <p className="text-gray-900 dark:text-gray-200 font-bold mb-1 text-lg">No Results Found</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 max-w-[250px] mx-auto leading-relaxed">
                    We couldn't find any locations matching "<span className="font-semibold text-gray-700 dark:text-gray-300">{lastQuery.startsWith('[') ? lastQuery.split('=')[1].replace(']', '').replace('_', ' ') : lastQuery}</span>". Try adjusting your search terms.
                  </p>
                  <button 
                    onClick={() => { setLastQuery(''); setSearchResults([]); }}
                    className="mt-5 bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-400 font-semibold text-xs px-4 py-2 rounded-full transition"
                  >
                    Clear Search
                  </button>
                </>
              ) : (
                <>
                  <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">
                    Search for places
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    Try searching for restaurants, malls, or services
                  </p>
                </>
              )}
            </div>
          )}

        {/* Selected Result Detail View */}
        {activeTab === "explore" && selectedResult && (
          <div className="animate-fade-in shadow-xl glass-card rounded-2xl overflow-hidden border border-white/20 dark:border-white/5 mb-6">
            <div className="relative group">
              {placeImage ? (
                <img
                  src={placeImage}
                  alt={selectedResult.display_name}
                  className="w-full h-52 object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-52 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 flex items-center justify-center">
                  <FiMapPin className="text-4xl text-blue-300 animate-pulse" />
                </div>
              )}
              <div className="absolute top-4 left-4">
                 <button
                  onClick={() => {
                    setSelectedResult(null);
                    setSearchResults([]);
                    onPlaceSelect(null);
                  }}
                  className="bg-white/90 dark:bg-gray-800/90 p-2.5 rounded-full shadow-lg text-gray-700 dark:text-gray-200 hover:bg-white transition-all active:scale-90"
                  title="Close Detail"
                >
                  <FiChevronLeft size={20} />
                </button>
              </div>
            </div>
 
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h2 className="text-xl font-black text-gray-900 dark:text-white leading-tight mb-2 tracking-tight">
                    {selectedResult.name || selectedResult.display_name.split(",")[0]}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed">
                    {selectedResult.display_name}
                  </p>
                </div>
              </div>
 
              <div className="flex gap-2 mb-6">
                <button
                  onClick={handleCopyCoords}
                  className="flex-1 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-200 border border-gray-100 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  {showCopied ? <FiCheck size={16} /> : <FiCopy size={16} />}
                  <span className="text-xs font-black uppercase tracking-widest">{showCopied ? 'Copied!' : 'Copy'}</span>
                </button>
                <button 
                  onClick={handleShareLink}
                  className="flex-1 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <FiSearch size={16} className="rotate-45" /> 
                  <span className="text-xs font-black uppercase tracking-widest">Share</span>
                </button>
              </div>
 
              {/* Rich OSM Details */}
              {(isDetailLoading || osmDetails) && (
                <div className="mb-6 space-y-4">
                  <div className="flex items-center gap-2 text-gray-400 group">
                    <div className="h-px bg-gray-100 dark:bg-gray-700 flex-1"></div>
                    <span className="text-[10px] font-black uppercase tracking-widest">More Info</span>
                    <div className="h-px bg-gray-100 dark:bg-gray-700 flex-1"></div>
                  </div>
                  
                  {isDetailLoading ? (
                    <div className="space-y-2">
                       <div className="h-3 w-full skeleton rounded"></div>
                       <div className="h-3 w-2/3 skeleton rounded"></div>
                    </div>
                  ) : osmDetails && (
                    <div className="grid grid-cols-2 gap-3">
                      {osmDetails.address && Object.entries(osmDetails.address)
                        .filter(([k]) => ['city', 'town', 'suburb', 'postcode', 'country', 'state'].includes(k))
                        .map(([key, value]) => (
                        <div key={key} className="bg-gray-50/50 dark:bg-gray-700/20 p-2.5 rounded-xl border border-gray-100/50 dark:border-gray-700/30">
                          <span className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5 tracking-tighter">{key}</span>
                          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate block">{value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
 
              <div className="mb-6">
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider ml-1 mb-2 block">Save as Category</label>
                <div className="flex flex-wrap gap-2">
                  {['Home', 'Work', 'Food', 'Hotel', 'Other'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${selectedCategory === cat ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-400'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 mb-3 mt-2">
                <button
                  className="flex-1 flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-4 rounded-2xl font-bold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:-translate-y-0.5 active:scale-95 transition-all outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
                  onClick={handleDirectionsClick}
                >
                  <FiNavigation size={18} className="animate-pulse" />
                  Directions
                </button>
                <button
                  className="flex-1 flex justify-center items-center gap-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 py-3.5 px-4 rounded-2xl font-bold shadow-sm hover:shadow-md active:scale-95 transition-all outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
                  onClick={() => handleSavePlace(selectedResult)}
                >
                  <FiBookmark size={18} />
                  Save Place
                </button>
              </div>
              {/* Check In Here button */}
              <div className="mb-3">
                <button
                  className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 text-purple-700 border border-purple-200 py-3.5 px-4 rounded-2xl font-bold shadow-sm hover:-translate-y-0.5 active:scale-95 transition-all dark:from-purple-900/20 dark:to-pink-900/20 dark:border-purple-800 dark:text-purple-400 dark:hover:from-purple-900/40 dark:hover:to-pink-900/40"
                  onClick={() => {
                    if (onCheckIn) {
                      onCheckIn({
                        lat: selectedResult.lat,
                        lng: selectedResult.lon || selectedResult.lng,
                        address: selectedResult.display_name || selectedResult.name || '',
                        name: selectedResult.name || selectedResult.display_name?.split(',')[0] || ''
                      });
                    }
                  }}
                >
                  <span className="text-base">📍</span>
                  Check In Here
                </button>
              </div>
              <div className="mb-6">
                <button
                  className="w-full flex justify-center items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 py-3.5 px-4 rounded-2xl font-bold shadow-sm hover:-translate-y-0.5 active:scale-95 transition-all dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/40"
                  onClick={() => {
                    setEditingMemoryId(null);
                    setMemoryFormData({
                      title: "", date: new Date().toISOString().split("T")[0], memoryType: "First Visit", moodLabel: "Happy", photo: "", note: ""
                    });
                    setShowMemoryForm(true);
                  }}
                >
                  <FiBook size={18} />
                  Drop Memory Here
                </button>
              </div>
              
              {/* Memory Form UI */}
              {showMemoryForm && (
                <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-xl mb-6 dark:bg-amber-900/10 dark:border-amber-800 animate-fade-in shadow-inner">
                  <h3 className="font-semibold text-amber-900 mb-3 ml-1 flex items-center gap-2 dark:text-amber-300">
                    <FiBook /> {editingMemoryId ? 'Edit Memory' : 'Drop a Memory'}
                  </h3>
                  <div className="space-y-3">
                    <input type="text" placeholder="Memory Title" className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-2.5 text-sm outline-none focus:border-amber-500 shadow-sm transition" value={memoryFormData.title} onChange={e => setMemoryFormData({...memoryFormData, title: e.target.value})} />
                    
                    <div className="flex gap-2">
                       <input type="date" className="flex-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-2 text-sm outline-none focus:border-amber-500 text-gray-700 dark:text-gray-200" value={memoryFormData.date} onChange={e => setMemoryFormData({...memoryFormData, date: e.target.value})} />
                       <select className="flex-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-2 text-sm outline-none focus:border-amber-500 text-gray-700 dark:text-gray-200" value={memoryFormData.memoryType} onChange={e => setMemoryFormData({...memoryFormData, memoryType: e.target.value})}>
                          <option>First Visit</option><option>Lived Here</option><option>Traveled Here</option><option>Want to Go</option><option>Milestone</option>
                       </select>
                    </div>

                    <div>
                      <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Mood</label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          {label: "Happy", icon: "😄"}, {label: "Excited", icon: "🌟"}, {label: "Peaceful", icon: "😌"}, {label: "Nostalgic", icon: "🥹"}, {label: "Romantic", icon: "💕"}, {label: "Sad", icon: "😢"}, {label: "Adventurous", icon: "🔥"}
                        ].map(m => (
                          <button key={m.label} onClick={() => setMemoryFormData({...memoryFormData, moodLabel: m.label})} className={`px-2.5 py-1 rounded-full text-xs font-semibold transition active:scale-95 ${memoryFormData.moodLabel === m.label ? 'bg-amber-500 text-white shadow-md' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:border-amber-300'}`}>
                             {m.icon} {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-3 items-center">
                      <label className="flex-1 cursor-pointer bg-white dark:bg-gray-700 border border-dashed border-gray-300 dark:border-gray-500 hover:border-amber-500 rounded-lg p-3 text-center transition">
                         <div className="flex flex-col items-center gap-1 text-gray-500 dark:text-gray-400">
                           <FiImage size={18} />
                           <span className="text-xs font-medium">{memoryFormData.photo ? 'Change Photo' : 'Upload Photo (Max 2MB)'}</span>
                         </div>
                         <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {memoryFormData.photo && <img src={memoryFormData.photo} alt="Preview" className="h-14 w-14 object-cover rounded-lg shadow-sm border border-amber-200 mask-squircle" />}
                    </div>

                    <div>
                       <textarea placeholder="Write your memory... (optional)" maxLength={500} rows={3} className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-2.5 text-sm outline-none focus:border-amber-500 shadow-sm resize-none" value={memoryFormData.note} onChange={e => setMemoryFormData({...memoryFormData, note: e.target.value})} />
                       <div className="text-[10px] text-right text-gray-400 font-medium">{memoryFormData.note.length}/500</div>
                    </div>
                    
                    {memoryError && <p className="text-red-500 text-xs font-bold animate-shake bg-red-50 p-2 rounded">{memoryError}</p>}
                    
                    <div className="flex gap-2 mt-2 pt-2 border-t border-amber-200/50 dark:border-amber-800/50">
                      <button disabled={isSubmittingMemory} onClick={handleSaveMemory} className="flex-1 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold py-2.5 rounded-lg shadow-md hover:shadow-lg transition flex justify-center items-center gap-2 disabled:opacity-70">
                         {isSubmittingMemory ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <FiCheck />}
                         Save Memory
                      </button>
                      <button onClick={() => setShowMemoryForm(false)} className="px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold py-2.5 rounded-lg transition">
                         Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Directions Mode UI */}
              {directionsMode && (
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl mb-6 dark:bg-gray-800 dark:border-gray-700">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2 dark:text-gray-100">
                    <FiNavigation /> Get Directions
                  </h3>

                  {/* Travel Modes */}
                  <div className="flex gap-2 mb-4 bg-gray-200 p-1 rounded-lg dark:bg-gray-700">
                    {["driving", "foot", "bike"].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => handleModeChange(mode)}
                        className={`flex-1 py-1.5 px-2 text-xs font-bold rounded-md capitalize transition-all ${travelMode === mode ? "bg-white text-blue-600 shadow-sm dark:bg-gray-600 dark:text-gray-100" : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"}`}
                      >
                        {mode === "foot" ? "Walking" : mode === "bike" ? "Biking" : "Driving"}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3">
                    {/* Start Input */}
                    <div className="relative">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider ml-1 mb-1 block">From</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Your location..."
                          className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm outline-none focus:border-blue-500 shadow-sm"
                          value={customStart}
                          onChange={(e) => {
                            setCustomStart(e.target.value);
                            setShowFromDropdown(true);
                          }}
                          onFocus={() => setShowFromDropdown(true)}
                          onBlur={() => setTimeout(() => setShowFromDropdown(false), 250)}
                        />
                        {showFromDropdown && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden z-[110]">
                            <div
                              className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 flex items-center gap-3 cursor-pointer transition"
                              onMouseDown={(e) => { e.preventDefault(); handleUseMyLocation(); setShowFromDropdown(false); }}
                            >
                              <FiCrosshair className="text-blue-500" />
                              <span className="text-sm font-medium">Use Current Location</span>
                            </div>
                            {startSuggestions.slice(0, 5).map((s, idx) => (
                              <div
                                key={idx}
                                className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer border-t border-gray-50 dark:border-gray-700"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  const label = s.name || s.display_name.split(',')[0];
                                  setCustomStart(label);
                                  setCustomStartLoc({ lat: parseFloat(s.lat), lon: parseFloat(s.lon), name: label });
                                  setShowFromDropdown(false);
                                }}
                              >
                                <FiMapPin className="text-gray-400" />
                                <span className="text-sm truncate">{s.display_name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Dynamic Waypoints */}
                    {waypoints.map((wp, idx) => (
                      <div key={`wp-input-${idx}`} className="relative group animate-fade-in">
                        <div className="flex items-center justify-between mb-1 ml-1">
                          <label className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">Stop ${String.fromCharCode(65 + idx)}</label>
                          <button onClick={() => onRemoveWaypoint(idx)} className="text-gray-400 hover:text-red-500 p-1 transition opacity-0 group-hover:opacity-100">
                             <FiTrash2 size={12} />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Search for a stop..."
                          className="w-full bg-white dark:bg-gray-700 border border-amber-200 dark:border-amber-800/30 rounded-xl p-3 text-sm outline-none focus:border-amber-500 shadow-sm"
                          value={wp?.display_name || ""}
                          onChange={async (e) => {
                            const val = e.target.value;
                            onUpdateWaypoint(idx, { ...wp, display_name: val });
                            setActiveWaypointIndex(idx);
                            if (val.length > 2) {
                              const results = await searchOSM(val, userLocation?.lat, userLocation?.lon, false);
                              setWaypointSuggestions(results);
                            }
                          }}
                          onFocus={() => setActiveWaypointIndex(idx)}
                          onBlur={() => setTimeout(() => setActiveWaypointIndex(null), 250)}
                        />
                        {activeWaypointIndex === idx && waypointSuggestions.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden z-[110]">
                            {waypointSuggestions.slice(0, 5).map((s, sIdx) => (
                              <div
                                key={sIdx}
                                className="px-4 py-3 hover:bg-amber-50 dark:hover:bg-amber-900/10 flex items-center gap-3 cursor-pointer border-b border-gray-50 dark:border-gray-700 last:border-0"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  onUpdateWaypoint(idx, s);
                                  setWaypointSuggestions([]);
                                  setActiveWaypointIndex(null);
                                }}
                              >
                                <FiMapPin className="text-amber-400" />
                                <span className="text-sm truncate">{s.display_name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}

                    <button 
                      onClick={onAddWaypoint} 
                      className="text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center gap-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 w-max px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <span className="text-lg">+</span> Add Stop
                    </button>

                    {/* Destination Input */}
                    <div className="relative">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider ml-1 mb-1 block">To</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Search destination..."
                          className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm outline-none focus:border-blue-500 shadow-sm"
                          value={customEnd}
                          onChange={(e) => {
                            setCustomEnd(e.target.value);
                            setShowEndDropdown(true);
                          }}
                          onFocus={() => setShowEndDropdown(true)}
                          onBlur={() => setTimeout(() => setShowEndDropdown(false), 250)}
                        />
                        {showEndDropdown && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden z-[110]">
                            {endSuggestions.slice(0, 5).map((s, idx) => (
                              <div
                                key={idx}
                                className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer border-t border-gray-50 dark:border-gray-700"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  const label = s.name || s.display_name.split(',')[0];
                                  setCustomEnd(label);
                                  setCustomEndLoc({ lat: parseFloat(s.lat), lon: parseFloat(s.lon), name: label });
                                  setShowEndDropdown(false);
                                }}
                              >
                                <FiMapPin className="text-gray-400" />
                                <span className="text-sm truncate">{s.display_name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      className={`w-full flex justify-center items-center gap-2 py-4 rounded-2xl font-black shadow-xl transition-all ${isCalculating ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-2xl hover:-translate-y-1 active:scale-95 shadow-blue-500/30'} text-white`}
                      disabled={isCalculating}
                      onClick={handleCalculateRoute}
                    >
                      <FiNavigation size={20} className={isCalculating ? 'animate-spin' : 'animate-pulse'} />
                      {isCalculating ? 'RESOLVING PATH...' : 'CALCULATE ROUTE'}
                    </button>
                    <button onClick={() => setDirectionsMode(false)} className="w-full py-2 text-gray-500 dark:text-gray-400 text-sm font-bold hover:text-gray-700 dark:hover:text-gray-200">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
 
              {/* Route Loading Skeleton */}
              {isCalculating && !routeDetails && (
                <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl mb-6 border border-blue-100/50 dark:border-blue-900/30 animate-pulse">
                   <div className="h-4 w-24 skeleton rounded mb-3"></div>
                   <div className="flex gap-4">
                     <div className="h-3 w-20 skeleton rounded"></div>
                     <div className="h-3 w-20 skeleton rounded"></div>
                   </div>
                </div>
              )}
 
              {/* Route Details */}
              {routeDetails && directionsMode && (
                <div className="bg-blue-50 p-4 rounded-xl mb-6 dark:bg-blue-900/20">
                  <h3 className="font-semibold text-blue-900 mb-2 dark:text-blue-300">
                    Route Info
                  </h3>
                  <div className="text-sm text-blue-800 flex flex-wrap gap-4 dark:text-blue-200">
                    <div>
                      <span className="font-semibold">Distance:</span>{" "}
                      {(routeDetails.distance / 1000).toFixed(1)} km
                    </div>
                    <div>
                      <span className="font-semibold">ETA:</span>{" "}
                      {Math.round(routeDetails.duration / 60)} mins
                    </div>
                  </div>

                  {routeDetails.alternatives && routeDetails.alternatives.length > 1 && (
                    <div className="mt-4 pt-3 pb-1 border-t border-blue-200/50 dark:border-blue-800/50">
                       <h4 className="text-xs font-semibold text-blue-800 dark:text-blue-400 mb-2 uppercase tracking-wide">Alternative Routes <span className="lowercase text-gray-500 dark:text-gray-400 font-normal ml-1">(Tap map to select)</span></h4>
                        <div className="flex flex-col gap-2">
                          {routeDetails.alternatives.map((alt, idx) => {
                            const diffMin = Math.round((alt.duration - routeDetails.alternatives[0].duration) / 60);
                            return (
                               <div 
                                 key={idx} 
                                 onClick={() => onRouteIndexChange(idx)}
                                 className={`flex justify-between items-center text-xs p-2.5 rounded-lg border cursor-pointer transition-all ${activeRouteIndex === idx ? 'bg-blue-100/80 border-blue-300 text-blue-900 font-bold shadow-sm dark:bg-blue-800/40 dark:border-blue-700 dark:text-blue-200' : 'bg-white/60 border-transparent text-gray-600 dark:bg-gray-800/60 dark:text-gray-400 hover:bg-gray-100/50'}`}
                               >
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center gap-2">
                                    <span className={routeDetails.activeIndex === idx ? 'text-blue-700 dark:text-blue-300' : 'text-gray-500 dark:text-gray-500'}>Route {idx + 1}</span>
                                    {idx === 0 && <span className="text-[9px] font-bold text-green-600 dark:text-green-400 uppercase">Fastest</span>}
                                    {routeDetails.activeIndex === idx && <span className="text-[9px] uppercase tracking-wider bg-blue-500 text-white px-1.5 py-0.5 rounded-sm">Selected</span>}
                                  </div>
                                  <div className="text-[10px] opacity-70">
                                    {idx === 0 ? "Optimal path" : `${diffMin} min slower`}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-semibold text-sm">{Math.round(alt.duration / 60)} min</div>
                                  <div className="text-[10px] opacity-70">{(alt.distance / 1000).toFixed(1)} km</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                    </div>
                  )}

                  <div className="h-4"></div>

                  {/* Traffic & Construction UI (Simulated overlay for OpenStreetMap data) */}
                  <div className="text-xs space-y-2 mb-4 bg-white/50 dark:bg-gray-800/50 p-2 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>{" "}
                      Light Traffic (Typical)
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 font-medium">
                      <span className="w-2 h-2 rounded-full bg-gray-400"></span>{" "}
                      No Construction Reported
                    </div>
                  </div>

                  <button
                    onClick={onStartNavigation}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl mb-4 transition shadow-md flex justify-center items-center gap-2"
                  >
                    <FiNavigation /> Start Navigation
                  </button>

                  {/* Turn-by-Turn Directions */}
                  {routeDetails.steps && routeDetails.steps.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800/50">
                      <h4 className="font-semibold text-sm text-blue-900 mb-2 dark:text-blue-300">
                        Turn-by-turn Directions
                      </h4>
                      <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                        {routeDetails.steps.map((step, idx) => {
                          const maneuver = step.maneuver || {};
                          const type = maneuver.type || "";
                          const modifier = maneuver.modifier || "";
                          const roadName = step.name || "unnamed road";
                          let instruction = `${type.replace("-", " ")} ${modifier.replace("-", " ")}`;
                          if (type === "depart") instruction = "Head";
                          if (type === "arrive")
                            instruction = "You will arrive at your destination";

                          return (
                            <div
                              key={idx}
                              className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-3 border-l-2 border-blue-400 dark:border-blue-500 pl-3 py-1"
                            >
                              <span className="font-semibold text-blue-600 dark:text-blue-400 min-w-[35px] mt-0.5">
                                {step.distance > 1000
                                  ? (step.distance / 1000).toFixed(1) + "km"
                                  : Math.round(step.distance) + "m"}
                              </span>
                              <span className="capitalize leading-relaxed">
                                {instruction}{" "}
                                {type !== "arrive" ? `onto ${roadName}` : ""}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>{" "}
            {/* <-- Closing tag for p-5 wrapper */}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
