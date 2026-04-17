import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { createBooking } from "../api/booking";
import "../styles/booking.css";

// Matches backend SLOT_TIMES map exactly
const SLOTS = [
    { id: "S1", label: "09:00 AM", group: "Morning" },
    { id: "S2", label: "10:00 AM", group: "Morning" },
    { id: "S3", label: "11:00 AM", group: "Morning" },
    { id: "S4", label: "02:00 PM", group: "Afternoon" },
    { id: "S5", label: "03:00 PM", group: "Afternoon" },
    { id: "S6", label: "05:00 PM", group: "Evening" },
    { id: "S7", label: "06:00 PM", group: "Evening" },
];

const GROUPS = ["Morning", "Afternoon", "Evening"];

const isSlotDisabled = (slotId, dateIndex) => {
    if (dateIndex !== 0) return false;
    const slotTimes = { S1:"09:00",S2:"10:00",S3:"11:00",S4:"14:00",S5:"15:00",S6:"17:00",S7:"18:00" };
    const [hr, min] = slotTimes[slotId].split(":").map(Number);
    const slotTime = new Date();
    slotTime.setHours(hr, min, 0, 0);
    return slotTime < new Date();
};

export default function Booking() {
    const { doctorId } = useParams();
    const navigate = useNavigate();
    const [selectedDateIndex, setSelectedDateIndex] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [symptoms, setSymptoms] = useState("");
    const [showSuccess, setShowSuccess] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [tokenNumber, setTokenNumber] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        const stored = localStorage.getItem("user");
        if (stored) setUser(JSON.parse(stored));
    }, []);

    const getNextDays = () => {
        const days = [];
        for (let i = 0; i < 5; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            days.push({
                day: d.toLocaleDateString("en-US", { weekday: "short" }),
                date: d.toLocaleDateString("en-US", { day: "numeric", month: "short" }),
                fullDate: d,
            });
        }
        return days;
    };

    const dates = getNextDays();

    const handleBooking = async () => {
        if (!symptoms.trim()) { setError("Please describe your symptoms"); return; }
        if (!selectedSlot) { setError("Please select a time slot"); return; }
        if (!user) { setError("Please login first"); setTimeout(() => navigate("/login"), 1500); return; }

        setLoading(true);
        setError("");
        try {
            const distanceKm = parseFloat(localStorage.getItem("selectedHospitalDistance") || "5");
            const res = await createBooking({
                doctorId,
                hospitalId: localStorage.getItem("selectedHospitalId"),
                date: dates[selectedDateIndex].fullDate,
                symptoms,
                slot: selectedSlot,           // sends "S1", "S2" etc — matches backend
                distanceKm: isNaN(distanceKm) ? 5 : distanceKm,
            });
            setTokenNumber(res.data.tokenNumber);
            setShowSuccess(true);
        } catch (err) {
            setError(err.response?.data?.message || "Booking failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="booking-page">
            <style>{`
                @keyframes fadeInUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
                @keyframes popIn { 0%{transform:scale(0.8);opacity:0} 100%{transform:scale(1);opacity:1} }
            `}</style>

            <div style={{ animation: "fadeInUp 0.5s ease" }}>
                <h1 style={{ fontSize: "32px", fontWeight: "800", marginBottom: "6px" }}>Book Appointment</h1>
                <p style={{ color: "#6b7280", marginBottom: "30px" }}>Choose your preferred date and time slot</p>

                {!user && (
                    <div style={{ backgroundColor:"#fff3cd", color:"#856404", padding:"14px 20px", borderRadius:"12px", marginBottom:"20px", fontSize:"14px" }}>
                        ⚠️ You are not logged in. Please register first to confirm booking.
                    </div>
                )}
                {error && (
                    <div style={{ backgroundColor:"#fee2e2", color:"#dc2626", padding:"14px 20px", borderRadius:"12px", marginBottom:"20px", fontSize:"14px" }}>
                        ❌ {error}
                    </div>
                )}

                <div className="booking-card">
                    {/* Patient Info */}
                    <div className="section">
                        <h3 style={{ marginBottom:"16px", fontSize:"18px", fontWeight:"700" }}>👤 Patient Details</h3>
                        <input type="text" placeholder="Full Name" value={user?.name || ""} readOnly
                            style={{ backgroundColor:"#f9fafb", color:"#374151", fontWeight:"600", cursor:"not-allowed" }} />
                        <input type="text" placeholder="Email Address" value={user?.email || ""} readOnly
                            style={{ backgroundColor:"#f9fafb", color:"#374151", cursor:"not-allowed" }} />
                        <p style={{ color:"#9ca3af", fontSize:"13px", marginTop:"-8px" }}>ℹ️ Details auto-filled from your profile</p>
                    </div>

                    {/* Symptoms */}
                    <div className="section">
                        <h3 style={{ marginBottom:"16px", fontSize:"18px", fontWeight:"700" }}>🩺 Describe Your Symptoms</h3>
                        <textarea placeholder="Describe your problem in detail..." value={symptoms}
                            onChange={(e) => setSymptoms(e.target.value)} rows={4}
                            style={{ resize:"none", fontFamily:"inherit" }} />
                    </div>

                    {/* Date */}
                    <div className="section">
                        <h3 style={{ marginBottom:"16px", fontSize:"18px", fontWeight:"700" }}>📅 Select Date</h3>
                        <div className="date-row">
                            {dates.map((d, i) => (
                                <div key={i} className={`date-box ${selectedDateIndex === i ? "active" : ""}`}
                                    onClick={() => { setSelectedDateIndex(i); setSelectedSlot(null); }}
                                    style={{ textAlign:"center", transition:"all 0.2s ease" }}>
                                    <span style={{ fontSize:"13px", display:"block" }}>{d.day}</span>
                                    <strong style={{ fontSize:"15px" }}>{d.date}</strong>
                                    {i === 0 && (
                                        <span style={{ fontSize:"10px", backgroundColor: selectedDateIndex===0?"rgba(255,255,255,0.3)":"#e8f5e9", color: selectedDateIndex===0?"white":"#2d6a4f", padding:"1px 6px", borderRadius:"10px", display:"block", marginTop:"4px" }}>
                                            Today
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Slots */}
                    {GROUPS.map(group => (
                        <div className="section" key={group}>
                            <h3 style={{ marginBottom:"16px", fontSize:"15px", fontWeight:"600", color:"#374151", letterSpacing:"0.5px", textTransform:"uppercase" }}>
                                {group} Slots
                            </h3>
                            <div className="slot-grid">
                                {SLOTS.filter(s => s.group === group).map(slot => {
                                    const disabled = isSlotDisabled(slot.id, selectedDateIndex);
                                    const active = selectedSlot === slot.id;
                                    return (
                                        <button key={slot.id} disabled={disabled}
                                            onClick={() => !disabled && setSelectedSlot(slot.id)}
                                            style={{
                                                padding:"12px", borderRadius:"14px",
                                                border: active?"none":"1.5px solid #e0e0e0",
                                                backgroundColor: disabled?"#f5f5f5":active?"#2d6a4f":"white",
                                                color: disabled?"#bbb":active?"white":"#333",
                                                cursor: disabled?"not-allowed":"pointer",
                                                fontSize:"14px", fontWeight: active?"600":"400",
                                                transition:"all 0.2s ease",
                                                transform: active?"scale(1.05)":"scale(1)",
                                                boxShadow: active?"0 4px 15px rgba(45,106,79,0.3)":"none",
                                            }}>
                                            {slot.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {/* Summary */}
                    {selectedSlot && (
                        <div style={{ backgroundColor:"#f0f7f4", borderRadius:"14px", padding:"16px 20px", marginBottom:"20px", border:"1.5px solid #d1fae5" }}>
                            <p style={{ margin:0, fontWeight:"600", color:"#2d6a4f" }}>📋 Booking Summary</p>
                            <p style={{ margin:"6px 0 0", color:"#444", fontSize:"14px" }}>
                                📅 {dates[selectedDateIndex].day}, {dates[selectedDateIndex].date} &nbsp;|&nbsp;
                                ⏰ {SLOTS.find(s => s.id === selectedSlot)?.label}
                            </p>
                        </div>
                    )}

                    <button className="confirm-btn" onClick={handleBooking} disabled={loading}
                        style={{ fontSize:"16px", fontWeight:"700", opacity: loading?0.7:1 }}>
                        {loading ? "⏳ Booking..." : "✅ Confirm Booking"}
                    </button>
                </div>
            </div>

            {/* Success popup */}
            {showSuccess && (
                <div className="popup-overlay">
                    <div className="popup" style={{ animation:"popIn 0.4s ease", maxWidth:"400px", width:"90%" }}>
                        <div style={{ fontSize:"64px", marginBottom:"16px" }}>🎉</div>
                        <h2 style={{ color:"#2d6a4f", margin:"0 0 8px" }}>Appointment Booked!</h2>
                        <p style={{ color:"#6b7280", margin:"0 0 20px" }}>Your appointment has been successfully scheduled.</p>
                        <div style={{ backgroundColor:"#f0f7f4", borderRadius:"12px", padding:"16px", marginBottom:"20px", textAlign:"left" }}>
                            <p style={{ margin:"0 0 8px", fontSize:"14px" }}>👤 <strong>Patient:</strong> {user?.name}</p>
                            <p style={{ margin:"0 0 8px", fontSize:"14px" }}>📅 <strong>Date:</strong> {dates[selectedDateIndex].day}, {dates[selectedDateIndex].date}</p>
                            <p style={{ margin:"0 0 8px", fontSize:"14px" }}>⏰ <strong>Time:</strong> {SLOTS.find(s => s.id === selectedSlot)?.label}</p>
                            {tokenNumber && (
                                <p style={{ margin:0, fontSize:"14px" }}>🎫 <strong>Queue Token:</strong>{" "}
                                    <span style={{ backgroundColor:"#2d6a4f", color:"white", padding:"2px 10px", borderRadius:"20px", fontWeight:"700" }}>
                                        #{tokenNumber}
                                    </span>
                                </p>
                            )}
                        </div>
                        <div style={{ display:"flex", gap:"12px" }}>
                            <button onClick={() => navigate("/queue")}
                                style={{ flex:1, padding:"12px", backgroundColor:"#2d6a4f", color:"white", border:"none", borderRadius:"12px", cursor:"pointer", fontWeight:"600", fontSize:"14px" }}>
                                View Queue
                            </button>
                            <button onClick={() => { setShowSuccess(false); navigate("/hospitals"); }}
                                style={{ flex:1, padding:"12px", backgroundColor:"#f3f4f6", color:"#333", border:"none", borderRadius:"12px", cursor:"pointer", fontWeight:"600", fontSize:"14px" }}>
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
