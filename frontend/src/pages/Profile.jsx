import { User, Activity, Mail, Phone, Droplets, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Profile() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const stored = localStorage.getItem("user");
        if (!stored) {
            navigate("/login");
        } else {
            setUser(JSON.parse(stored));
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    if (!user) return null;

    return (
        <div style={s.page}>
            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

            <div style={s.header}>
                <div style={s.avatar}>
                    {user.name?.charAt(0).toUpperCase()}
                </div>
                <h1 style={s.name}>{user.name}</h1>
                <p style={s.email}>{user.email}</p>
                <span style={s.roleBadge}>
                    {user.role === "patient" ? "🧑‍⚕️ Patient" : "👨‍⚕️ Doctor"}
                </span>
            </div>

            <div style={s.card}>
                <h2 style={s.sectionTitle}>
                    <User size={18} color="#2d6a4f" /> Personal Information
                </h2>

                <div style={s.grid}>
                    <div style={s.infoItem}>
                        <span style={s.label}>Full Name</span>
                        <span style={s.value}>{user.name}</span>
                    </div>
                    <div style={s.infoItem}>
                        <span style={s.label}>Email</span>
                        <span style={s.value}>{user.email}</span>
                    </div>
                    <div style={s.infoItem}>
                        <span style={s.label}>Role</span>
                        <span style={s.value}>{user.role}</span>
                    </div>
                    <div style={s.infoItem}>
                        <span style={s.label}>Member Since</span>
                        <span style={s.value}>
                            {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                        </span>
                    </div>
                </div>

                <button style={s.logoutBtn} onClick={handleLogout}>
                    <LogOut size={16} />
                    Logout
                </button>
            </div>
        </div>
    );
}

const s = {
    page: {
        padding: "40px",
        minHeight: "100vh",
        backgroundColor: "#f0f7f4",
        animation: "fadeInUp 0.5s ease",
    },
    header: {
        textAlign: "center",
        marginBottom: "32px",
    },
    avatar: {
        width: "90px",
        height: "90px",
        borderRadius: "50%",
        backgroundColor: "#2d6a4f",
        color: "white",
        fontSize: "36px",
        fontWeight: "800",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        margin: "0 auto 16px",
        boxShadow: "0 8px 24px rgba(45,106,79,0.3)",
    },
    name: { fontSize: "28px", fontWeight: "800", margin: "0 0 6px" },
    email: { color: "#6b7280", margin: "0 0 12px" },
    roleBadge: {
        backgroundColor: "#d1fae5",
        color: "#065f46",
        padding: "6px 16px",
        borderRadius: "20px",
        fontSize: "14px",
        fontWeight: "600",
    },
    card: {
        backgroundColor: "white",
        borderRadius: "20px",
        padding: "32px",
        maxWidth: "700px",
        margin: "0 auto",
        boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
    },
    sectionTitle: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "18px",
        fontWeight: "700",
        marginBottom: "24px",
        paddingBottom: "12px",
        borderBottom: "2px solid #f0f7f4",
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "20px",
        marginBottom: "32px",
    },
    infoItem: {
        display: "flex",
        flexDirection: "column",
        gap: "4px",
    },
    label: {
        fontSize: "12px",
        fontWeight: "600",
        color: "#9ca3af",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
    },
    value: {
        fontSize: "16px",
        fontWeight: "600",
        color: "#1a1a1a",
    },
    logoutBtn: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "12px 24px",
        backgroundColor: "#fee2e2",
        color: "#dc2626",
        border: "none",
        borderRadius: "12px",
        fontSize: "15px",
        fontWeight: "600",
        cursor: "pointer",
    },
};