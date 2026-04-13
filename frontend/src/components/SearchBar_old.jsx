import React, { useState, useEffect, useRef } from "react";
import { FiSearch, FiX, FiClock, FiMapPin } from "react-icons/fi";
import { searchOSM } from "../services/api";

const SearchBar = ({ onSearch, isSearching, userLocation }) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem("maps_recent_searches");
    if (saved) setRecentSearches(JSON.parse(saved));
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!query.trim()) {
        setSuggestions([]);
        return;
      }
      try {
        // Call Nominatim directly for autocomplete
        let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=10`;

        // Strictly suggest places near the user's live location
        if (userLocation) {
          // Expand to ~55km bounding box and enforce bounding to guarantee local autocomplete
          url += `&viewbox=${userLocation.lon - 0.5},${userLocation.lat + 0.5},${userLocation.lon + 0.5},${userLocation.lat - 0.5}&bounded=1`;
        }

        const response = await fetch(url);
        const results = await response.json();
        // Limit to 10 meaningful suggestions
        setSuggestions(results.slice(0, 10));
      } catch (err) {
        console.error("Suggestion fetch error:", err);
        setSuggestions([]);
      }
    };

    // Debounce Nominatim API calls by 300ms - faster response
    const timer = setTimeout(() => {
      fetchSuggestions();
    }, 300);
    return () => clearTimeout(timer);
  }, [query, userLocation]);

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setShowDropdown(true);
  };

  const executeSearch = (searchQuery, resultObject = null) => {
    if (!searchQuery.trim()) return;

    let recents = [
      searchQuery,
      ...recentSearches.filter((q) => q !== searchQuery),
    ].slice(0, 5);
    setRecentSearches(recents);
    localStorage.setItem("maps_recent_searches", JSON.stringify(recents));

    setQuery(searchQuery);
    setShowDropdown(false);
    onSearch(searchQuery, resultObject);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  const clearSearch = () => {
    setQuery("");
    setSuggestions([]);
    setShowDropdown(true); // show recents
  };

  return (
    <div ref={wrapperRef} className="relative mb-6">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-center shadow-md bg-white overflow-hidden p-1.5 px-4 z-30 transition-all duration-300 border border-gray-100 dark:bg-gray-800 dark:border-gray-700 ${showDropdown && (query.trim() || recentSearches.length > 0) ? "rounded-t-3xl rounded-b-none shadow-lg border-b-white dark:border-b-gray-800" : "rounded-full hover:shadow-lg focus-within:shadow-lg focus-within:ring-2 focus-within:ring-blue-500/20 dark:focus-within:ring-blue-500/30"}`}
      >
        <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-full mr-3 text-blue-600 dark:text-blue-400">
          <FiSearch size={18} strokeWidth={2.5} />
        </div>
        <input
          type="text"
          placeholder="Search for places or addresses..."
          className="flex-1 py-3 text-[15px] font-medium outline-none text-gray-800 bg-transparent placeholder-gray-400 dark:text-gray-100 dark:placeholder-gray-500 placeholder:font-normal"
          value={query}
          onChange={handleQueryChange}
          onFocus={() => setShowDropdown(true)}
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
        <div className="absolute top-full left-0 right-0 bg-white rounded-b-3xl shadow-xl shadow-black/10 border-x border-b border-gray-100 overflow-hidden z-20 pt-1 pb-3 dark:bg-gray-800 dark:border-gray-700 -mt-[1px]">
          {!query.trim() && recentSearches.length > 0 && (
            <div className="mb-2">
              <div className="px-6 py-2 pb-3 text-[11px] font-extrabold text-gray-400 uppercase tracking-widest dark:text-gray-500 flex items-center gap-2">
                Recent Entries
              </div>
              {recentSearches.map((r, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3 hover:bg-gray-50 flex items-center gap-4 cursor-pointer dark:hover:bg-gray-700/50 transition-colors"
                  onClick={() => executeSearch(r)}
                >
                  <div className="bg-gray-100 dark:bg-gray-700 p-2.5 rounded-full text-gray-500 dark:text-gray-400 shrink-0">
                    <FiClock size={16} />
                  </div>
                  <span className="text-gray-700 font-medium dark:text-gray-200 text-[15px]">
                    {r}
                  </span>
                </div>
              ))}
            </div>
          )}

          {query.trim() && suggestions.length > 0 && (
            <div className="flex flex-col">
              {suggestions.map((s, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3 hover:bg-blue-50 flex items-center gap-4 cursor-pointer dark:hover:bg-gray-700/50 transition-colors border-b last:border-0 border-gray-50 dark:border-gray-700/30"
                  onClick={() =>
                    executeSearch(
                      s.name || s.display_name.split(",")[0] || query,
                      s,
                    )
                  }
                >
                  <div className="bg-blue-100 dark:bg-blue-900/50 p-2.5 rounded-full text-blue-600 dark:text-blue-400 shrink-0">
                    <FiMapPin size={16} />
                  </div>
                  <div className="overflow-hidden flex-1">
                    <div className="font-semibold text-gray-800 text-[15px] truncate dark:text-gray-100 leading-tight mb-0.5">
                      {s.name || s.display_name.split(",")[0]}
                    </div>
                    <div className="text-[13px] text-gray-500 truncate dark:text-gray-400 leading-tight">
                      {s.display_name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {query.trim() && suggestions.length === 0 && (
            <div className="px-6 py-6 text-[15px] text-gray-500 text-center dark:text-gray-400 font-medium">
              {isSearching ? (
                <span className="flex items-center justify-center gap-2 animate-pulse">
                  <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>{" "}
                  Searching...
                </span>
              ) : (
                <div>
                  <p className="mb-2">No suggestions found</p>
                  <p className="text-[13px] text-gray-400">
                    Try different keywords or press Enter to search
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
