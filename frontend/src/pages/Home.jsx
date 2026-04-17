import "../styles/home.css";
import { Stethoscope, Clock, MapPin, Activity, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getMyQueue } from "../api/queue";
import { getMyBookings } from "../api/booking";

function Home() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const [myQueue, setMyQueue] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchData();
        } else {
            setLoading(false);
        }
    }, []);

    const fetchData = async () => {
        try {
            const [queueRes, bookingsRes] = await Promise.allSettled([
                getMyQueue(),
                getMyBookings(),
            ]);
            if (queueRes.status === "fulfilled") setMyQueue(queueRes.value.data);
            if (bookingsRes.status === "fulfilled") setBookings(bookingsRes.value.data);
        } catch (err) {
            console.log("Home fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const quickActions = [
        {
            icon: Stethoscope,
            label: "Consult Doctor",
            desc: "Find specialists near you",
            onClick: () => navigate("/hospitals"),
            color: "#2d6a4f",
            bg: "#f0f7f4",
        },
        {
            icon: Clock,
            label: "Live Queue",
            desc: myQueue ? `Token #${myQueue.myQueue?.tokenNumber} • Position #${myQueue.position}` : "No active queue",
            onClick: () => navigate("/queue"),
            color: "#1e40af",
            bg: "#dbeafe",
        },
        {
            icon: MapPin,
            label: "Find Hospital",
            desc: "Hospitals near your location",
            onClick: () => navigate("/hospitals"),
            color: "#6d28d9",
            bg: "#ede9fe",
        },
        {
            icon: Activity,
            label: "My Bookings",
            desc: bookings.length > 0 ? `${bookings.length} appointment${bookings.length > 1 ? "s" : ""}` : "No bookings yet",
            onClick: () => navigate("/profile"),
            color: "#92400e",
            bg: "#fef3c7",
        },
    ];

    return (
        <div className="container">
            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>

            <div className="main">

                {/* HERO */}
                <div className="hero" style={{ position: "relative", overflow: "hidden" }}>

                    {/* Background circles */}
                    <div style={{
                        position: "absolute", top: "-60px", right: "-60px",
                        width: "300px", height: "300px", borderRadius: "50%",
                        backgroundColor: "rgba(255,255,255,0.05)",
                    }} />
                    <div style={{
                        position: "absolute", bottom: "-40px", left: "60%",
                        width: "200px", height: "200px", borderRadius: "50%",
                        backgroundColor: "rgba(255,255,255,0.04)",
                    }} />

                    {/* Login / User button */}
                    <div className="login-btn-container">
                        {user ? (
                            <button className="login-btn" onClick={() => navigate("/profile")}>
                                👤 {user.name?.split(" ")[0]}
                            </button>
                        ) : (
                            <button className="login-btn" onClick={() => navigate("/login")}>
                                Sign In →
                            </button>
                        )}
                    </div>

                    <div style={{ animation: "fadeInUp 0.6s ease" }}>
                        <div style={{
                            display: "inline-flex", alignItems: "center", gap: "8px",
                            backgroundColor: "rgba(255,255,255,0.15)", borderRadius: "20px",
                            padding: "6px 16px", marginBottom: "24px", fontSize: "13px",
                            backdropFilter: "blur(10px)",
                        }}>
                            <span style={{ animation: "pulse 2s infinite" }}>🟢</span>
                            System Online • Real-time Queue Active
                        </div>

                        <h1 className="hero-title">
                            Smart Healthcare, <br />
                            <span style={{ color: "#a8d5c2" }}>Zero Waiting Time.</span>
                        </h1>

                        <p className="hero-desc">
                            Experience the future of medical triage. Get instant AI assessments,
                            real-time queue tracking, and faster access to specialists.
                        </p>

                        {user && myQueue && (
                            <div style={{
                                backgroundColor: "rgba(255,255,255,0.15)", borderRadius: "16px",
                                padding: "16px 20px", marginBottom: "24px",
                                backdropFilter: "blur(10px)", display: "inline-flex",
                                alignItems: "center", gap: "16px",
                                animation: "fadeInUp 0.8s ease",
                            }}>
                                <div style={{ textAlign: "center" }}>
                                    <p style={{ margin: 0, fontSize: "11px", opacity: 0.8, textTransform: "uppercase", letterSpacing: "1px" }}>Your Token</p>
                                    <p style={{ margin: 0, fontSize: "24px", fontWeight: "800" }}>
                                        #{myQueue.myQueue?.tokenNumber}
                                    </p>
                                </div>
                                <div style={{ width: "1px", height: "40px", backgroundColor: "rgba(255,255,255,0.3)" }} />
                                <div style={{ textAlign: "center" }}>
                                    <p style={{ margin: 0, fontSize: "11px", opacity: 0.8, textTransform: "uppercase", letterSpacing: "1px" }}>Position</p>
                                    <p style={{ margin: 0, fontSize: "24px", fontWeight: "800" }}>#{myQueue.position}</p>
                                </div>
                                <div style={{ width: "1px", height: "40px", backgroundColor: "rgba(255,255,255,0.3)" }} />
                                <div style={{ textAlign: "center" }}>
                                    <p style={{ margin: 0, fontSize: "11px", opacity: 0.8, textTransform: "uppercase", letterSpacing: "1px" }}>Est. Wait</p>
                                    <p style={{ margin: 0, fontSize: "24px", fontWeight: "800" }}>~{myQueue.totalAhead * 10}m</p>
                                </div>
                                <button
                                    onClick={() => navigate("/queue")}
                                    style={{
                                        padding: "10px 18px", backgroundColor: "white",
                                        color: "#2d6a4f", border: "none", borderRadius: "10px",
                                        cursor: "pointer", fontWeight: "700", fontSize: "13px",
                                        marginLeft: "8px",
                                    }}
                                >
                                    View Queue →
                                </button>
                            </div>
                        )}

                        <div className="buttons">
                            <button className="primary" onClick={() => navigate("/triage")}>
                                Start AI Triage →
                            </button>
                            <button className="secondary" onClick={() => navigate("/hospitals")}>
                                Find Hospital
                            </button>
                        </div>
                    </div>
                </div>

                {/* QUICK ACTIONS */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "20px", marginTop: "30px",
                    animation: "fadeInUp 0.7s ease",
                }}>
                    {quickActions.map((action, i) => {
                        const Icon = action.icon;
                        return (
                            <div
                                key={i}
                                onClick={action.onClick}
                                style={{
                                    backgroundColor: "white", borderRadius: "20px",
                                    padding: "24px", cursor: "pointer",
                                    transition: "all 0.3s ease",
                                    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                                    animationDelay: `${i * 0.1}s`,
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = "translateY(-6px)";
                                    e.currentTarget.style.boxShadow = "0 12px 30px rgba(0,0,0,0.12)";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = "translateY(0)";
                                    e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.05)";
                                }}
                            >
                                <div style={{
                                    width: "52px", height: "52px", borderRadius: "14px",
                                    backgroundColor: action.bg, display: "flex",
                                    alignItems: "center", justifyContent: "center",
                                    marginBottom: "14px",
                                    animation: `float ${2 + i * 0.3}s ease-in-out infinite`,
                                }}>
                                    <Icon size={26} color={action.color} />
                                </div>
                                <p style={{ margin: "0 0 4px", fontWeight: "700", fontSize: "15px", color: "#1a1a1a" }}>
                                    {action.label}
                                </p>
                                <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>
                                    {action.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* BOTTOM GRID */}
                <div style={{
                    display: "grid", gridTemplateColumns: "2fr 1fr",
                    gap: "24px", marginTop: "30px",
                    animation: "fadeInUp 0.9s ease",
                }}>

                    {/* RECENT BOOKINGS */}
                    <div style={{
                        backgroundColor: "white", borderRadius: "24px",
                        padding: "28px", boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                    }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>
                                📋 Recent Appointments
                            </h3>
                            <span
                                onClick={() => navigate("/hospitals")}
                                style={{ color: "#2d6a4f", cursor: "pointer", fontSize: "13px", fontWeight: "600" }}
                            >
                                Book New →
                            </span>
                        </div>

                        {!user ? (
                            <div style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                                <div style={{ fontSize: "40px", marginBottom: "12px" }}>🔐</div>
                                <p style={{ margin: "0 0 16px", fontWeight: "600" }}>Login to see your appointments</p>
                                <button
                                    onClick={() => navigate("/login")}
                                    style={{
                                        padding: "10px 24px", backgroundColor: "#2d6a4f",
                                        color: "white", border: "none", borderRadius: "10px",
                                        cursor: "pointer", fontWeight: "600",
                                    }}
                                >
                                    Login Now
                                </button>
                            </div>
                        ) : loading ? (
                            <div style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                                Loading...
                            </div>
                        ) : bookings.length === 0 ? (
                            <div style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                                <div style={{ fontSize: "40px", marginBottom: "12px" }}>📅</div>
                                <p style={{ margin: "0 0 16px", fontWeight: "600" }}>No appointments yet</p>
                                <button
                                    onClick={() => navigate("/hospitals")}
                                    style={{
                                        padding: "10px 24px", backgroundColor: "#2d6a4f",
                                        color: "white", border: "none", borderRadius: "10px",
                                        cursor: "pointer", fontWeight: "600",
                                    }}
                                >
                                    Book Appointment
                                </button>
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                {bookings.slice(0, 3).map((booking, i) => (
                                    <div key={i} style={{
                                        padding: "14px 16px", backgroundColor: "#f9fafb",
                                        borderRadius: "14px", display: "flex",
                                        justifyContent: "space-between", alignItems: "center",
                                        animation: `slideInLeft ${0.3 + i * 0.1}s ease`,
                                    }}>
                                        <div>
                                            <p style={{ margin: "0 0 2px", fontWeight: "700", fontSize: "14px" }}>
                                                {booking.doctor?.name}
                                            </p>
                                            <p style={{ margin: 0, color: "#6b7280", fontSize: "12px" }}>
                                                {booking.doctor?.specialization} • {booking.hospital?.name}
                                            </p>
                                            <p style={{ margin: "4px 0 0", color: "#9ca3af", fontSize: "11px" }}>
                                                📅 {new Date(booking.date).toLocaleDateString("en-IN", {
                                                    day: "numeric", month: "short", year: "numeric"
                                                })}
                                            </p>
                                        </div>
                                        <span style={{
                                            padding: "5px 12px", borderRadius: "20px", fontSize: "11px",
                                            fontWeight: "600",
                                            backgroundColor: booking.status === "confirmed" ? "#d1fae5" : "#f3f4f6",
                                            color: booking.status === "confirmed" ? "#065f46" : "#6b7280",
                                        }}>
                                            {booking.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* RIGHT SIDE */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

                        {/* QUEUE STATUS */}
                        <div style={{
                            backgroundColor: myQueue ? "#2d6a4f" : "white",
                            borderRadius: "20px", padding: "24px",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
                            color: myQueue ? "white" : "#1a1a1a",
                            cursor: "pointer", transition: "all 0.3s ease",
                        }}
                            onClick={() => navigate("/queue")}
                            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-4px)"}
                            onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
                        >
                            <p style={{ margin: "0 0 8px", fontSize: "13px", opacity: 0.8, fontWeight: "600" }}>
                                QUEUE STATUS
                            </p>
                            {myQueue ? (
                                <>
                                    <h2 style={{ margin: "0 0 4px", fontSize: "32px", fontWeight: "800" }}>
                                        #{myQueue.position}
                                    </h2>
                                    <p style={{ margin: "0 0 16px", opacity: 0.8, fontSize: "13px" }}>
                                        in queue • ~{myQueue.totalAhead * 10} mins wait
                                    </p>
                                    <div style={{
                                        backgroundColor: "rgba(255,255,255,0.2)",
                                        borderRadius: "10px", padding: "10px 14px",
                                        fontSize: "13px", fontWeight: "600",
                                        display: "flex", justifyContent: "space-between",
                                    }}>
                                        <span>Token #{myQueue.myQueue?.tokenNumber}</span>
                                        <span>View →</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: "700" }}>
                                        No Active Queue
                                    </h2>
                                    <p style={{ margin: "0 0 16px", color: "#6b7280", fontSize: "13px" }}>
                                        Book an appointment to join
                                    </p>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); navigate("/hospitals"); }}
                                        style={{
                                            width: "100%", padding: "10px", backgroundColor: "#2d6a4f",
                                            color: "white", border: "none", borderRadius: "10px",
                                            cursor: "pointer", fontWeight: "600", fontSize: "13px",
                                        }}
                                    >
                                        Book Now →
                                    </button>
                                </>
                            )}
                        </div>

                        {/* AI TRIAGE */}
                        <div style={{
                            background: "linear-gradient(135deg, #1e40af, #3b82f6)",
                            borderRadius: "20px", padding: "24px", color: "white",
                            cursor: "pointer", transition: "all 0.3s ease",
                            boxShadow: "0 4px 15px rgba(59,130,246,0.3)",
                        }}
                            onClick={() => navigate("/triage")}
                            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-4px)"}
                            onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
                        >
                            <div style={{ fontSize: "32px", marginBottom: "10px", animation: "float 3s ease infinite" }}>
                                🤖
                            </div>
                            <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "800" }}>
                                AI Health Assistant
                            </h3>
                            <p style={{ margin: "0 0 14px", opacity: 0.85, fontSize: "13px" }}>
                                Describe symptoms and get instant triage assessment
                            </p>
                            <div style={{
                                display: "flex", alignItems: "center", gap: "6px",
                                fontSize: "13px", fontWeight: "600",
                            }}>
                                Start Assessment <ChevronRight size={16} />
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}

export default Home;