import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { db, storage } from "./firebaseConfig";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const HERO_IMG =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=60";

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function App() {
  const [reporter, setReporter] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [sending, setSending] = useState(false);
  const [reports, setReports] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [coords, setCoords] = useState(null);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) =>
      setReports(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, []);

  const handleFile = (e) => setFile(e.target.files?.[0] || null);

  const resetForm = () => {
    setReporter("");
    setLocation("");
    setDescription("");
    setFile(null);
    setProgress(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!location.trim() || !description.trim()) {
      alert("Please provide location and description.");
      return;
    }

    setSending(true);
    try {
      let imageUrl = "";
      if (file) {
        const filename = `${Date.now()}_${file.name}`;
        const storageRef = ref(storage, `reports/${filename}`);
        const uploadTask = uploadBytesResumable(storageRef, file);
        await new Promise((resolve, reject) => {
          uploadTask.on(
            "state_changed",
            (snap) =>
              setProgress(
                Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
              ),
            reject,
            async () => {
              imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
              resolve();
            }
          );
        });
      }

      await addDoc(collection(db, "reports"), {
        reporter: reporter || "Anonymous",
        location,
        description,
        imageUrl,
        createdAt: serverTimestamp(),
        likes: 0,
        unlikes: 0,
        reposts: 0,
        coords,
      });

      resetForm();
      setShowModal(false);
    } catch (err) {
      console.error(err);
      alert("Error submitting report");
    } finally {
      setSending(false);
    }
  };

  const formatTime = (ts) => {
    try {
      if (!ts) return "Just now";
      if (ts.toDate) return ts.toDate().toLocaleString();
      return new Date(ts).toLocaleString();
    } catch {
      return "Just now";
    }
  };

  const detectLocation = async () => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported by your browser.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          const data = await res.json();
          const name =
            data.city ||
            data.locality ||
            data.principalSubdivision ||
            `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          setLocation(name);
        } catch (err) {
          console.error(err);
          setLocation(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
        setDetecting(false);
      },
      (err) => {
        console.warn(err);
        alert("Could not detect location. Please enter manually.");
        setDetecting(false);
      }
    );
  };

  useEffect(() => {
    if (showModal) detectLocation();
  }, [showModal]);

  const handleReaction = async (id, field) => {
    try {
      await updateDoc(doc(db, "reports", id), { [field]: increment(1) });
    } catch (err) {
      console.error("Failed to update reaction:", err);
    }
  };

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-300 ${
        darkMode ? "bg-[#0d1117] text-gray-200" : "bg-gray-50 text-gray-900"
      }`}
    >
      {/* HEADER */}
      <header className="flex justify-between items-center px-6 py-4 border-b border-gray-700">
        <h1 className="text-2xl font-bold text-indigo-400">LandWatch</h1>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="bg-gray-800 hover:bg-gray-700 text-sm text-gray-100 px-4 py-2 rounded-md shadow"
        >
          {darkMode ? "🌞 Light Mode" : "🌙 Dark Mode"}
        </button>
      </header>

      {/* HERO */}
      <section
        className="h-[45vh] flex items-center justify-center bg-cover bg-center relative"
        style={{
          backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.4)), url(${HERO_IMG})`,
        }}
      >
        <div className="text-center">
          <h2 className="text-5xl font-extrabold text-white drop-shadow-lg">
            Protect the Land 🌍
          </h2>
          <p className="text-gray-300 mt-3 text-lg max-w-xl mx-auto">
            Report. React. Rebuild — Together for a cleaner tomorrow.
          </p>
        </div>
      </section>

      {/* REPORTS */}
      <main className="max-w-6xl mx-auto p-6">
        <h3 className="text-xl font-semibold mb-4 text-indigo-400">
          Recent Reports
        </h3>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((r) => (
            <article
              key={r.id}
              className={`rounded-xl border ${
                darkMode
                  ? "border-gray-700 bg-[#161b22]"
                  : "border-gray-200 bg-white"
              } shadow hover:shadow-lg transition`}
            >
              {r.imageUrl ? (
                <img
                  src={r.imageUrl}
                  alt=""
                  className="w-full h-40 object-cover rounded-t-xl"
                />
              ) : (
                <div className="w-full h-40 bg-gray-800 flex items-center justify-center text-gray-500">
                  No Image
                </div>
              )}

              <div className="p-4">
                <h4 className="font-semibold text-indigo-400">{r.location}</h4>
                <p className="text-sm mt-2 line-clamp-3">{r.description}</p>
                <p className="text-xs text-gray-400 mt-2">
                  By {r.reporter} • {formatTime(r.createdAt)}
                </p>

                <div className="flex justify-between mt-4 text-sm">
                  <button
                    onClick={() => handleReaction(r.id, "likes")}
                    className="hover:text-indigo-400"
                  >
                    👍 {r.likes || 0}
                  </button>
                  <button
                    onClick={() => handleReaction(r.id, "unlikes")}
                    className="hover:text-red-400"
                  >
                    👎 {r.unlikes || 0}
                  </button>
                  <button
                    onClick={() => handleReaction(r.id, "reposts")}
                    className="hover:text-green-400"
                  >
                    🔁 {r.reposts || 0}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* MAP VIEW */}
        <div className="mt-16">
          <h3 className="text-xl font-semibold mb-4 text-indigo-400">
            Map View
          </h3>
          <div className="rounded-xl overflow-hidden shadow border border-gray-700 h-[400px]">
            <MapContainer
              center={[-1.286389, 36.817223]}
              zoom={7}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="© OpenStreetMap contributors"
              />
              {reports
                .filter((r) => r.coords)
                .map((r) => (
                  <Marker key={r.id} position={[r.coords.lat, r.coords.lng]}>
                    <Popup>
                      <strong>{r.location}</strong>
                      <br />
                      {r.description}
                      <br />
                      Reported by {r.reporter}
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>
          </div>
        </div>
      </main>

      {/* FAB */}
      <button
        onClick={() => setShowModal(true)}
        className="fixed bottom-6 right-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg w-14 h-14 flex items-center justify-center text-3xl"
      >
        +
      </button>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="bg-[#161b22] text-gray-200 rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-white"
            >
              ✕
            </button>
            <h3 className="text-lg font-semibold mb-4 text-indigo-400">
              Report an Issue
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Your Name (optional)"
                value={reporter}
                onChange={(e) => setReporter(e.target.value)}
                className="w-full rounded-md bg-[#0d1117] border border-gray-700 p-2 focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                placeholder={
                  detecting ? "Detecting..." : "Location (auto-filled)"
                }
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-md bg-[#0d1117] border border-gray-700 p-2 focus:ring-2 focus:ring-indigo-500"
              />
              <textarea
                rows={4}
                placeholder="Describe the issue..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md bg-[#0d1117] border border-gray-700 p-2 focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="file"
                onChange={handleFile}
                accept="image/*"
                className="w-full text-sm"
              />

              {progress > 0 && (
                <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 rounded-md text-white font-semibold transition"
              >
                {sending ? "Submitting..." : "Submit Report"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
