import React, { useState, useEffect } from "react";

const ReportModal = ({ isOpen, onClose, onSubmit }) => {
  const [location, setLocation] = useState("");
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Automatically detect GPS when modal opens
  useEffect(() => {
    if (isOpen) handleDetectLocation();
  }, [isOpen]);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      // Autofill location using GPS
useEffect(() => {
  if (showModal) {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          // Use a reverse geocoding API (like OpenStreetMap)
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
            );
            const data = await res.json();
            const place = data.address?.county || data.display_name || "";
            setLocation(place);
          } catch (e) {
            console.error("Failed to fetch location:", e);
          }
        },
        (err) => console.warn("GPS permission denied or unavailable:", err),
        { enableHighAccuracy: true }
      );
    } else {
      console.warn("Geolocation not supported");
    }
  }
}, 
[showModal]);

      return;
    }

    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const coordsText = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const place = data.display_name || coordsText;
          setLocation(place);
        } catch (err) {
          console.error("Error fetching location:", err);
          setLocation(coordsText);
        } finally {
          setLoadingLocation(false);
        }
      },
      (err) => {
        alert("Unable to retrieve location. Please allow GPS access.");
        setLoadingLocation(false);
      }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ location });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-2xl shadow-xl w-96">
        <h2 className="text-xl font-bold mb-4 text-gray-800">
          Report Land Issue
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="flex justify-end mb-1">
  <button
    type="button"
    onClick={autofillLocation}
    className="text-sm text-indigo-600 hover:text-indigo-800"
  >
    📍 Use my current location
  </button>
</div>


          <label className="block mb-2 text-gray-700 font-medium">
            Detected Location
          </label>
          <input
            type="text"
            className="w-full border rounded-md p-2 mb-4"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={
              loadingLocation
                ? "Detecting location..."
                : "Location will appear here"
            }
            disabled={loadingLocation}
          />

          <button
            type="button"
            onClick={handleDetectLocation}
            className="bg-blue-600 text-white py-2 px-3 rounded-md text-sm mb-3 hover:bg-blue-700"
          >
            {loadingLocation ? "Detecting..." : "🔄 Refresh Location"}
          </button>

          <div className="flex justify-between mt-3">
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md"
            >
              Submit Report
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
