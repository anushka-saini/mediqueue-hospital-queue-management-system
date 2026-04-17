import "../styles/Queue.css";
import { useEffect, useState } from "react";
import { getMyQueue, markArrived, getSmartQueue } from "../api/queue";
import { cancelBooking } from "../api/booking";
import { useNavigate } from "react-router-dom";

function LiveQueue({ doctorId, myTokenNumber }) {
    const [liveQueue, setLiveQueue] = useState([]);

    useEffect(() => {
        if (!doctorId) return;
        fetchLiveQueue();
        const interval = setInterval(fetchLiveQueue, 8000);
        return () => clearInterval(interval);
    }, [doctorId]);

    const fetchLiveQueue = async () => {
        try {
            const res = await getSmartQueue(doctorId);
            setLiveQueue(res.data);
        } catch (err) {
            console.log("Live queue error:", err);
        }
    };

    if (liveQueue.length === 0) return (
        <p style={{ color: "#6b7280", textAlign: "center", padding: "20px" }}>
            No other patients in queue
        </p>
    );

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{
                display: "grid",
                gridTemplateColumns: "60px 1fr 130px 130px 100px",
                padding: "8px 20px",
                fontSize: "11px", fontWeight: "700",
                color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.5px",
            }}>
                <span>Token</span>
                <span>Patient</span>
                <span>Arrived</span>
                <span>Status</span>
                <span>Est. Wait</span>
            </div>

            {liveQueue.map((entry, index) => {
                const isMe = entry.tokenNumber === myTokenNumber;
                return (
                    <div key={entry._id} style={{
                        display: "grid",
                        gridTemplateColumns: "60px 1fr 130px 130px 100px",
                        alignItems: "center", padding: "14px 20px", borderRadius: "14px",
                        backgroundColor: isMe ? "#f0f7f4" : entry.isEmergency ? "#fff5f5" : "#f9fafb",
                        border: isMe ? "2px solid #2d6a4f" : entry.isEmergency ? "2px solid #dc2626" : "2px solid transparent",
                    }}>
                        <span style={{ fontWeight: "800", fontSize: "16px", color: entry.isEmergency ? "#dc2626" : isMe ? "#2d6a4f" : "#374151" }}>
                            #{entry.tokenNumber}
                        </span>

                        <span style={{ fontWeight: isMe ? "700" : "400", color: "#1a1a1a", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            {isMe ? "You 👈" : `Patient #${entry.tokenNumber}`}
                            {entry.isEmergency && (
                                <span style={{ backgroundColor: "#fee2e2", color: "#dc2626", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                                    🚨 EMERGENCY
                                </span>
                            )}
                            {entry.isElderly && (
                                <span style={{ backgroundColor: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                                    👴 Elderly
                                </span>
                            )}
                            {entry.isChild && (
                                <span style={{ backgroundColor: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>
                                    👶 Child
                                </span>
                            )}
                        </span>

                        <span style={{
                            padding: "4px 12px", borderRadius: "20px", fontSize: "12px",
                            fontWeight: "600", textAlign: "center",
                            backgroundColor: entry.hasArrived ? "#d1fae5" : "#f3f4f6",
                            color: entry.hasArrived ? "#065f46" : "#6b7280",
                        }}>
                            {entry.hasArrived ? "✅ Yes" : "⏳ No"}
                        </span>

                        <span style={{
                            padding: "4px 12px", borderRadius: "20px", fontSize: "12px",
                            fontWeight: "600", textAlign: "center",
                            backgroundColor: entry.status === "in-progress" ? "#d1fae5" : "#f3f4f6",
                            color: entry.status === "in-progress" ? "#065f46" : "#6b7280",
                        }}>
                            {entry.status === "in-progress" ? "🟢 Serving" : "⏳ Waiting"}
                        </span>

                        <span style={{ color: "#6b7280", fontSize: "13px", textAlign: "right" }}>
                            ~{index * (entry.estimatedConsultTime || 10)} mins
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function Queue() {
    const navigate = useNavigate();
    const [myQueue, setMyQueue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [arriving, setArriving] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [error, setError] = useState("");
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            setLoading(false);
            return;
        }
        fetchMyQueue();
        const interval = setInterval(() => {
            const t = localStorage.getItem("token");
            if (t) fetchMyQueue();
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchMyQueue = async () => {
        try {
            const res = await getMyQueue();
            setMyQueue(res.data);
            setError("");
        } catch (err) {
            setMyQueue(null);
        } finally {
            setLoading(false);
        }
    };

    const handleArrived = async () => {
        if (!myQueue?.myQueue?._id) return;
        setArriving(true);
        try {
            await markArrived(myQueue.myQueue._id);
            await fetchMyQueue();
        } catch (err) {
            setError("Failed to mark arrival");
        } finally {
            setArriving(false);
        }
    };

    const handleCancel = async () => {
        setCancelling(true);
        try {
            const bookingId = myQueue?.myQueue?.booking?._id || myQueue?.myQueue?.booking;
            if (!bookingId) {
                setError("Cannot find booking to cancel");
                setShowCancelConfirm(false);
                setCancelling(false);
                return;
            }
            await cancelBooking(bookingId);
            setMyQueue(null);
            setShowCancelConfirm(false);
        } catch (err) {
            setError("Failed to cancel appointment");
        } finally {
            setCancelling(false);
        }
    };

    const getStatusColor = (status) => {
        if (status === "in-progress") return { bg: "#d1fae5", color: "#065f46" };
        if (status === "waiting") return { bg: "#e5e7eb", color: "#374151" };
        if (status === "done") return { bg: "#dbeafe", color: "#1e40af" };
        if (status === "missed") return { bg: "#fee2e2", color: "#dc2626" };
        return { bg: "#e5e7eb", color: "#374151" };
    };

    const user = JSON.parse(localStorage.getItem("user") || "null");

    return (
        <div className="queue-page">
            <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>

            <div className="queue-header fade-in">
                <h1>My Queue</h1>
                <p>Track your position in real-time</p>
            </div>

            {loading ? (
                <div style={{ textAlign: "center", padding: "80px", color: "#6b7280" }}>
                    <div style={{ width: "40px", height: "40px", border: "4px solid #e5e7eb", borderTopColor: "#2d6a4f", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 16px" }} />
                    Loading your queue...
                </div>
            ) : !user ? (
                <div style={{ textAlign: "center", padding: "80px", backgroundColor: "white", borderRadius: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                    <div style={{ fontSize: "64px", marginBottom: "16px" }}>🔐</div>
                    <h2 style={{ color: "#1a1a1a", margin: "0 0 8px" }}>Please Login First</h2>
                    <p style={{ color: "#6b7280", margin: "0 0 24px" }}>You need to be logged in to view your queue</p>
                    <button
                        onClick={() => navigate("/login")}
                        style={{ backgroundColor: "#2d6a4f", color: "white", padding: "14px 32px", borderRadius: "12px", border: "none", fontWeight: "700", fontSize: "15px", cursor: "pointer" }}
                    >
                        Login Now
                    </button>
                </div>
            ) : !myQueue ? (
                <div style={{ textAlign: "center", padding: "80px", backgroundColor: "white", borderRadius: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                    <div style={{ fontSize: "64px", marginBottom: "16px" }}>🏥</div>
                    <h2 style={{ color: "#1a1a1a", margin: "0 0 8px" }}>No Active Queue</h2>
                    <p style={{ color: "#6b7280", margin: "0 0 24px" }}>
                        You are not in any queue right now. Book an appointment to join a queue.
                    </p>
                    <button
                        onClick={() => navigate("/hospitals")}
                        style={{ backgroundColor: "#2d6a4f", color: "white", padding: "14px 32px", borderRadius: "12px", border: "none", fontWeight: "700", fontSize: "15px", cursor: "pointer" }}
                    >
                        Book Appointment
                    </button>
                </div>
            ) : (
                <>
                    <div className="queue-layout">
                        <div className="queue-card slide-up">

                            {myQueue.myQueue.isEmergency && (
                                <div style={{ backgroundColor: "#fee2e2", borderRadius: "14px", padding: "12px 20px", marginBottom: "16px", textAlign: "center", border: "2px solid #dc2626" }}>
                                    <p style={{ margin: 0, fontWeight: "700", color: "#dc2626", fontSize: "15px" }}>
                                        🚨 EMERGENCY — You are at TOP priority!
                                    </p>
                                </div>
                            )}

                            <div style={{ textAlign: "center", padding: "32px", borderBottom: "2px solid #f0f7f4", marginBottom: "24px" }}>
                                <p style={{ color: "#6b7280", fontSize: "13px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", margin: "0 0 12px" }}>
                                    Your Token Number
                                </p>
                                <div style={{
                                    width: "100px", height: "100px", borderRadius: "50%",
                                    backgroundColor: myQueue.myQueue.isEmergency ? "#dc2626" : "#2d6a4f",
                                    color: "white", fontSize: "36px", fontWeight: "800",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    margin: "0 auto 16px",
                                    boxShadow: myQueue.myQueue.isEmergency ? "0 8px 24px rgba(220,38,38,0.4)" : "0 8px 24px rgba(45,106,79,0.3)",
                                    animation: "pulse 2s infinite",
                                }}>
                                    #{myQueue.myQueue.tokenNumber}
                                </div>

                                <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "8px 20px", borderRadius: "20px", ...getStatusColor(myQueue.myQueue.status), fontWeight: "600", fontSize: "14px" }}>
                                    {myQueue.myQueue.status === "in-progress" && "🟢 Currently Being Served"}
                                    {myQueue.myQueue.status === "waiting" && "⏳ Waiting"}
                                    {myQueue.myQueue.status === "done" && "✅ Done"}
                                    {myQueue.myQueue.status === "missed" && "❌ Missed"}
                                </div>

                                <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                                    {myQueue.myQueue.isEmergency && (
                                        <span style={{ backgroundColor: "#fee2e2", color: "#dc2626", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "600" }}>
                                            🚨 Emergency Priority
                                        </span>
                                    )}
                                    {myQueue.myQueue.isElderly && (
                                        <span style={{ backgroundColor: "#fef3c7", color: "#92400e", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "600" }}>
                                            👴 Elderly Priority
                                        </span>
                                    )}
                                    {myQueue.myQueue.isChild && (
                                        <span style={{ backgroundColor: "#dbeafe", color: "#1e40af", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "600" }}>
                                            👶 Child Priority
                                        </span>
                                    )}
                                    {myQueue.myQueue.isRevisit && (
                                        <span style={{ backgroundColor: "#ede9fe", color: "#6d28d9", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "600" }}>
                                            ⭐ Revisit Patient
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div style={{ padding: "0 8px", marginBottom: "24px" }}>
                                <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: "700", color: "#374151" }}>
                                    👨‍⚕️ Doctor Details
                                </h3>
                                <div style={{ backgroundColor: "#f9fafb", borderRadius: "14px", padding: "16px 20px" }}>
                                    <p style={{ margin: "0 0 6px", fontWeight: "700", fontSize: "17px" }}>
                                        {myQueue.myQueue.doctor?.name}
                                    </p>
                                    <p style={{ margin: 0, color: "#6b7280", fontSize: "14px" }}>
                                        {myQueue.myQueue.doctor?.specialization}
                                    </p>
                                    {myQueue.myQueue.appointmentSlot && (
                                        <p style={{ margin: "6px 0 0", color: "#2d6a4f", fontSize: "13px", fontWeight: "600" }}>
                                            📅 Slot: {myQueue.myQueue.appointmentSlot}
                                        </p>
                                    )}
                                    {myQueue.myQueue.isEmergency && myQueue.myQueue.emergencyReason && (
                                        <p style={{ margin: "8px 0 0", color: "#dc2626", fontSize: "13px", fontWeight: "600", padding: "8px 12px", backgroundColor: "#fee2e2", borderRadius: "8px" }}>
                                            🚨 Emergency: {myQueue.myQueue.emergencyReason}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {(myQueue.myQueue.status === "waiting" || myQueue.myQueue.status === "in-progress") && (
                                <div style={{ padding: "0 8px", marginBottom: "16px" }}>
                                    <button
                                        onClick={() => setShowCancelConfirm(true)}
                                        style={{ width: "100%", padding: "13px", backgroundColor: "white", color: "#dc2626", border: "2px solid #dc2626", borderRadius: "14px", fontSize: "14px", fontWeight: "600", cursor: "pointer", transition: "all 0.2s ease" }}
                                        onMouseEnter={(e) => e.target.style.backgroundColor = "#fee2e2"}
                                        onMouseLeave={(e) => e.target.style.backgroundColor = "white"}
                                    >
                                        ❌ Cancel Appointment
                                    </button>
                                </div>
                            )}

                            {!myQueue.myQueue.hasArrived && myQueue.myQueue.status === "waiting" && (
                                <div style={{ padding: "0 8px" }}>
                                    <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "12px" }}>
                                        ℹ️ Mark your arrival to get prioritized in the queue.
                                    </p>
                                    <button
                                        onClick={handleArrived}
                                        disabled={arriving}
                                        style={{ width: "100%", padding: "16px", backgroundColor: "#2d6a4f", color: "white", border: "none", borderRadius: "14px", fontSize: "16px", fontWeight: "700", cursor: "pointer", opacity: arriving ? 0.7 : 1, boxShadow: "0 4px 15px rgba(45,106,79,0.3)" }}
                                    >
                                        {arriving ? "⏳ Marking..." : "✅ I Have Arrived at Hospital"}
                                    </button>
                                </div>
                            )}

                            {myQueue.myQueue.hasArrived && (
                                <div style={{ margin: "0 8px", padding: "14px 20px", backgroundColor: "#d1fae5", borderRadius: "14px", color: "#065f46", fontWeight: "600", fontSize: "14px", textAlign: "center" }}>
                                    ✅ Arrival Confirmed — You are in the active queue!
                                </div>
                            )}
                        </div>

                        <div className="queue-side">
                            <div className="token-card slide-up delay-1">
                                <span style={{ backgroundColor: "#f0f7f4", color: "#2d6a4f", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                    Queue Position
                                </span>

                                <h2 style={{ fontSize: "56px", color: myQueue.myQueue.isEmergency ? "#dc2626" : "#2d6a4f", margin: "16px 0 0" }}>
                                    #{myQueue.position}
                                </h2>
                                <p style={{ color: "#6b7280", margin: "4px 0 20px", fontSize: "14px" }}>
                                    {myQueue.totalAhead === 0 ? "You are next! 🎉" : `${myQueue.totalAhead} patient${myQueue.totalAhead > 1 ? "s" : ""} ahead of you`}
                                </p>

                                <div className="stats">
                                    <div style={{ textAlign: "center" }}>
                                        <h3 style={{ margin: "0", color: "#2d6a4f", fontSize: "24px" }}>
                                            #{myQueue.position}
                                        </h3>
                                        <p style={{ margin: "4px 0 0", color: "#6b7280", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                            Position
                                        </p>
                                    </div>
                                    <div style={{ textAlign: "center" }}>
                                        <h3 style={{ margin: "0", color: "#2d6a4f", fontSize: "24px" }}>
                                            ~{myQueue.estimatedWaitMins || myQueue.totalAhead * 10}m
                                        </h3>
                                        <p style={{ margin: "4px 0 0", color: "#6b7280", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                                            Est. Wait
                                        </p>
                                    </div>
                                </div>

                                {myQueue.avgConsultTime && (
                                    <div style={{ marginTop: "16px", padding: "10px 14px", backgroundColor: "#f9fafb", borderRadius: "10px", fontSize: "12px", color: "#6b7280", textAlign: "center" }}>
                                        Avg. consultation time today: <strong>{myQueue.avgConsultTime} mins</strong>
                                    </div>
                                )}
                            </div>

                            <div className="insight-card slide-up delay-2">
                                <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: "700" }}>
                                    How Queue Works
                                </h3>
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {[
                                        { icon: "📅", text: "Book your appointment" },
                                        { icon: "🏥", text: "Arrive at hospital" },
                                        { icon: "✅", text: "Mark arrival for priority" },
                                        { icon: "👴", text: "Elderly & children get priority" },
                                        { icon: "🚨", text: "Emergency patients go first" },
                                        { icon: "👨‍⚕️", text: "Doctor calls in smart order" },
                                    ].map((step, i) => (
                                        <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 12px", backgroundColor: "#f9fafb", borderRadius: "10px" }}>
                                            <span style={{ fontSize: "18px" }}>{step.icon}</span>
                                            <span style={{ fontSize: "13px", color: "#374151" }}>{step.text}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: "30px", backgroundColor: "white", borderRadius: "24px", padding: "28px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                        <h2 style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: "800" }}>
                            🏥 Live Queue
                        </h2>
                        <p style={{ color: "#6b7280", margin: "0 0 20px", fontSize: "14px" }}>
                            All patients in queue for {myQueue.myQueue.doctor?.name}
                        </p>
                        <LiveQueue
                            doctorId={myQueue.myQueue.doctor?._id}
                            myTokenNumber={myQueue.myQueue.tokenNumber}
                        />
                    </div>
                </>
            )}

            {showCancelConfirm && (
                <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ backgroundColor: "white", borderRadius: "24px", padding: "36px", maxWidth: "420px", width: "90%", animation: "popIn 0.3s ease" }}>
                        <div style={{ textAlign: "center", marginBottom: "24px" }}>
                            <div style={{ fontSize: "56px", marginBottom: "12px" }}>⚠️</div>
                            <h2 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: "800" }}>Cancel Appointment?</h2>
                            <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
                                Are you sure you want to cancel your appointment with{" "}
                                <strong>{myQueue?.myQueue?.doctor?.name}</strong>? This cannot be undone.
                            </p>
                        </div>
                        <div style={{ display: "flex", gap: "12px" }}>
                            <button
                                onClick={() => setShowCancelConfirm(false)}
                                style={{ flex: 1, padding: "13px", backgroundColor: "#f3f4f6", color: "#374151", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px" }}
                            >
                                Keep Appointment
                            </button>
                            <button
                                onClick={handleCancel}
                                disabled={cancelling}
                                style={{ flex: 1, padding: "13px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "600", fontSize: "14px", opacity: cancelling ? 0.7 : 1 }}
                            >
                                {cancelling ? "Cancelling..." : "Yes, Cancel"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Queue;