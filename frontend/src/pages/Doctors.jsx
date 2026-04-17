import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { getDoctorsByDepartment } from "../api/doctors";

export default function Doctors() {
    const { id, dept } = useParams();
    const navigate = useNavigate();
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDoctors = async () => {
            try {
                const res = await getDoctorsByDepartment(id, dept);
                setDoctors(res.data);
            } catch (err) {
                console.log("Error fetching doctors:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchDoctors();
    }, [id, dept]);

    const avatarUrl = (name) =>
        `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2d6a4f&color=fff&size=200&bold=true`;

    if (loading) return (
        <div style={{ padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "18px" }}>
            👨‍⚕️ Loading doctors...
        </div>
    );

    if (doctors.length === 0) return (
        <div style={{ padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "18px" }}>
            No doctors found for this department
        </div>
    );

    return (
        <div style={{ padding: "40px" }}>
            <h1 style={{ marginBottom: "8px" }}>Doctors - {dept}</h1>
            <p style={{ color: "#6b7280", marginBottom: "30px" }}>
                {doctors.length} doctors available
            </p>

            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: "20px",
            }}>
                {doctors.map((doc) => (
                    <div
                        key={doc._id}
                        style={{
                            padding: "24px",
                            borderRadius: "20px",
                            textAlign: "center",
                            background: "white",
                            boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
                            transition: "0.3s",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateY(-4px)";
                            e.currentTarget.style.boxShadow = "0 12px 30px rgba(45,106,79,0.15)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.06)";
                        }}
                    >
                        <img
                            src={avatarUrl(doc.name)}
                            alt={doc.name}
                            style={{
                                width: "100px",
                                height: "100px",
                                borderRadius: "50%",
                                objectFit: "cover",
                                marginBottom: "16px",
                                border: "3px solid #f0f7f4",
                            }}
                        />
                        <h3 style={{ margin: "0 0 6px 0" }}>{doc.name}</h3>
                        <p style={{ color: "#6b7280", margin: "0 0 4px 0", fontSize: "14px" }}>
                            {doc.qualification}
                        </p>
                        <p style={{ color: "#6b7280", margin: "0 0 12px 0", fontSize: "14px" }}>
                            {doc.experience} years experience
                        </p>
                        <p style={{ margin: "0 0 16px 0", fontSize: "16px" }}>
                            ⭐ {doc.rating}
                        </p>
                        <button
                            onClick={() => navigate(`/book/${doc._id}`)}
                            style={{
                                backgroundColor: "#2d6a4f",
                                color: "white",
                                border: "none",
                                padding: "12px 28px",
                                borderRadius: "25px",
                                fontSize: "14px",
                                fontWeight: "600",
                                cursor: "pointer",
                                width: "100%",
                                transition: "0.2s",
                            }}
                            onMouseEnter={(e) => e.target.style.backgroundColor = "#1e4d37"}
                            onMouseLeave={(e) => e.target.style.backgroundColor = "#2d6a4f"}
                        >
                            Book Appointment
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}