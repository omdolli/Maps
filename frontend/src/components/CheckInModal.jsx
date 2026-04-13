import React, { useState, useRef } from 'react';
import { FiX, FiCamera, FiMapPin } from 'react-icons/fi';

const EMOJIS = ['📍', '🍽️', '☕', '🎉', '😍', '⚠️', '💡', '🌧️', '🔥', '👋'];

const EMOJI_LABELS = {
  '📍': 'Here',
  '🍽️': 'Food',
  '☕': 'Cafe',
  '🎉': 'Party',
  '😍': 'Love it',
  '⚠️': 'Warning',
  '💡': 'Tip',
  '🌧️': 'Weather',
  '🔥': 'Hot',
  '👋': 'Hi!'
};

const CheckInModal = ({ location, onSubmit, onCancel, isLoading, error }) => {
  const [selectedEmoji, setSelectedEmoji] = useState('📍');
  const [message, setMessage] = useState('');
  const [photo, setPhoto] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  const charsLeft = 280 - message.length;
  const isOverLimit = charsLeft < 0;
  const isNearLimit = charsLeft <= 20 && charsLeft >= 0;

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('Photo must be under 2MB');
      setPhoto('');
      setPhotoPreview('');
      return;
    }
    setPhotoError('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhoto(reader.result);
      setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhoto('');
    setPhotoPreview('');
    setPhotoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = () => {
    if (!message.trim() || isOverLimit || photoError || isLoading) return;
    onSubmit({
      message: message.trim(),
      emoji: selectedEmoji,
      photo,
      lat: location.lat,
      lng: location.lng || location.lon,
      address: location.address || location.display_name || location.name || ''
    });
  };

  return (
    <div className="fixed inset-0 z-[2500] flex items-end md:items-center justify-center p-0 md:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={!isLoading ? onCancel : undefined}
      />

      {/* Modal card */}
      <div className="relative w-full md:max-w-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-md rounded-t-3xl md:rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/40 animate-slide-up overflow-hidden">
        {/* Gradient header bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 rounded-t-3xl md:rounded-t-3xl" />

        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Check In Here</h2>
              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                <FiMapPin size={10} />
                <span className="truncate max-w-[260px]">
                  {location.address || location.display_name || location.name || 'Selected location'}
                </span>
              </p>
            </div>
            <button
              onClick={!isLoading ? onCancel : undefined}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition"
            >
              <FiX size={20} />
            </button>
          </div>

          {/* Emoji Picker */}
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">How's the vibe?</p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => setSelectedEmoji(emoji)}
                  title={EMOJI_LABELS[emoji]}
                  className={`flex-shrink-0 flex flex-col items-center gap-1 p-2.5 rounded-2xl border-2 transition-all text-2xl
                    ${selectedEmoji === emoji
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30 scale-110 shadow-lg'
                      : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                >
                  {emoji}
                  <span className="text-[9px] font-semibold text-gray-400 dark:text-gray-500 leading-none">
                    {EMOJI_LABELS[emoji]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          <div className="relative">
            <textarea
              rows={3}
              maxLength={285}
              disabled={isLoading}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="What's happening here?"
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 outline-none resize-none focus:border-purple-400 dark:focus:border-purple-500 transition"
            />
            <span className={`absolute bottom-3 right-4 text-xs font-bold tabular-nums transition-colors
              ${isOverLimit ? 'text-red-500' : isNearLimit ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}
            >
              {charsLeft}
            </span>
          </div>

          {/* Photo Upload */}
          <div>
            {photoPreview ? (
              <div className="relative">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-full max-h-36 object-cover rounded-2xl border border-gray-200 dark:border-gray-700"
                />
                <button
                  onClick={removePhoto}
                  className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition"
                >
                  <FiX size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="w-full py-3 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl text-sm text-gray-400 dark:text-gray-500 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-500 transition flex items-center justify-center gap-2"
              >
                <FiCamera size={16} />
                Add Photo (optional)
              </button>
            )}
            {photoError && (
              <p className="text-red-500 text-xs font-semibold mt-1.5 ml-1">{photoError}</p>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>

          {/* Error toast */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold px-4 py-3 rounded-2xl">
              {error}
            </div>
          )}

          {/* Action Row */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={!isLoading ? onCancel : undefined}
              className="flex-1 py-3.5 rounded-2xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold transition text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isLoading || !message.trim() || isOverLimit || !!photoError}
              className="flex-2 flex-grow-[2] py-3.5 rounded-2xl font-black text-sm shadow-lg transition-all
                bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700
                text-white shadow-purple-500/30 hover:shadow-purple-500/50 hover:-translate-y-0.5
                disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none
                flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Checking in...
                </>
              ) : (
                <>Check In 📍</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckInModal;
