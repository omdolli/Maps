import React, { useState, useEffect, useRef } from "react";
import { FiSearch, FiX, FiClock, FiMapPin, FiTrash2 } from "react-icons/fi";

const SearchBar = ({ onSearch, isSearching, userLocation }) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const wrapperRef = useRef(null);

  // Load recent searches on mount
  useEffect(() => {
    const saved = localStorage.getItem("maps_recent_searches");
    if (saved) setRecentSearches(JSON.parse(saved));
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch suggestions as user types
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    const lowerQ = query.toLowerCase().trim();
    
    // 1. Instant Semantic Predictive Categories (0ms Latency)
    const semanticDictionary = [
      { name: "Hospitals", type: "Healthcare" },
      { name: "Hostels", type: "Lodging" },
      { name: "Hotels", type: "Lodging" },
      { name: "Restaurants", type: "Food & Dining" },
      { name: "Gas Stations", type: "Automotive" },
      { name: "Cafes", type: "Food & Drink" },
      { name: "Malls", type: "Shopping" },
      { name: "Supermarkets", type: "Shopping" },
      { name: "Pharmacies", type: "Healthcare" },
      { name: "ATMs", type: "Finance" },
      { name: "Parks", type: "Recreation" },
      { name: "Gyms", type: "Fitness" }
    ];
    
    const predictiveMatches = semanticDictionary
      .filter(cat => cat.name.toLowerCase().startsWith(lowerQ) || cat.name.toLowerCase().includes(lowerQ))
      .map(cat => ({ 
         name: cat.name, 
         display_name: `Find nearby ${cat.name.toLowerCase()}`,
         isCategory: true,
         type: cat.type
      }));
      
    // Set predictive matches immediately for instant UX feedback while network fetches
    setSuggestions(predictiveMatches);

    // 2. Delayed Network Place Search (800ms Debounce to protect OSM Rate Limits)
    const fetchSuggestions = async () => {
      try {
        let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=10`;

        // Bias results to user's area if available
        if (userLocation && userLocation.lat && (userLocation.lon || userLocation.lng)) {
          const lat = parseFloat(userLocation.lat);
          const lon = parseFloat(userLocation.lon || userLocation.lng);
          url += `&viewbox=${lon - 1},${lat + 1},${lon + 1},${lat - 1}`;
        }

        const response = await fetch(url);
        const results = await response.json();
        setSuggestions([...predictiveMatches, ...results].slice(0, 15));
      } catch (err) {
        console.error("Suggestion fetch error:", err);
      }
    };

    const timer = setTimeout(() => {
      fetchSuggestions();
    }, 300); // 300ms debounce as per user request (reduced from 800ms)

    return () => clearTimeout(timer);
  }, [query, userLocation]);

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setShowDropdown(true);
  };

  const handleSuggestionClick = (suggestion) => {
    const searchText = suggestion.isCategory ? suggestion.name : suggestion.display_name.split(",")[0];
    setQuery(searchText);
    setShowDropdown(false);

    // Save to recent
    let recents = [
      searchText,
      ...recentSearches.filter((q) => q !== searchText),
    ].slice(0, 5);
    setRecentSearches(recents);
    localStorage.setItem("maps_recent_searches", JSON.stringify(recents));

    // Trigger search. If this is a predictive category (no coordinates), we force Sidebar to execute a fresh semantic Nominatim fetch by passing null.
    onSearch(searchText, suggestion.isCategory ? null : suggestion);
  };

  const handleRecentClick = (recent) => {
    setQuery(recent);
    setShowDropdown(false);
    onSearch(recent);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    // Save to recent
    let recents = [query, ...recentSearches.filter((q) => q !== query)].slice(
      0,
      5,
    );
    setRecentSearches(recents);
    localStorage.setItem("maps_recent_searches", JSON.stringify(recents));

    setShowDropdown(false);
    // Search without result object - will do full search
    onSearch(query);
  };

  const clearSearch = () => {
    setQuery("");
    setSuggestions([]);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setShowDropdown(false);
      setSuggestions([]);
    }
  };

  const clearHistory = () => {
    setRecentSearches([]);
    localStorage.removeItem("maps_recent_searches");
  };

  return (
    <div ref={wrapperRef} className="relative mb-6">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-center shadow-md bg-white overflow-hidden p-1.5 px-4 z-30 transition-all duration-300 border border-gray-100 dark:bg-gray-800 dark:border-gray-700 ${
          showDropdown && (query.trim() || recentSearches.length > 0)
            ? "rounded-t-3xl rounded-b-none shadow-lg border-b-white dark:border-b-gray-800"
            : "rounded-full hover:shadow-lg focus-within:shadow-lg focus-within:ring-2 focus-within:ring-blue-500/20 dark:focus-within:ring-blue-500/30"
        }`}
      >
        <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-full mr-3 text-blue-600 dark:text-blue-400">
          <FiSearch size={18} strokeWidth={2.5} />
        </div>
        <input
          type="text"
          placeholder="Search restaurants, malls, cafes..."
          className="flex-1 py-3 text-[15px] font-medium outline-none text-gray-800 bg-transparent placeholder-gray-400 dark:text-gray-100 dark:placeholder-gray-500 placeholder:font-normal"
          value={query}
          onChange={handleQueryChange}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          disabled={isSearching}
          spellCheck="false"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={clearSearch}
            className="p-2 ml-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors dark:text-gray-400 dark:hover:text-gray-200"
          >
            <FiX size={20} />
          </button>
        )}
      </form>

      {/* Dropdown for Autocomplete & Recents */}
      {showDropdown && (query.trim() || recentSearches.length > 0) && (
        <div className="absolute top-full left-0 right-0 bg-white rounded-b-3xl shadow-xl shadow-black/10 border-x border-b border-gray-100 overflow-hidden z-20 pt-1 pb-3 dark:bg-gray-800 dark:border-gray-700 -mt-px">
          {/* Recent Searches - shown when no query */}
          {!query.trim() && recentSearches.length > 0 && (
            <div className="mb-2">
              <div className="px-6 py-2 pb-3 text-[11px] font-extrabold text-gray-400 uppercase tracking-widest dark:text-gray-500 flex items-center gap-2">
                <FiClock size={12} /> Recent
              </div>
              {recentSearches.map((r, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-4 cursor-pointer transition-colors"
                  onClick={() => handleRecentClick(r)}
                >
                  <div className="bg-gray-100 dark:bg-gray-700 p-2.5 rounded-full text-gray-500 dark:text-gray-400 shrink-0">
                    <FiClock size={16} />
                  </div>
                  <span className="text-gray-700 dark:text-gray-200 text-[15px] font-medium">
                    {r}
                  </span>
                </div>
              ))}
              <div
                className="px-6 py-2.5 mt-1 border-t border-gray-50 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/10 text-red-500 text-[13px] font-bold flex items-center gap-2 cursor-pointer transition-colors"
                onClick={clearHistory}
              >
                <FiTrash2 size={14} className="shrink-0" />
                Clear Recent History
              </div>
            </div>
          )}

          {/* Suggestions - shown when user types */}
          {query.trim() && suggestions.length > 0 && (
            <div className="flex flex-col max-h-96 overflow-y-auto">
              {suggestions.map((s, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3 hover:bg-blue-50 dark:hover:bg-gray-700/50 flex items-center gap-4 cursor-pointer transition-colors border-b last:border-0 border-gray-50 dark:border-gray-700/30"
                  onClick={() => handleSuggestionClick(s)}
                >
                  <div className="bg-blue-100 dark:bg-blue-900/50 p-2.5 rounded-full text-blue-600 dark:text-blue-400 shrink-0">
                    <FiMapPin size={16} />
                  </div>
                  <div className="overflow-hidden flex-1 min-w-0">
                    <div className="font-semibold text-gray-900 dark:text-gray-100 text-[15px] truncate leading-tight">
                      {s.name || s.display_name.split(",")[0]}
                    </div>
                    <div className="text-[13px] text-gray-500 dark:text-gray-400 truncate leading-tight">
                      {s.display_name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No Results */}
          {query.trim() && suggestions.length === 0 && !isSearching && (
            <div className="px-6 py-8 text-center">
              <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <FiSearch className="text-gray-400" size={24} />
              </div>
              <p className="text-gray-600 dark:text-gray-400 font-medium mb-1">
                No results found
              </p>
              <p className="text-[13px] text-gray-400 dark:text-gray-500">
                Try different keywords or press Enter
              </p>
            </div>
          )}

          {/* Loading */}
          {isSearching && (
            <div className="px-6 py-6 text-center">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Searching...
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
