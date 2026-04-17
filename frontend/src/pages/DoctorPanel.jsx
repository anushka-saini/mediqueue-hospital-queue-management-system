import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSmartQueue, getNextPatient, updateStatus, skipPatient, confirmEmergency } from "../api/queue";
import "../styles/doctor.css";

function DoctorPanel() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [queue, setQueue] = useState([]);
    const [nextPatient, setNextPatient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [showEmergencyAlert, setShowEmergencyAlert] = useState(false);
    const [pendingEmergencies, setPendingEmergencies] = useState([]);

    useEffect(() => {
        const stored = localStorage.getItem("user");
        if (!stored) { navigate("/login"); return; }
        const parsedUser = JSON.parse(stored);
        if (parsedUser.role !== "doctor") { navigate("/"); return; }
        setUser(parsedUser);
        fetchQueue(parsedUser.id);
        const interval = setInterval(() => fetchQueue(parsedUser.id), 8000);
        return () => clearInterval(interval);
    }, []);

    const fetchQueue = async (doctorId) => {
        try {
            const [queueRes, nextRes] = await Promise.allSettled([
                getSmartQueue(doctorId),
                getNextPatient(doctorId),
            ]);
            if (queueRes.status === "fulfilled") {
                const q = queueRes.value.data;
                setQueue(q);
                const unconfirmedEmergencies = q.filter(
                    (p) => p.isEmergency && !p.emergencyConfirmed && p.status === "waiting"
                );
                if (unconfirmedEmergencies.length > 0) {
                    setPendingEmergencies(unconfirmedEmergencies);
                    setShowEmergencyAlert(true);
                }
            }
            if (nextRes.status === "fulfilled") setNextPatient(nextRes.value.data);
            else setNextPatient(null);
        } catch (err) {
            console.log("Queue fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCallNext = async () => {
        if (!nextPatient) return;
        setActionLoading(true);
        try {
            await updateStatus(nextPatient._id, "in-progress");
            await fetchQueue(user.id);
        } catch (err) {
            console.log("Error:", err);
        } finally {
            setActionLoading(false);
        }
    };

    const handleComplete = async (id) => {
        setActionLoading(true);
        try {
            await updateStatus(id, "done");
            await fetchQueue(user.id);
        } catch (err) {
            console.log("Error:", err);
        } finally {
            setActionLoading(false);
        }
    };

    const handleSkip = async (id) => {
        setActionLoading(true);
        try {
            await skipPatient(id);
            await fetchQueue(user.id);
        } catch (err) {
            console.log("Error:", err);
        } finally {
            setActionLoading(false);
        }
    };

    const handleConfirmEmergency = async (id) => {
        setActionLoading(true);
        try {
            await confirmEmergency(id);
            setPendingEmergencies(prev => prev.filter(e => e._id !== id));
            if (pendingEmergencies.length <= 1) setShowEmergencyAlert(false);
            await fetchQueue(user.id);
        } catch (err) {
            console.log("Error:", err);
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectEmergency = async (id) => {
        setActionLoading(true);
        try {
            await skipPatient(id);
            setPendingEmergencies(prev => prev.filter(e => e._id !== id));
            if (pendingEmergencies.length <= 1) setShowEmergencyAlert(false);
            await fetchQueue(user.id);
        } catch (err) {
            console.log("Error:", err);
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) return (
        <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
            Loading...
        </div>
    );

    const waitingCount = queue.filter(q => q.status === "waiting").length;
    const arrivedCount = queue.filter(q => q.hasArrived).length;
    const emergencyCount = queue.filter(q => q.isEmergency && !q.emergencyConfirmed).length;
    const servingPatient = queue.find(q => q.status === "in-progress");

    return (
        <div className="doctor-page">
            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
      `}</style>

            {/* EMERGENCY POPUP */}
            {showEmergencyAlert && pendingEmergencies.length > 0 && (
                <div style={{
                    position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
                    backgroundColor: "rgba(0,0,0,0.7)", zIndex: 9999,
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                    <div style={{
                        backgroundColor: "white", borderRadius: "24px",
                        padding: "36px", maxWidth: "480px", width: "90%",
                        boxShadow: "0 20px 60px rgba(220,38,38,0.3)",
                        border: "3px solid #dc2626",
                        animation: "shake 0.5s ease",
                    }}>
                        <div style={{ textAlign: "center", marginBottom: "24px" }}>
                            <div style={{ fontSize: "64px", marginBottom: "12px" }}>🚨</div>
                            <h2 style={{ margin: "0 0 8px", color: "#dc2626", fontSize: "24px", fontWeight: "800" }}>
                                EMERGENCY PATIENT!
                            </h2>
                            <p style={{ color: "#374151", margin: 0, fontSize: "15px" }}>
                                A patient has reported an emergency and needs immediate attention.
                            </p>
                        </div>

                        {pendingEmergencies.map((emergency, i) => (
                            <div key={emergency._id} style={{
                                backgroundColor: "#fff5f5", borderRadius: "16px",
                                padding: "20px", marginBottom: "16px",
                                border: "2px solid #dc2626",
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                                    <div>
                                        <p style={{ margin: "0 0 4px", fontWeight: "800", fontSize: "18px", color: "#1a1a1a" }}>
                                            {emergency.patient?.name || "Patient"}
                                        </p>
                                        <p style={{ margin: "0 0 4px", color: "#6b7280", fontSize: "13px" }}>
                                            Token #{emergency.tokenNumber}
                                        </p>
                                        <p style={{ margin: 0, color: "#dc2626", fontSize: "14px", fontWeight: "600" }}>
                                            🚨 {emergency.emergencyReason}
                                        </p>
                                    </div>
                                    <span style={{
                                        backgroundColor: "#fee2e2", color: "#dc2626",
                                        padding: "4px 12px", borderRadius: "20px",
                                        fontSize: "12px", fontWeight: "700",
                                    }}>
                                        EMERGENCY
                                    </span>
                                </div>

                                <div style={{ display: "flex", gap: "10px" }}>
                                    <button
                                        onClick={() => handleConfirmEmergency(emergency._id)}
                                        disabled={actionLoading}
                                        style={{
                                            flex: 2, padding: "12px",
                                            backgroundColor: "#dc2626", color: "white",
                                            border: "none", borderRadius: "12px",
                                            cursor: "pointer", fontWeight: "700", fontSize: "14px",
                                            opacity: actionLoading ? 0.7 : 1,
                                        }}
                                    >
                                        ✅ Confirm Emergency — Move to Top
                                    </button>
                                    <button
                                        onClick={() => handleRejectEmergency(emergency._id)}
                                        disabled={actionLoading}
                                        style={{
                                            flex: 1, padding: "12px",
                                            backgroundColor: "#f3f4f6", color: "#374151",
                                            border: "none", borderRadius: "12px",
                                            cursor: "pointer", fontWeight: "600", fontSize: "14px",
                                        }}
                                    >
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))}

                        <button
                            onClick={() => setShowEmergencyAlert(false)}
                            style={{
                                width: "100%", padding: "12px",
                                backgroundColor: "#f3f4f6", color: "#374151",
                                border: "none", borderRadius: "12px",
                                cursor: "pointer", fontWeight: "600", fontSize: "14px",
                            }}
                        >
                            Review Later
                        </button>
                    </div>
                </div>
            )}

            <div className="doctor-header fade-in">
                <h1>Doctor Panel</h1>
                <p>Welcome, {user?.name} — {user?.hospitalName} — {user?.specialization}</p>
            </div>

            {/* EMERGENCY BANNER */}
            {emergencyCount > 0 && (
                <div
                    onClick={() => setShowEmergencyAlert(true)}
                    style={{
                        backgroundColor: "#fee2e2", borderRadius: "16px",
                        padding: "16px 24px", marginBottom: "24px",
                        display: "flex", alignItems: "center", gap: "12px",
                        border: "2px solid #dc2626", cursor: "pointer",
                        animation: "pulse 1.5s infinite",
                    }}
                >
                    <span style={{ fontSize: "28px" }}>🚨</span>
                    <div style={{ flex: 1 }}>
                        <p style={{ margin: "0 0 2px", fontWeight: "700", color: "#dc2626", fontSize: "16px" }}>
                            {emergencyCount} Emergency Alert{emergencyCount > 1 ? "s" : ""}!
                        </p>
                        <p style={{ margin: 0, color: "#374151", fontSize: "13px" }}>
                            Click to review and confirm emergency patients
                        </p>
                    </div>
                    <span style={{
                        backgroundColor: "#dc2626", color: "white",
                        padding: "6px 16px", borderRadius: "20px",
                        fontSize: "13px", fontWeight: "700",
                    }}>
                        Review Now →
                    </span>
                </div>
            )}

            {/* STATS */}
            <div style={{
                display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
                gap: "16px", marginBottom: "24px",
                animation: "fadeInUp 0.5s ease",
            }}>
                {[
                    { label: "Total Queue", value: queue.length, color: "#2d6a4f", bg: "#f0f7f4" },
                    { label: "Arrived", value: arrivedCount, color: "#065f46", bg: "#d1fae5" },
                    { label: "Waiting", value: waitingCount, color: "#92400e", bg: "#fef3c7" },
                    { label: "Emergencies", value: emergencyCount, color: "#dc2626", bg: "#fee2e2" },
                ].map((stat, i) => (
                    <div key={i} style={{
                        backgroundColor: stat.bg, borderRadius: "16px",
                        padding: "20px", textAlign: "center",
                    }}>
                        <h2 style={{ margin: "0 0 4px", fontSize: "32px", color: stat.color, fontWeight: "800" }}>
                            {stat.value}
                        </h2>
                        <p style={{ margin: 0, color: "#6b7280", fontWeight: "600", fontSize: "13px" }}>
                            {stat.label}
                        </p>
                    </div>
                ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>

                {/* CURRENTLY SERVING */}
                <div style={{
                    backgroundColor: "white", borderRadius: "24px",
                    padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
                }}>
                    <h2 style={{ margin: "0 0 20px", fontSize: "18px", fontWeight: "800" }}>
                        🟢 Currently Serving
                    </h2>

                    {servingPatient ? (
                        <div>
                            {servingPatient.isEmergency && (
                                <div style={{
                                    backgroundColor: "#fee2e2", borderRadius: "10px",
                                    padding: "8px 14px", marginBottom: "12px",
                                    color: "#dc2626", fontWeight: "700", fontSize: "13px",
                                    textAlign: "center",
                                }}>
                                    🚨 EMERGENCY PATIENT
                                </div>
                            )}
                            <div style={{
                                backgroundColor: "#f0f7f4", borderRadius: "16px",
                                padding: "20px", marginBottom: "16px", textAlign: "center",
                            }}>
                                <div style={{
                                    width: "70px", height: "70px", borderRadius: "50%",
                                    backgroundColor: servingPatient.isEmergency ? "#dc2626" : "#2d6a4f",
                                    color: "white", fontSize: "28px", fontWeight: "800",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    margin: "0 auto 12px",
                                }}>
                                    #{servingPatient.tokenNumber}
                                </div>
                                <p style={{ margin: "0 0 4px", fontWeight: "700", fontSize: "16px" }}>
                                    {servingPatient.patient?.name}
                                </p>
                                <p style={{ margin: "0 0 4px", color: "#6b7280", fontSize: "13px" }}>
                                    {servingPatient.patient?.email}
                                </p>
                                {servingPatient.emergencyReason && (
                                    <p style={{
                                        margin: "8px 0 0", padding: "8px 12px",
                                        backgroundColor: "#fee2e2", borderRadius: "8px",
                                        color: "#dc2626", fontSize: "13px", fontWeight: "500",
                                    }}>
                                        🚨 {servingPatient.emergencyReason}
                                    </p>
                                )}
                            </div>
                            <button
                                onClick={() => handleComplete(servingPatient._id)}
                                disabled={actionLoading}
                                style={{
                                    width: "100%", padding: "14px",
                                    backgroundColor: "#2d6a4f", color: "white",
                                    border: "none", borderRadius: "12px",
                                    fontSize: "15px", fontWeight: "700", cursor: "pointer",
                                    opacity: actionLoading ? 0.7 : 1,
                                }}
                            >
                                ✅ Complete & Call Next
                            </button>
                        </div>
                    ) : (
                        <div>
                            <div style={{
                                textAlign: "center", padding: "32px",
                                color: "#6b7280", backgroundColor: "#f9fafb",
                                borderRadius: "16px", marginBottom: "16px",
                            }}>
                                <div style={{ fontSize: "40px", marginBottom: "8px" }}>👨‍⚕️</div>
                                <p style={{ margin: 0 }}>No patient being served</p>
                            </div>
                            <button
                                onClick={handleCallNext}
                                disabled={actionLoading || !nextPatient}
                                style={{
                                    width: "100%", padding: "14px",
                                    backgroundColor: nextPatient ? "#2d6a4f" : "#e5e7eb",
                                    color: nextPatient ? "white" : "#9ca3af",
                                    border: "none", borderRadius: "12px",
                                    fontSize: "15px", fontWeight: "700",
                                    cursor: nextPatient ? "pointer" : "not-allowed",
                                    opacity: actionLoading ? 0.7 : 1,
                                }}
                            >
                                {nextPatient ? "➡️ Call Next Patient" : "No arrived patients"}
                            </button>
                        </div>
                    )}
                </div>

                {/* QUEUE LIST */}
                <div style={{
                    backgroundColor: "white", borderRadius: "24px",
                    padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
                }}>
                    <h2 style={{ margin: "0 0 20px", fontSize: "18px", fontWeight: "800" }}>
                        ⏳ Queue List
                    </h2>

                    {queue.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                            <div style={{ fontSize: "40px", marginBottom: "8px" }}>🎉</div>
                            <p style={{ margin: 0 }}>Queue is empty!</p>
                        </div>
                    ) : (
                        <div style={{
                            display: "flex", flexDirection: "column", gap: "10px",
                            maxHeight: "500px", overflowY: "auto",
                        }}>
                            {queue.map((entry) => (
                                <div key={entry._id} style={{
                                    padding: "14px 16px", borderRadius: "14px",
                                    backgroundColor: entry.isEmergency ? "#fff5f5" :
                                        entry.status === "in-progress" ? "#f0f7f4" : "#f9fafb",
                                    border: entry.isEmergency ? "2px solid #dc2626" :
                                        entry.status === "in-progress" ? "2px solid #2d6a4f" : "2px solid transparent",
                                }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                            <span style={{
                                                fontWeight: "800", fontSize: "16px",
                                                color: entry.isEmergency ? "#dc2626" : "#2d6a4f",
                                            }}>
                                                #{entry.tokenNumber}
                                            </span>
                                            <div>
                                                <span style={{ fontWeight: "600", fontSize: "14px", display: "flex", alignItems: "center", gap: "6px" }}>
                                                    {entry.patient?.name || "Patient"}
                                                    {entry.isEmergency && (
                                                        <span style={{
                                                            backgroundColor: "#fee2e2", color: "#dc2626",
                                                            padding: "2px 8px", borderRadius: "10px",
                                                            fontSize: "11px", fontWeight: "700",
                                                        }}>
                                                            🚨 {entry.emergencyConfirmed ? "CONFIRMED" : "PENDING"}
                                                        </span>
                                                    )}
                                                    {entry.isElderly && (
                                                        <span style={{ backgroundColor: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                                                            👴
                                                        </span>
                                                    )}
                                                    {entry.isChild && (
                                                        <span style={{ backgroundColor: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                                                            👶
                                                        </span>
                                                    )}
                                                </span>
                                                {entry.emergencyReason && (
                                                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#dc2626" }}>
                                                        {entry.emergencyReason}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <span style={{
                                            padding: "3px 10px", borderRadius: "20px", fontSize: "11px",
                                            fontWeight: "600",
                                            backgroundColor: entry.hasArrived ? "#d1fae5" : "#f3f4f6",
                                            color: entry.hasArrived ? "#065f46" : "#6b7280",
                                        }}>
                                            {entry.hasArrived ? "✅ Arrived" : "⏳ Pending"}
                                        </span>
                                    </div>

                                    {entry.status === "waiting" && (
                                        <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                                            {entry.isEmergency && !entry.emergencyConfirmed && (
                                                <button
                                                    onClick={() => handleConfirmEmergency(entry._id)}
                                                    disabled={actionLoading}
                                                    style={{
                                                        flex: 2, padding: "8px",
                                                        backgroundColor: "#fee2e2", color: "#dc2626",
                                                        border: "none", borderRadius: "8px",
                                                        fontSize: "12px", fontWeight: "700", cursor: "pointer",
                                                    }}
                                                >
                                                    🚨 Confirm Emergency
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleSkip(entry._id)}
                                                disabled={actionLoading}
                                                style={{
                                                    flex: 1, padding: "8px",
                                                    backgroundColor: "#fff3cd", color: "#92400e",
                                                    border: "none", borderRadius: "8px",
                                                    fontSize: "12px", fontWeight: "600", cursor: "pointer",
                                                }}
                                            >
                                                Skip
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DoctorPanel;