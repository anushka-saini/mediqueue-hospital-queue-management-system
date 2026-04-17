import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser, registerUser } from "../api/auth";
import { registerDoctor, loginDoctor } from "../api/doctors";

export default function Login() {
    const navigate = useNavigate();
    const [mode, setMode] = useState("login");
    const [role, setRole] = useState("patient");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({
        name: "", email: "", password: "", phone: "",
        age: "", bloodGroup: "", medicalHistory: "",
        specialization: "", experience: "", qualification: "", hospitalId: "",
    });

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async () => {
        setLoading(true);
        setError("");
        try {
            if (mode === "login") {
                if (role === "patient") {
                    const res = await loginUser({ email: form.email, password: form.password });
                    const user = res.data.user;
                    localStorage.setItem("token", res.data.token);
                    localStorage.setItem("user", JSON.stringify(user));
                    if (user.role === "admin") navigate("/admin");
                    else if (user.role === "reception") navigate("/reception");
                    else navigate("/profile");

                } else if (role === "reception") {
                    // Reception uses the same /auth/login endpoint
                    const res = await loginUser({ email: form.email, password: form.password });
                    const user = res.data.user;
                    if (user.role !== "reception") {
                        setError("This account is not a reception account.");
                        return;
                    }
                    localStorage.setItem("token", res.data.token);
                    localStorage.setItem("user", JSON.stringify(user));
                    navigate("/reception");

                } else {
                    // Doctor login
                    const res = await loginDoctor({ email: form.email, password: form.password });
                    localStorage.setItem("token", res.data.token);
                    localStorage.setItem("user", JSON.stringify({
                        id: res.data.doctor._id || res.data.doctor.id,
                        _id: res.data.doctor._id || res.data.doctor.id,
                        name: res.data.doctor.name,
                        email: res.data.doctor.email,
                        role: "doctor",
                        specialization: res.data.doctor.specialization,
                        hospitalName: res.data.doctor.hospitalName,
                        hospitalId: res.data.doctor.hospitalId,
                    }));
                    navigate("/doctor");
                }
            } else {
                // Register — only patients and doctors can self-register
                if (role === "patient") {
                    const res = await registerUser({
                        name: form.name, email: form.email, password: form.password,
                        phone: form.phone, age: form.age, bloodGroup: form.bloodGroup,
                        medicalHistory: form.medicalHistory,
                    });
                    localStorage.setItem("token", res.data.token);
                    localStorage.setItem("user", JSON.stringify(res.data.user));
                    navigate("/profile");
                } else if (role === "doctor") {
                    await registerDoctor({
                        name: form.name, email: form.email, password: form.password,
                        phone: form.phone, specialization: form.specialization,
                        experience: form.experience, qualification: form.qualification,
                        hospitalId: form.hospitalId,
                    });
                    setMode("login");
                    setError("");
                    alert("Doctor registered! Awaiting hospital approval. Please login once approved.");
                } else {
                    setError("Reception accounts are created by the administrator only.");
                }
            }
        } catch (err) {
            setError(err.response?.data?.message || "Invalid credentials");
        } finally {
            setLoading(false);
        }
    };

    const roles = [
        { key: "patient", label: "🧑‍⚕️ Patient" },
        { key: "reception", label: "🏥 Reception" },
        { key: "doctor", label: "👨‍⚕️ Doctor" },
    ];

    return (
        <div style={s.page}>
            <style>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(24px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                input:focus, select:focus, textarea:focus {
                    outline: none !important;
                    border-color: #2d6a4f !important;
                    box-shadow: 0 0 0 3px rgba(45,106,79,0.12) !important;
                }
            `}</style>

            <div style={s.card}>
                <div style={s.logo}>🏥</div>
                <h2 style={s.title}>
                    {mode === "login" ? "Welcome Back" : "Join MediQueue"}
                </h2>
                <p style={s.subtitle}>
                    {mode === "login" ? "Sign in to your account" : "Create your account"}
                </p>

                {/* ROLE TOGGLE */}
                <div style={s.roleToggle}>
                    {roles.map(r => (
                        <button
                            key={r.key}
                            style={{ ...s.roleBtn, ...(role === r.key ? s.roleActive : {}) }}
                            onClick={() => { setRole(r.key); setError(""); }}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>

                {/* Reception hint */}
                {mode === "login" && role === "reception" && (
                    <div style={s.hint}>
                        💡 Use your reception credentials.<br />
                        Email format: <strong>reception.hospitalname@mediqueue.com</strong><br />
                        Password format: <strong>recvhospitalname123</strong>
                    </div>
                )}

                {error && <div style={s.error}>{error}</div>}

                <div style={s.form}>
                    {mode === "register" && role !== "reception" && (
                        <>
                            <input style={s.input} name="name" placeholder="Full Name" value={form.name} onChange={handleChange} />
                            <input style={s.input} name="phone" placeholder="Phone Number" value={form.phone} onChange={handleChange} />
                        </>
                    )}

                    <input style={s.input} name="email" type="email" placeholder="Email Address" value={form.email} onChange={handleChange} />
                    <input style={s.input} name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} />

                    {mode === "register" && role === "patient" && (
                        <>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <input style={s.input} name="age" type="number" placeholder="Age" value={form.age} onChange={handleChange} />
                                <select style={s.input} name="bloodGroup" value={form.bloodGroup} onChange={handleChange}>
                                    <option value="">Blood Group</option>
                                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(b => (
                                        <option key={b}>{b}</option>
                                    ))}
                                </select>
                            </div>
                            <textarea
                                style={{ ...s.input, height: "80px", resize: "none" }}
                                name="medicalHistory"
                                placeholder="Medical History (optional)"
                                value={form.medicalHistory}
                                onChange={handleChange}
                            />
                        </>
                    )}

                    {mode === "register" && role === "doctor" && (
                        <>
                            <select style={s.input} name="specialization" value={form.specialization} onChange={handleChange}>
                                <option value="">Select Specialization</option>
                                {["Cardiology", "Neurology", "Orthopedic", "Gynecology", "General Physician", "Dental", "ENT", "Dermatology", "Pediatrics", "Oncology"].map(sp => (
                                    <option key={sp}>{sp}</option>
                                ))}
                            </select>
                            <input style={s.input} name="qualification" placeholder="Qualification (MBBS, MD...)" value={form.qualification} onChange={handleChange} />
                            <input style={s.input} name="experience" type="number" placeholder="Experience (years)" value={form.experience} onChange={handleChange} />
                            <input style={s.input} name="hospitalId" placeholder="Hospital ID" value={form.hospitalId} onChange={handleChange} />
                        </>
                    )}

                    <button
                        style={{ ...s.btn, opacity: loading ? 0.7 : 1 }}
                        onClick={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? "Please wait..." : mode === "login"
                            ? `Sign In as ${role === "patient" ? "Patient" : role === "reception" ? "Reception" : "Doctor"}`
                            : `Register as ${role === "patient" ? "Patient" : "Doctor"}`
                        }
                    </button>
                </div>

                {role !== "reception" && (
                    <p style={s.toggle}>
                        {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                        <span
                            style={s.toggleLink}
                            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                        >
                            {mode === "login" ? "Register" : "Sign In"}
                        </span>
                    </p>
                )}
            </div>
        </div>
    );
}

const s = {
    page: {
        minHeight: "100vh", display: "flex",
        alignItems: "center", justifyContent: "center",
        backgroundColor: "#f0f7f4", animation: "fadeInUp 0.5s ease",
    },
    card: {
        backgroundColor: "white", padding: "44px",
        borderRadius: "24px", boxShadow: "0 8px 40px rgba(0,0,0,0.08)",
        width: "100%", maxWidth: "460px",
    },
    logo: { fontSize: "48px", textAlign: "center", marginBottom: "16px" },
    title: { textAlign: "center", fontSize: "26px", fontWeight: "800", margin: "0 0 8px" },
    subtitle: { textAlign: "center", color: "#6b7280", marginBottom: "16px" },
    roleToggle: {
        display: "flex", backgroundColor: "#f3f4f6",
        borderRadius: "12px", padding: "4px",
        marginBottom: "20px", gap: "4px",
    },
    roleBtn: {
        flex: 1, padding: "10px", border: "none",
        borderRadius: "10px", cursor: "pointer",
        fontSize: "13px", fontWeight: "600",
        backgroundColor: "transparent", color: "#6b7280",
        transition: "all 0.2s ease",
    },
    roleActive: {
        backgroundColor: "white", color: "#2d6a4f",
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    },
    hint: {
        backgroundColor: "#f0f7f4", borderRadius: "10px",
        padding: "10px 14px", marginBottom: "16px",
        fontSize: "13px", color: "#2d6a4f", lineHeight: "1.7",
    },
    error: {
        backgroundColor: "#fee2e2", color: "#dc2626",
        padding: "12px 16px", borderRadius: "10px",
        marginBottom: "16px", fontSize: "14px",
    },
    form: { display: "flex", flexDirection: "column", gap: "12px" },
    input: {
        padding: "13px 16px", borderRadius: "12px",
        border: "1.5px solid #e5e7eb", fontSize: "15px",
        backgroundColor: "#fafafa", width: "100%",
        boxSizing: "border-box", fontFamily: "inherit",
        transition: "all 0.2s ease",
    },
    btn: {
        padding: "15px", backgroundColor: "#2d6a4f",
        color: "white", border: "none", borderRadius: "12px",
        fontSize: "16px", fontWeight: "700", cursor: "pointer",
        marginTop: "4px", boxShadow: "0 4px 15px rgba(45,106,79,0.3)",
        transition: "all 0.2s ease",
    },
    toggle: { textAlign: "center", marginTop: "20px", color: "#6b7280", fontSize: "14px" },
    toggleLink: { color: "#2d6a4f", fontWeight: "700", cursor: "pointer" },
};
