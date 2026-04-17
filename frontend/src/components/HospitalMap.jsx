import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const hospitalIcon = new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
});

const userIcon = new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/64/64113.png",
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
});

function HospitalMap({ hospitals, userLocation }) {
    const center = userLocation
        ? [userLocation.lat, userLocation.lng]
        : [28.5355, 77.3910];

    return (
        <MapContainer
            center={center}
            zoom={12}
            style={{ height: "300px", borderRadius: "16px", marginBottom: "20px" }}
        >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

            {userLocation && (
                <>
                    <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                        <Popup>📍 Your Location</Popup>
                    </Marker>
                    <Circle
                        center={[userLocation.lat, userLocation.lng]}
                        radius={3000}
                        color="#2d6a4f"
                        fillColor="#2d6a4f"
                        fillOpacity={0.08}
                    />
                </>
            )}

            {hospitals.map((h, i) => (
                h.location?.lat && h.location?.lng && (
                    <Marker key={i} position={[h.location.lat, h.location.lng]} icon={hospitalIcon}>
                        <Popup>
                            <div style={{ minWidth: "160px" }}>
                                <strong>{h.name}</strong><br />
                                <span style={{ color: "#6b7280", fontSize: "12px" }}>{h.type}</span><br />
                                <span>⭐ {h.rating}</span>
                                {h.calculatedDistance && (
                                    <><br /><span>📍 {h.calculatedDistance.toFixed(2)} km away</span></>
                                )}
                            </div>
                        </Popup>
                    </Marker>
                )
            ))}
        </MapContainer>
    );
}

export default HospitalMap;