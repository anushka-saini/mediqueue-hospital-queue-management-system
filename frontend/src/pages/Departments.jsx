import {
    HeartPulse, Brain, Bone, Baby,
    Stethoscope, Smile, Ear, User,
    Activity, Microscope,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { getDoctorsByDepartment } from "../api/doctors";

const departments = [
    { id: "Cardiology", name: "Cardiology", icon: HeartPulse },
    { id: "Neurology", name: "Neurology", icon: Brain },
    { id: "Orthopedic", name: "Orthopedic", icon: Bone },
    { id: "Gynecology", name: "Gynecology", icon: Baby },
    { id: "General Physician", name: "General Physician", icon: Stethoscope },
    { id: "Dental", name: "Dental", icon: Smile },
    { id: "ENT", name: "ENT", icon: Ear },
    { id: "Dermatology", name: "Dermatology", icon: User },
    { id: "Pediatrics", name: "Pediatrics", icon: Baby },
    { id: "Oncology", name: "Oncology", icon: Microscope },
];

export default function Departments() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [doctorCounts, setDoctorCounts] = useState({});

    useEffect(() => {
        fetchCounts();
    }, [id]);

    const fetchCounts = async () => {
        const counts = {};
        for (const dept of departments) {
            try {
                const res = await getDoctorsByDepartment(id, dept.id);
                counts[dept.id] = res.data.length;
            } catch {
                counts[dept.id] = 0;
            }
        }
        setDoctorCounts(counts);
    };

    return (
        <div style={{ padding: "40px" }}>
            <h1 style={{ marginBottom: "8px" }}>All Specialities</h1>
            <p style={{ color: "#6b7280", marginBottom: "30px" }}>
                Select a department to find available doctors
            </p>

            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: "20px",
            }}>
                {departments.map((dept) => {
                    const Icon = dept.icon;
                    const count = doctorCounts[dept.id];
                    return (
                        <div
                            key={dept.id}
                            onClick={() => navigate(`/hospital/${id}/doctors/${dept.id}`)}
                            style={{
                                padding: "25px", borderRadius: "20px",
                                cursor: "pointer", textAlign: "center",
                                background: "white",
                                boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
                                transition: "all 0.3s ease",
                                opacity: count === 0 ? 0.6 : 1,
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = "scale(1.05)";
                                e.currentTarget.style.boxShadow = "0 8px 25px rgba(45,106,79,0.15)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = "scale(1)";
                                e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.06)";
                            }}
                        >
                            <div style={{
                                backgroundColor: "#f0f7f4", borderRadius: "50%",
                                width: "70px", height: "70px",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                margin: "0 auto 14px",
                            }}>
                                <Icon size={34} color="#2d6a4f" />
                            </div>
                            <h3 style={{ margin: "0 0 6px 0", fontSize: "16px" }}>{dept.name}</h3>
                            <p style={{ color: "#888", margin: 0, fontSize: "14px" }}>
                                {count === undefined
                                    ? "Loading..."
                                    : count === 0
                                        ? "No doctors available"
                                        : `${count} Doctor${count > 1 ? "s" : ""} available`}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}