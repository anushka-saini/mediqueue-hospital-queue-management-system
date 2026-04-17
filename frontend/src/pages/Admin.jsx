import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getAdminStats, getAllDoctors, approveDoctor,
    rejectDoctor, getAllPatients, getAllBookings,
} from "../api/admin";

export default function Admin() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("overview");
    const [stats, setStats] = useState(null);
    const [doctors, setDoctors] = useState([]);
    const [patients, setPatients] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem("user") || "null");
        if (!user) { navigate("/login"); return; }
        if (user.role === "patient") { navigate("/"); return; }
        fetchAll();
    }, []);
    const fetchAll = async () => {
        try {
            const [statsRes, doctorsRes, patientsRes, bookingsRes] = await Promise.all([
                getAdminStats(),
                getAllDoctors(),
                getAllPatients(),
                getAllBookings(),
            ]);
            setStats(statsRes.data);
            setDoctors(doctorsRes.data);
            setPatients(patientsRes.data);
            setBookings(bookingsRes.data);
        } catch (err) {
            console.log("Admin fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id) => {
        try {
            await approveDoctor(id);
            await fetchAll();
        } catch (err) {
            console.log("Approve error:", err);
        }
    };

    const handleReject = async (id) => {
        try {
            await rejectDoctor(id);
            await fetchAll();
        } catch (err) {
            console.log("Reject error:", err);
        }
    };

    const tabs = [
        { id: "overview", label: "📊 Overview" },
        { id: "doctors", label: "👨‍⚕️ Doctors" },
        { id: "patients", label: "👥 Patients" },
        { id: "bookings", label: "📋 Bookings" },
    ];

    if (loading) return (
        <div style={{ padding: "40px", textAlign: "center", color: "#6b7280" }}>
            Loading admin panel...
        </div>
    );

    return (
        <div style={{ padding: "40px", minHeight: "100vh", backgroundColor: "#f0f7f4" }}>
            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

            <div style={{ marginBottom: "32px", animation: "fadeInUp 0.5s ease" }}>
                <h1 style={{ fontSize: "32px", fontWeight: "800", margin: "0 0 6px" }}>
                    Admin Panel
                </h1>
                <p style={{ color: "#6b7280", margin: 0 }}>
                    Manage doctors, patients and bookings
                </p>
            </div>

            {/* TABS */}
            <div style={{
                display: "flex", gap: "8px", marginBottom: "28px",
                backgroundColor: "white", padding: "6px",
                borderRadius: "16px", width: "fit-content",
                boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
            }}>
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                            padding: "10px 20px", border: "none", borderRadius: "12px",
                            cursor: "pointer", fontSize: "14px", fontWeight: "600",
                            backgroundColor: activeTab === tab.id ? "#2d6a4f" : "transparent",
                            color: activeTab === tab.id ? "white" : "#6b7280",
                            transition: "all 0.2s ease",
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* OVERVIEW */}
            {activeTab === "overview" && stats && (
                <div style={{
                    display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                    gap: "20px", animation: "fadeInUp 0.5s ease",
                }}>
                    {[
                        { label: "Total Hospitals", value: stats.totalHospitals, icon: "🏥", color: "#2d6a4f", bg: "#f0f7f4" },
                        { label: "Total Doctors", value: stats.totalDoctors, icon: "👨‍⚕️", color: "#1e40af", bg: "#dbeafe" },
                        { label: "Pending Approval", value: stats.pendingDoctors, icon: "⏳", color: "#92400e", bg: "#fef3c7" },
                        { label: "Total Patients", value: stats.totalPatients, icon: "👥", color: "#065f46", bg: "#d1fae5" },
                        { label: "Total Bookings", value: stats.totalBookings, icon: "📋", color: "#6d28d9", bg: "#ede9fe" },
                    ].map((stat, i) => (
                        <div key={i} style={{
                            backgroundColor: stat.bg, borderRadius: "20px",
                            padding: "24px", textAlign: "center",
                            boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
                        }}>
                            <div style={{ fontSize: "36px", marginBottom: "8px" }}>{stat.icon}</div>
                            <h2 style={{ margin: "0 0 6px", fontSize: "32px", color: stat.color, fontWeight: "800" }}>
                                {stat.value}
                            </h2>
                            <p style={{ margin: 0, color: "#6b7280", fontSize: "13px", fontWeight: "600" }}>
                                {stat.label}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* DOCTORS */}
            {activeTab === "doctors" && (
                <div style={{ animation: "fadeInUp 0.5s ease" }}>
                    <h2 style={{ margin: "0 0 20px", fontSize: "20px", fontWeight: "700" }}>
                        All Doctors ({doctors.length})
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {doctors.map((doc) => (
                            <div key={doc._id} style={{
                                backgroundColor: "white", borderRadius: "16px",
                                padding: "20px 24px", display: "flex",
                                alignItems: "center", justifyContent: "space-between",
                                boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
                            }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                                    <div style={{
                                        width: "48px", height: "48px", borderRadius: "50%",
                                        backgroundColor: "#2d6a4f", color: "white",
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: "18px", fontWeight: "700", flexShrink: 0,
                                    }}>
                                        {doc.name?.charAt(0)}
                                    </div>
                                    <div>
                                        <p style={{ margin: "0 0 2px", fontWeight: "700", fontSize: "15px" }}>
                                            {doc.name}
                                        </p>
                                        <p style={{ margin: "0 0 2px", color: "#6b7280", fontSize: "13px" }}>
                                            {doc.specialization} • {doc.qualification}
                                        </p>
                                        <p style={{ margin: 0, color: "#9ca3af", fontSize: "12px" }}>
                                            {doc.hospital?.name} — {doc.hospital?.city}
                                        </p>
                                    </div>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                    <span style={{
                                        padding: "6px 14px", borderRadius: "20px", fontSize: "12px",
                                        fontWeight: "600",
                                        backgroundColor: doc.isApproved ? "#d1fae5" : "#fef3c7",
                                        color: doc.isApproved ? "#065f46" : "#92400e",
                                    }}>
                                        {doc.isApproved ? "✅ Approved" : "⏳ Pending"}
                                    </span>

                                    {!doc.isApproved ? (
                                        <button
                                            onClick={() => handleApprove(doc._id)}
                                            style={{
                                                padding: "8px 18px", backgroundColor: "#2d6a4f",
                                                color: "white", border: "none", borderRadius: "10px",
                                                cursor: "pointer", fontSize: "13px", fontWeight: "600",
                                            }}
                                        >
                                            Approve
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => handleReject(doc._id)}
                                            style={{
                                                padding: "8px 18px", backgroundColor: "#fee2e2",
                                                color: "#dc2626", border: "none", borderRadius: "10px",
                                                cursor: "pointer", fontSize: "13px", fontWeight: "600",
                                            }}
                                        >
                                            Revoke
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* PATIENTS */}
            {activeTab === "patients" && (
                <div style={{ animation: "fadeInUp 0.5s ease" }}>
                    <h2 style={{ margin: "0 0 20px", fontSize: "20px", fontWeight: "700" }}>
                        All Patients ({patients.length})
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {patients.map((patient) => (
                            <div key={patient._id} style={{
                                backgroundColor: "white", borderRadius: "16px",
                                padding: "20px 24px", display: "flex",
                                alignItems: "center", gap: "16px",
                                boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
                            }}>
                                <div style={{
                                    width: "48px", height: "48px", borderRadius: "50%",
                                    backgroundColor: "#d1fae5", color: "#065f46",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: "18px", fontWeight: "700", flexShrink: 0,
                                }}>
                                    {patient.name?.charAt(0)}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ margin: "0 0 2px", fontWeight: "700", fontSize: "15px" }}>
                                        {patient.name}
                                    </p>
                                    <p style={{ margin: "0 0 2px", color: "#6b7280", fontSize: "13px" }}>
                                        {patient.email} • {patient.phone}
                                    </p>
                                    <p style={{ margin: 0, color: "#9ca3af", fontSize: "12px" }}>
                                        Age: {patient.age || "N/A"} • Blood Group: {patient.bloodGroup || "N/A"}
                                    </p>
                                </div>
                                <span style={{
                                    padding: "6px 14px", borderRadius: "20px", fontSize: "12px",
                                    fontWeight: "600", backgroundColor: "#dbeafe", color: "#1e40af",
                                }}>
                                    Patient
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* BOOKINGS */}
            {activeTab === "bookings" && (
                <div style={{ animation: "fadeInUp 0.5s ease" }}>
                    <h2 style={{ margin: "0 0 20px", fontSize: "20px", fontWeight: "700" }}>
                        All Bookings ({bookings.length})
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {bookings.map((booking) => (
                            <div key={booking._id} style={{
                                backgroundColor: "white", borderRadius: "16px",
                                padding: "20px 24px",
                                boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                    <div>
                                        <p style={{ margin: "0 0 4px", fontWeight: "700", fontSize: "15px" }}>
                                            {booking.patient?.name}
                                            <span style={{ color: "#6b7280", fontWeight: "400" }}> → </span>
                                            {booking.doctor?.name}
                                        </p>
                                        <p style={{ margin: "0 0 4px", color: "#6b7280", fontSize: "13px" }}>
                                            {booking.doctor?.specialization} • {booking.hospital?.name}
                                        </p>
                                        <p style={{ margin: 0, color: "#9ca3af", fontSize: "12px" }}>
                                            📅 {new Date(booking.date).toLocaleDateString("en-IN", {
                                                day: "numeric", month: "short", year: "numeric"
                                            })}
                                        </p>
                                    </div>
                                    <span style={{
                                        padding: "6px 14px", borderRadius: "20px", fontSize: "12px",
                                        fontWeight: "600",
                                        backgroundColor: booking.status === "confirmed" ? "#d1fae5" :
                                            booking.status === "cancelled" ? "#fee2e2" : "#dbeafe",
                                        color: booking.status === "confirmed" ? "#065f46" :
                                            booking.status === "cancelled" ? "#dc2626" : "#1e40af",
                                    }}>
                                        {booking.status}
                                    </span>
                                </div>
                                {booking.symptoms && (
                                    <p style={{
                                        margin: "12px 0 0", padding: "10px 14px",
                                        backgroundColor: "#f9fafb", borderRadius: "10px",
                                        fontSize: "13px", color: "#374151",
                                    }}>
                                        🩺 {booking.symptoms}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}