import React, { useState, useEffect } from 'react';
import { FiX, FiLoader } from 'react-icons/fi';

const MOODS = [
  { label: "Happy", icon: "😄" },
  { label: "Adventurous", icon: "🔥" },
  { label: "Hungry", icon: "🍽️" },
  { label: "Tired", icon: "😴" },
  { label: "Social", icon: "🎉" },
  { label: "Romantic", icon: "💕" },
  { label: "Productive", icon: "💼" },
  { label: "Bored", icon: "🎭" }
];

const MoodPicker = ({ 
  activeMood, 
  onMoodSelect, 
  moodLoading, 
  moodError, 
  clearMoodResults 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (activeMood) {
      setIsOpen(false);
    }
  }, [activeMood]);

  const handleMoodClick = (mood) => {
    onMoodSelect(mood.label);
  };

  const currentMoodObj = MOODS.find(m => m.label === activeMood);

  // Main floating button
  const ButtonEl = () => (
    <div className="relative z-[1000]">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="px-5 py-3 bg-white dark:bg-gray-800 rounded-full shadow-2xl flex items-center justify-center gap-2 font-bold text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 hover:scale-105 transition-transform"
      >
        {moodLoading ? (
          <><FiLoader className="animate-spin text-amber-500" /> Finding places...</>
        ) : activeMood ? (
          <>
             <span className="text-lg">{currentMoodObj?.icon}</span> {activeMood}
             <div 
               className="ml-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 flex items-center justify-center"
               onClick={(e) => { e.stopPropagation(); clearMoodResults(); }}
             >
               <FiX size={14} />
             </div>
          </>
        ) : (
          <>✨ How are you feeling?</>
        )}
      </button>

      {moodError && (
        <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-red-100 text-red-600 text-xs font-bold px-3 py-1.5 rounded-md shadow-md">
          {moodError}
        </div>
      )}
    </div>
  );

  // Expanded Grid
  const GridEl = () => (
    <div className="grid grid-cols-2 gap-2 p-4">
      {MOODS.map(mood => (
        <button
          key={mood.label}
          onClick={() => handleMoodClick(mood)}
          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all ${activeMood === mood.label ? 'bg-amber-100 border-amber-400 dark:bg-amber-900/30 dark:border-amber-500 text-amber-900 dark:text-amber-100' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'}`}
        >
          <span className="text-xl">{mood.icon}</span> 
          <span className="font-semibold text-sm">{mood.label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div className={`fixed z-[1000] ${isMobile ? 'bottom-2 right-4' : 'bottom-8 left-1/2 -translate-x-1/2'} flex flex-col items-center`}>
        {/* Desktop Expanded Popup */}
        {isOpen && !isMobile && (
          <div className="absolute bottom-16 w-80 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 mb-2 animate-fade-in">
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 dark:border-gray-800">
               <span className="font-black text-amber-600 dark:text-amber-400 tracking-tight">Pick a mood</span>
               <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-black dark:hover:text-white"><FiX /></button>
            </div>
            <GridEl />
          </div>
        )}
        
        <ButtonEl />
      </div>

      {/* Mobile Modal Overlay */}
      {isOpen && isMobile && (
        <div className="fixed inset-0 z-[2000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-fade-in">
             <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100 dark:border-gray-800">
               <span className="font-black text-amber-600 dark:text-amber-400 text-lg">Pick a mood</span>
               <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-black dark:hover:text-white bg-gray-100 dark:bg-gray-800 p-2 rounded-full"><FiX /></button>
            </div>
            <GridEl />
          </div>
        </div>
      )}
    </>
  );
};

export default MoodPicker;
