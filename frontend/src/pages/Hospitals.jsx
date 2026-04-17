import React, { useState, useEffect } from "react";
import HospitalMap from "../components/HospitalMap";
import { useNavigate } from "react-router-dom";
import { getHospitals } from "../api/hospitals";

function Hospitals() {
    const [search, setSearch] = useState("");
    const [userLocation, setUserLocation] = useState(null);
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        navigator.geolocation.getCurrentPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => console.log("Location error:", err)
        );
    }, []);

    useEffect(() => {
        const fetchHospitals = async () => {
            try {
                const res = await getHospitals();
                setHospitals(res.data);
            } catch (err) {
                console.log("Error fetching hospitals:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchHospitals();
    }, []);

    const haversine = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) *
            Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const estimateWaitTime = (distanceKm) => {
        const mins = Math.max(5, Math.round(distanceKm * 2.5));
        return `${mins} mins`;
    };

    let filtered = hospitals
        .filter((h) => h.name.toLowerCase().includes(search.toLowerCase()))
        .map((h) => {
            if (userLocation && h.location?.lat && h.location?.lng) {
                const dist = haversine(
                    userLocation.lat, userLocation.lng,
                    h.location.lat, h.location.lng
                );
                return { ...h, calculatedDistance: dist, calculatedTime: estimateWaitTime(dist) };
            }
            return { ...h, calculatedDistance: null };
        })
        .sort((a, b) => {
            if (a.calculatedDistance === null) return 1;
            if (b.calculatedDistance === null) return -1;
            return a.calculatedDistance - b.calculatedDistance;
        });

    const hospitalImages = [
        "https://images.unsplash.com/photo-1586773860418-d37222d8fce3",
        "https://images.unsplash.com/photo-1576091160550-2173dba999ef",
        "https://images.unsplash.com/photo-1580281657527-47a5f9f21d3c",
        "https://images.unsplash.com/photo-1588776814546-ec7e7b68c45c",
        "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289",
        "https://images.unsplash.com/photo-1581595219315-a187dd40c322",
    ];

    return (
        <div style={{ padding: "30px", minHeight: "100vh" }}>
            <div style={{ marginBottom: "25px" }}>
                <h1 style={{ fontSize: "40px", fontWeight: "700" }}>Hospitals</h1>
                <p style={{ color: "#6b7280" }}>
                    {userLocation ? "📍 Sorted by distance from your location" : "Find premium care around you"}
                </p>
            </div>

            <input
                type="text"
                placeholder="Search facilities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                    padding: "12px 20px",
                    borderRadius: "25px",
                    border: "1px solid #ddd",
                    width: "300px",
                    marginBottom: "20px",
                    fontSize: "14px",
                }}
            />

            <HospitalMap hospitals={filtered} userLocation={userLocation} />

            {loading ? (
                <div style={{ textAlign: "center", padding: "60px", color: "#6b7280", fontSize: "18px" }}>
                    🏥 Loading hospitals...
                </div>
            ) : filtered.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px", color: "#6b7280", fontSize: "18px" }}>
                    No hospitals found
                </div>
            ) : (
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))",
                    gap: "20px",
                    marginTop: "20px",
                }}>
                    {filtered.map((h, index) => (
                        <div
                            key={h._id}
                            onClick={() => {
                                localStorage.setItem("selectedHospitalId", h._id);
                                navigate(`/hospital/${h._id}/departments`);
                            }}
                            style={{
                                display: "flex",
                                background: "#fff",
                                borderRadius: "20px",
                                overflow: "hidden",
                                boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
                                cursor: "pointer",
                                transition: "0.3s",
                                position: "relative",
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"}
                            onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                        >
                            {index === 0 && userLocation && (
                                <div style={{
                                    position: "absolute",
                                    top: "12px",
                                    left: "12px",
                                    backgroundColor: "#2d6a4f",
                                    color: "white",
                                    padding: "4px 10px",
                                    borderRadius: "20px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    zIndex: 1,
                                }}>
                                    📍 NEAREST
                                </div>
                            )}

                            <img
                                src={hospitalImages[index % hospitalImages.length]}
                                alt=""
                                style={{ width: "160px", objectFit: "cover" }}
                            />

                            <div style={{ padding: "20px", flex: 1 }}>
                                <h3 style={{ margin: "0 0 4px 0" }}>{h.name}</h3>
                                <p style={{ color: "#6b7280", margin: "0 0 4px 0", fontSize: "13px" }}>
                                    {h.address}
                                </p>
                                <p style={{ color: "#6b7280", margin: "0 0 12px 0", fontSize: "13px" }}>
                                    {h.type}
                                </p>

                                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                                    <span style={badgeStyle}>
                                        📍 {h.calculatedDistance !== null
                                            ? h.calculatedDistance.toFixed(2) + " km"
                                            : h.distance}
                                    </span>
                                    <span style={badgeStyle}>⭐ {h.rating}</span>
                                    <span style={badgeStyle}>
                                        ⏱ {h.calculatedTime || h.waitTime}
                                    </span>
                                </div>

                                <div style={{ marginTop: "10px" }}>
                                    <span style={{
                                        backgroundColor: "#f0f7f4",
                                        color: "#2d6a4f",
                                        padding: "4px 12px",
                                        borderRadius: "20px",
                                        fontSize: "12px",
                                        fontWeight: "600",
                                    }}>
                                        {h.departments?.length || 0} Departments
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const badgeStyle = {
    backgroundColor: "#f9f9f9",
    border: "1px solid #eee",
    padding: "4px 10px",
    borderRadius: "20px",
    fontSize: "13px",
};

export default Hospitals;