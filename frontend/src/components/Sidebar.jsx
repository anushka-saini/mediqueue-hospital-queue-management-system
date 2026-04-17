import {
    Home, Building2, Stethoscope, Clock,
    User, LayoutDashboard, HeartPulse,
    UserCog, LogIn, LogOut
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { getMyQueue, markEmergency } from "../api/queue";
import "../styles/sidebar.css";

function Sidebar() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const [showEmergencyModal, setShowEmergencyModal] = useState(false);
    const [emergencyStep, setEmergencyStep] = useState(1);
    const [emergencyReason, setEmergencyReason] = useState("");
    const [emergencyName, setEmergencyName] = useState("");
    const [suggestedDoctors, setSuggestedDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const menuItems = [
        { path: "/", label: "Home", icon: Home },
        ...(user?.role === "patient" || !user ? [
            { path: "/hospitals", label: "Hospitals", icon: Building2 },
            { path: "/triage", label: "Triage", icon: Stethoscope },
            { path: "/queue", label: "Queue", icon: Clock },
            { path: "/profile", label: "Profile", icon: User },
        ] : []),
        ...(user?.role === "doctor" ? [
            { path: "/doctor", label: "Doctor Panel", icon: UserCog },
            { path: "/profile", label: "Profile", icon: User },
        ] : []),
        ...(user?.role === "admin" ? [
            { path: "/admin", label: "Admin Panel", icon: LayoutDashboard },
            { path: "/profile", label: "Profile", icon: User },
        ] : []),
        ...(user?.role === "reception" ? [
            { path: "/reception", label: "Reception Panel", icon: UserCog },
        ] : []),
    ];

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    const handleEmergencyClick = () => {
        if (!user) { navigate("/login"); return; }
        // ✅ Admin shouldn't use emergency
        if (user.role === "admin") return;
        setShowEmergencyModal(true);
        setEmergencyStep(1);
        setEmergencyReason("");
        setEmergencyName(user?.name || "");
        setError("");
        setSuggestedDoctors([]);
        setSelectedDoctor(null);
    };

    const getDeptFromSymptom = (text) => {
        text = text.toLowerCase();
        if (text.includes("chest") || text.includes("heart")) return "Cardiology";
        if (text.includes("head") || text.includes("brain") || text.includes("neuro")) return "Neurology";
        if (text.includes("bone") || text.includes("joint") || text.includes("knee") || text.includes("back")) return "Orthopedic";
        if (text.includes("skin") || text.includes("rash")) return "Dermatology";
        if (text.includes("ear") || text.includes("nose") || text.includes("throat")) return "ENT";
        if (text.includes("tooth") || text.includes("dental")) return "Dental";
        if (text.includes("child") || text.includes("baby")) return "Pediatrics";
        if (text.includes("cancer") || text.includes("tumor")) return "Oncology";
        return "General Physician";
    };

    const handleFindDoctors = async () => {
        if (!emergencyReason.trim()) { setError("Please describe your emergency"); return; }
        if (!emergencyName.trim()) { setError("Please enter your name"); return; }
        setLoading(true);
        setError("");
        try {
            const dept = getDeptFromSymptom(emergencyReason);
            const { getHospitals } = await import("../api/hospitals");
            const { getDoctorsByDepartment } = await import("../api/doctors");
            const hospitalsRes = await getHospitals();
            const hospitals = hospitalsRes.data;

            const allDoctors = [];
            for (const hospital of hospitals.slice(0, 5)) {
                try {
                    const doctorsRes = await getDoctorsByDepartment(hospital._id, dept);
                    if (doctorsRes.data.length > 0) {
                        const topDoctor = doctorsRes.data.sort((a, b) => b.rating - a.rating)[0];
                        allDoctors.push({
                            ...topDoctor,
                            hospitalName: hospital.name,
                            hospitalId: hospital._id,
                            department: dept,
                        });
                    }
                } catch (e) { }
            }

            if (allDoctors.length === 0) {
                const doctorsRes = await getDoctorsByDepartment(hospitals[0]._id, "General Physician");
                allDoctors.push({
                    ...doctorsRes.data[0],
                    hospitalName: hospitals[0].name,
                    hospitalId: hospitals[0]._id,
                    department: "General Physician",
                });
            }

            setSuggestedDoctors(allDoctors.slice(0, 3));
            setEmergencyStep(3);
        } catch (err) {
            setError("Failed to find doctors. Please go to hospitals directly.");
        } finally {
            setLoading(false);
        }
    };

    const handleEmergencyBook = async (doctor) => {
        setLoading(true);
        setError("");
        try {
            const { createBooking } = await import("../api/booking");
            const bookingRes = await createBooking({
                doctorId: doctor._id,
                hospitalId: doctor.hospitalId,
                date: new Date(),
                symptoms: emergencyReason,
                slot: "Emergency",
            });

            const queueEntry = bookingRes.data.queueEntry;
            if (!queueEntry || !queueEntry._id) throw new Error("Queue entry not created");

            await markEmergency(queueEntry._id, emergencyReason);
            setSelectedDoctor(doctor);
            setEmergencyStep(4);
        } catch (err) {
            const msg = err.response?.data?.message || err.message;
            if (msg.includes("already have an active")) {
                setError("You already have an active appointment! Cancel it first from the Queue page.");
            } else {
                setError("Booking failed: " + msg);
            }
        } finally {
            setLoading(false);
        }
    };

    const emergencyReasons = [
        "Severe chest pain", "Difficulty breathing", "High fever (104°F+)",
        "Severe bleeding", "Loss of consciousness",
        "Severe allergic reaction", "Other critical condition",
    ];

    return (
        <div className="sidebar">
            <div className="logo">
                <div className="logo-icon"><HeartPulse size={24} /></div>
                <h2>MediQueue</h2>
            </div>

            {user && (
                <div style={{
                    margin: "0 12px 16px", padding: "12px 16px",
                    backgroundColor: "#f0f7f4", borderRadius: "14px",
                    display: "flex", alignItems: "center", gap: "10px",
                }}>
                    <div style={{
                        width: "36px", height: "36px", borderRadius: "50%",
                        backgroundColor: user.role === "admin" ? "#7c3aed" : "#2d6a4f",
                        color: "white", display: "flex", alignItems: "center",
                        justifyContent: "center", fontWeight: "700", fontSize: "16px", flexShrink: 0,
                    }}>
                        {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ overflow: "hidden" }}>
                        <p style={{ margin: 0, fontWeight: "700", fontSize: "13px", color: "#1a1a1a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {user.name}
                        </p>
                        <p style={{ margin: 0, fontSize: "11px", color: user.role === "admin" ? "#7c3aed" : "#6b7280", textTransform: "capitalize", fontWeight: user.role === "admin" ? "700" : "400" }}>
                            {user.role === "admin" ? "🛡️ Admin" : user.role}
                        </p>
                    </div>
                </div>
            )}

            <div className="menu">
                {menuItems.map((item, index) => {
                    const Icon = item.icon;
                    return (
                        <NavLink
                            key={index}
                            to={item.path}
                            className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}
                        >
                            <Icon size={20} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </div>

            <div style={{ padding: "12px" }}>
                {user ? (
                    <button onClick={handleLogout} style={{
                        width: "100%", padding: "12px",
                        backgroundColor: "#fee2e2", color: "#dc2626",
                        border: "none", borderRadius: "12px", cursor: "pointer",
                        fontWeight: "600", fontSize: "14px",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                    }}>
                        <LogOut size={16} /> Logout
                    </button>
                ) : (
                    <button onClick={() => navigate("/login")} style={{
                        width: "100%", padding: "12px",
                        backgroundColor: "#2d6a4f", color: "white",
                        border: "none", borderRadius: "12px", cursor: "pointer",
                        fontWeight: "600", fontSize: "14px",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                    }}>
                        <LogIn size={16} /> Login
                    </button>
                )}
            </div>

            {/* ✅ Hide emergency button for admin */}
            {user?.role !== "admin" && (
                <div className="emergency-btn" onClick={handleEmergencyClick} style={{ cursor: "pointer" }}>
                    🚨 Emergency
                </div>
            )}

            {/* EMERGENCY MODAL - unchanged */}
            {showEmergencyModal && (
                <div style={{
                    position: "fixed", top: 0, left: 0,
                    width: "100%", height: "100%",
                    backgroundColor: "rgba(0,0,0,0.6)", zIndex: 9999,
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                    <div style={{
                        backgroundColor: "white", borderRadius: "24px",
                        padding: "36px", maxWidth: "500px", width: "90%",
                        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
                        maxHeight: "90vh", overflowY: "auto",
                    }}>
                        {emergencyStep === 1 && (
                            <>
                                <div style={{ textAlign: "center", marginBottom: "24px" }}>
                                    <div style={{ fontSize: "56px", marginBottom: "12px" }}>🚨</div>
                                    <h2 style={{ margin: "0 0 8px", color: "#dc2626", fontSize: "22px" }}>Emergency Alert</h2>
                                    <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>This feature is for genuine medical emergencies only</p>
                                </div>
                                <div style={{ backgroundColor: "#fee2e2", borderRadius: "14px", padding: "16px 20px", marginBottom: "16px" }}>
                                    <p style={{ margin: "0 0 8px", fontWeight: "700", color: "#dc2626", fontSize: "14px" }}>⚠️ Rules & Consequences of misuse:</p>
                                    <ul style={{ margin: 0, paddingLeft: "20px", color: "#374151", fontSize: "13px", lineHeight: "2" }}>
                                        <li>Only use for genuine life-threatening emergencies</li>
                                        <li>Misuse will result in account suspension</li>
                                        <li>You will be removed from the queue permanently</li>
                                        <li>Affects genuine emergency patients who need help</li>
                                        <li>Legal action may be taken in severe misuse cases</li>
                                        <li>Your activity is logged and monitored</li>
                                    </ul>
                                </div>
                                <div style={{ backgroundColor: "#f0f7f4", borderRadius: "14px", padding: "14px 20px", marginBottom: "20px" }}>
                                    <p style={{ margin: 0, fontSize: "13px", color: "#2d6a4f", fontWeight: "600" }}>✅ What happens after emergency:</p>
                                    <ul style={{ margin: "8px 0 0", paddingLeft: "20px", color: "#374151", fontSize: "13px", lineHeight: "1.8" }}>
                                        <li>Best doctor for your condition is suggested</li>
                                        <li>You are automatically placed at TOP of queue</li>
                                        <li>Doctor is notified of your emergency</li>
                                    </ul>
                                </div>
                                <div style={{ display: "flex", gap: "12px" }}>
                                    <button onClick={() => setShowEmergencyModal(false)} style={{ flex: 1, padding: "13px", backgroundColor: "#f3f4f6", color: "#374151", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>Cancel</button>
                                    <button onClick={() => setEmergencyStep(2)} style={{ flex: 1, padding: "13px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>I Understand →</button>
                                </div>
                            </>
                        )}

                        {emergencyStep === 2 && (
                            <>
                                <div style={{ textAlign: "center", marginBottom: "24px" }}>
                                    <div style={{ fontSize: "40px", marginBottom: "12px" }}>🩺</div>
                                    <h2 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: "800" }}>Tell Us About Your Emergency</h2>
                                    <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>We'll find the best doctor for you immediately</p>
                                </div>
                                <div style={{ marginBottom: "16px" }}>
                                    <label style={{ fontSize: "13px", fontWeight: "600", color: "#374151", display: "block", marginBottom: "6px" }}>Your Name</label>
                                    <input value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} placeholder="Enter your full name" style={{ width: "100%", padding: "12px 16px", borderRadius: "12px", border: "1.5px solid #e5e7eb", fontSize: "14px", fontFamily: "inherit", boxSizing: "border-box" }} />
                                </div>
                                <div style={{ marginBottom: "16px" }}>
                                    <label style={{ fontSize: "13px", fontWeight: "600", color: "#374151", display: "block", marginBottom: "8px" }}>Select Your Emergency</label>
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                                        {emergencyReasons.map((reason) => (
                                            <button key={reason} onClick={() => setEmergencyReason(reason)} style={{ padding: "8px 14px", borderRadius: "20px", fontSize: "13px", border: "1.5px solid", borderColor: emergencyReason === reason ? "#dc2626" : "#e5e7eb", backgroundColor: emergencyReason === reason ? "#fee2e2" : "white", color: emergencyReason === reason ? "#dc2626" : "#374151", cursor: "pointer", fontWeight: "500" }}>
                                                {reason}
                                            </button>
                                        ))}
                                    </div>
                                    <textarea placeholder="Or describe in your own words..." value={emergencyReason} onChange={(e) => setEmergencyReason(e.target.value)} rows={3} style={{ width: "100%", padding: "12px 16px", borderRadius: "12px", border: "1.5px solid #e5e7eb", fontSize: "14px", fontFamily: "inherit", resize: "none", boxSizing: "border-box" }} />
                                </div>
                                {error && <div style={{ backgroundColor: "#fee2e2", color: "#dc2626", padding: "10px 14px", borderRadius: "10px", fontSize: "13px", marginBottom: "12px" }}>{error}</div>}
                                <div style={{ display: "flex", gap: "12px" }}>
                                    <button onClick={() => setEmergencyStep(1)} style={{ flex: 1, padding: "13px", backgroundColor: "#f3f4f6", color: "#374151", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>Back</button>
                                    <button onClick={handleFindDoctors} disabled={loading} style={{ flex: 2, padding: "13px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "700", fontSize: "14px", opacity: loading ? 0.7 : 1 }}>
                                        {loading ? "Finding doctors..." : "🔍 Find Best Doctor →"}
                                    </button>
                                </div>
                            </>
                        )}

                        {emergencyStep === 3 && (
                            <>
                                <div style={{ textAlign: "center", marginBottom: "20px" }}>
                                    <div style={{ fontSize: "40px", marginBottom: "12px" }}>👨‍⚕️</div>
                                    <h2 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: "800" }}>Best Doctors For You</h2>
                                    <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>Based on your symptoms: <strong>{emergencyReason}</strong></p>
                                </div>
                                {error && <div style={{ backgroundColor: "#fee2e2", color: "#dc2626", padding: "10px 14px", borderRadius: "10px", fontSize: "13px", marginBottom: "12px" }}>{error}</div>}
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
                                    {suggestedDoctors.map((doctor, i) => (
                                        <div key={i} style={{ padding: "16px", borderRadius: "14px", border: "1.5px solid #e5e7eb", backgroundColor: i === 0 ? "#f0f7f4" : "white" }}>
                                            {i === 0 && <span style={{ backgroundColor: "#2d6a4f", color: "white", padding: "2px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "700", marginBottom: "8px", display: "inline-block" }}>⭐ BEST MATCH</span>}
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <div>
                                                    <p style={{ margin: "0 0 2px", fontWeight: "700", fontSize: "15px" }}>{doctor.name}</p>
                                                    <p style={{ margin: "0 0 2px", color: "#6b7280", fontSize: "13px" }}>{doctor.department} • ⭐ {doctor.rating}</p>
                                                    <p style={{ margin: 0, color: "#9ca3af", fontSize: "12px" }}>🏥 {doctor.hospitalName}</p>
                                                </div>
                                                <button onClick={() => handleEmergencyBook(doctor)} disabled={loading} style={{ padding: "10px 16px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "13px", opacity: loading ? 0.7 : 1 }}>
                                                    {loading ? "..." : "Book 🚨"}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div style={{ display: "flex", gap: "12px" }}>
                                    <button onClick={() => setEmergencyStep(2)} style={{ flex: 1, padding: "12px", backgroundColor: "#f3f4f6", color: "#374151", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>Back</button>
                                    <button onClick={() => { setShowEmergencyModal(false); navigate("/hospitals"); }} style={{ flex: 1, padding: "12px", backgroundColor: "#2d6a4f", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>Browse All →</button>
                                </div>
                            </>
                        )}

                        {emergencyStep === 4 && (
                            <div style={{ textAlign: "center" }}>
                                <div style={{ fontSize: "64px", marginBottom: "16px" }}>✅</div>
                                <h2 style={{ margin: "0 0 8px", color: "#2d6a4f", fontSize: "22px", fontWeight: "800" }}>Emergency Booked!</h2>
                                <p style={{ color: "#6b7280", margin: "0 0 20px", fontSize: "14px" }}>
                                    You have been booked with <strong>{selectedDoctor?.name}</strong> at <strong>{selectedDoctor?.hospitalName}</strong>
                                </p>
                                <div style={{ backgroundColor: "#fee2e2", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
                                    <p style={{ margin: "0 0 4px", fontWeight: "700", color: "#dc2626", fontSize: "15px" }}>🚨 You are at TOP of queue!</p>
                                    <p style={{ margin: 0, color: "#374151", fontSize: "13px" }}>Doctor has been notified. Please proceed to hospital immediately.</p>
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    <button onClick={() => { setShowEmergencyModal(false); navigate("/queue"); }} style={{ width: "100%", padding: "14px", backgroundColor: "#2d6a4f", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "700", fontSize: "15px" }}>View My Queue Position</button>
                                    <button onClick={() => setShowEmergencyModal(false)} style={{ width: "100%", padding: "14px", backgroundColor: "#f3f4f6", color: "#374151", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}>Close</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Sidebar;