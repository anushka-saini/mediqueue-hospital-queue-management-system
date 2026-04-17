import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/triage.css";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

const symptomMap = {
    chest: { dept: "Cardiology", severity: 8, keywords: ["chest pain", "heart", "palpitation", "angina", "chest tightness"] },
    neuro: { dept: "Neurology", severity: 6, keywords: ["headache", "migraine", "seizure", "dizzy", "dizziness", "stroke", "numbness"] },
    ortho: { dept: "Orthopedic", severity: 5, keywords: ["bone", "joint", "fracture", "back pain", "knee", "shoulder pain", "spine"] },
    gyno: { dept: "Gynecology", severity: 6, keywords: ["period", "pregnancy", "uterus", "ovary", "menstrual", "vaginal", "breast"] },
    general: { dept: "General Physician", severity: 3, keywords: ["fever", "cold", "cough", "fatigue", "weakness", "vomiting", "nausea", "diarrhea"] },
    dental: { dept: "Dental", severity: 4, keywords: ["tooth", "gum", "dental", "teeth", "cavity", "toothache"] },
    ent: { dept: "ENT", severity: 4, keywords: ["ear", "nose", "throat", "hearing", "sinus", "tonsil", "snoring"] },
    skin: { dept: "Dermatology", severity: 3, keywords: ["rash", "skin", "acne", "itch", "allergy", "hives", "eczema"] },
    child: { dept: "Pediatrics", severity: 5, keywords: ["child", "baby", "infant", "toddler", "kids", "my son", "my daughter"] },
    cancer: { dept: "Oncology", severity: 9, keywords: ["cancer", "tumor", "lump", "growth", "oncology", "malignant"] },
};

const detectSymptoms = (text) => {
    text = text.toLowerCase();
    let maxSeverity = 0;
    let detectedDept = "General Physician";
    let matched = [];

    for (const [key, val] of Object.entries(symptomMap)) {
        for (const keyword of val.keywords) {
            if (text.includes(keyword)) {
                if (!matched.includes(keyword)) matched.push(keyword);
                if (val.severity > maxSeverity) {
                    maxSeverity = val.severity;
                    detectedDept = val.dept;
                }
            }
        }
    }

    let severityLabel = "Low";
    let severityColor = "#065f46";
    let severityBg = "#d1fae5";
    if (maxSeverity >= 8) {
        severityLabel = "Critical";
        severityColor = "#dc2626";
        severityBg = "#fee2e2";
    } else if (maxSeverity >= 6) {
        severityLabel = "High";
        severityColor = "#ea580c";
        severityBg = "#ffedd5";
    } else if (maxSeverity >= 4) {
        severityLabel = "Medium";
        severityColor = "#d97706";
        severityBg = "#fef3c7";
    }

    return { dept: detectedDept, severity: maxSeverity, severityLabel, severityColor, severityBg, matched };
};

const callGroq = async (symptoms, dept, severityLabel, isFollowup = false) => {
    const systemPrompt = `You are Dr. MediQueue, a compassionate and experienced medical triage AI assistant. 
You speak in a warm, conversational tone like a real doctor would. 
You never diagnose but guide patients empathetically.
Keep responses to 3-4 sentences maximum.
Never use bullet points. Speak naturally like a human doctor.
Always end with encouragement.`;

    const userPrompt = isFollowup
        ? `A patient is asking a followup question: "${symptoms}". 
       They were already advised to see a ${dept} specialist.
       Answer their question naturally and empathetically in 2-3 sentences.`
        : `A patient says: "${symptoms}".
       My analysis shows: Department needed: ${dept}, Severity: ${severityLabel}.
       Respond as a caring doctor would in a consultation. 
       Acknowledge their concern, briefly explain why ${dept} is recommended,
       give one practical tip they can do right now, and encourage them to book.
       Sound human and warm, not robotic.`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: "llama3-8b-8192",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt },
            ],
            max_tokens: 250,
            temperature: 0.85,
        }),
    });

    const data = await res.json();
    return data.choices?.[0]?.message?.content || "Please consult a doctor for proper diagnosis.";
};

export default function Triage() {
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        {
            sender: "bot",
            type: "text",
            text: "👋 Hello! I'm Dr. MediQueue, your AI health assistant. I'm here to help you understand your symptoms and guide you to the right specialist. Please describe what you're experiencing and I'll do my best to help you!",
        },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState("symptoms");
    const [triageResult, setTriageResult] = useState(null);
    const chatRef = useRef(null);

    useEffect(() => {
        if (chatRef.current) {
            chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }
    }, [messages, loading]);

    const addMessage = (msg) => {
        setMessages((prev) => [...prev, msg]);
    };

    const handleSend = async () => {
        if (!input.trim() || loading) return;
        const userText = input.trim();
        setInput("");

        addMessage({ sender: "user", type: "text", text: userText });

        if (step === "symptoms") {
            setLoading(true);
            try {
                const result = detectSymptoms(userText);
                setTriageResult(result);

                let aiResponse = "";
                try {
                    aiResponse = await callGroq(userText, result.dept, result.severityLabel, false);
                } catch (err) {
                    aiResponse = `I can see you're dealing with some concerning symptoms. Based on what you've described, I'd recommend seeing a ${result.dept} specialist who can properly evaluate your condition. In the meantime, make sure to stay hydrated and rest. Please don't delay booking an appointment!`;
                }

                await new Promise(r => setTimeout(r, 500));
                addMessage({ sender: "bot", type: "text", text: aiResponse });

                await new Promise(r => setTimeout(r, 800));
                addMessage({
                    sender: "bot",
                    type: "result",
                    dept: result.dept,
                    severity: result.severityLabel,
                    severityColor: result.severityColor,
                    severityBg: result.severityBg,
                    matched: result.matched,
                });

                if (result.severity >= 8) {
                    await new Promise(r => setTimeout(r, 600));
                    addMessage({
                        sender: "bot",
                        type: "text",
                        text: "🚨 I'm genuinely concerned about your symptoms. Please consider visiting the emergency department immediately or calling emergency services. Your health is the priority right now.",
                    });
                } else {
                    await new Promise(r => setTimeout(r, 600));
                    addMessage({
                        sender: "bot",
                        type: "text",
                        text: "Do you have any other questions about your symptoms or the recommended specialist? I'm here to help! 😊",
                    });
                }

                setStep("followup");
            } catch (err) {
                addMessage({ sender: "bot", type: "text", text: "Sorry, something went wrong. Please try again." });
            } finally {
                setLoading(false);
            }
        } else if (step === "followup") {
            setLoading(true);
            try {
                const aiResponse = await callGroq(
                    userText,
                    triageResult?.dept || "General Physician",
                    triageResult?.severityLabel || "Medium",
                    true
                );
                await new Promise(r => setTimeout(r, 400));
                addMessage({ sender: "bot", type: "text", text: aiResponse });
            } catch (err) {
                addMessage({ sender: "bot", type: "text", text: "Please consult a doctor for more specific advice." });
            } finally {
                setLoading(false);
            }
        }
    };

    const faqs = [
        "I have chest pain and shortness of breath",
        "Severe headache for 3 days",
        "High fever with body ache",
        "Skin rash and itching",
        "Knee pain after injury",
    ];

    return (
        <div style={{
            padding: "30px", minHeight: "100vh",
            backgroundColor: "#eef2f1", display: "flex",
            flexDirection: "column", alignItems: "center",
        }}>
            <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .triage-input:focus {
          outline: none;
          border-color: #2d6a4f !important;
          box-shadow: 0 0 0 3px rgba(45,106,79,0.12);
        }
      `}</style>

            {/* HEADER */}
            <div style={{
                width: "100%", maxWidth: "800px",
                marginBottom: "20px", animation: "fadeInUp 0.5s ease",
            }}>
                <h1 style={{ margin: "0 0 6px", fontSize: "28px", fontWeight: "800" }}>
                    🤖 AI Triage Assistant
                </h1>
                <p style={{ margin: 0, color: "#6b7280" }}>
                    Describe your symptoms and get instant medical guidance
                </p>
            </div>

            {/* FAQ QUICK BUTTONS */}
            <div style={{
                width: "100%", maxWidth: "800px",
                display: "flex", flexWrap: "wrap", gap: "8px",
                marginBottom: "16px", animation: "fadeInUp 0.6s ease",
            }}>
                {faqs.map((faq, i) => (
                    <button
                        key={i}
                        onClick={() => setInput(faq)}
                        style={{
                            padding: "8px 16px", borderRadius: "20px",
                            border: "1.5px solid #e5e7eb", backgroundColor: "white",
                            color: "#374151", cursor: "pointer", fontSize: "13px",
                            fontWeight: "500", transition: "all 0.2s ease",
                        }}
                        onMouseEnter={(e) => {
                            e.target.style.backgroundColor = "#f0f7f4";
                            e.target.style.borderColor = "#2d6a4f";
                            e.target.style.color = "#2d6a4f";
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.backgroundColor = "white";
                            e.target.style.borderColor = "#e5e7eb";
                            e.target.style.color = "#374151";
                        }}
                    >
                        {faq}
                    </button>
                ))}
            </div>

            {/* CHAT BOX */}
            <div style={{
                width: "100%", maxWidth: "800px",
                backgroundColor: "white", borderRadius: "24px",
                boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
                overflow: "hidden", animation: "fadeInUp 0.7s ease",
            }}>

                {/* CHAT HEADER */}
                <div style={{
                    background: "linear-gradient(135deg, #1f4d44, #2d6a4f)",
                    padding: "20px 24px", display: "flex",
                    alignItems: "center", gap: "14px",
                }}>
                    <div style={{
                        width: "46px", height: "46px", borderRadius: "12px",
                        backgroundColor: "rgba(255,255,255,0.2)",
                        display: "flex", alignItems: "center",
                        justifyContent: "center", fontSize: "22px",
                    }}>
                        🤖
                    </div>
                    <div>
                        <p style={{ margin: 0, fontWeight: "700", color: "white", fontSize: "16px" }}>
                            Dr. MediQueue AI
                        </p>
                        <p style={{ margin: 0, color: "rgba(255,255,255,0.7)", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ animation: "pulse 2s infinite", color: "#4ade80" }}>●</span>
                            Online • Powered by Llama 3
                        </p>
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                        <span style={{
                            backgroundColor: "rgba(255,255,255,0.15)", color: "white",
                            padding: "4px 12px", borderRadius: "20px", fontSize: "11px",
                            fontWeight: "600",
                        }}>
                            ⚕️ Not a substitute for medical advice
                        </span>
                    </div>
                </div>

                {/* MESSAGES */}
                <div
                    ref={chatRef}
                    style={{
                        padding: "24px", height: "420px",
                        overflowY: "auto", display: "flex",
                        flexDirection: "column", gap: "16px",
                        backgroundColor: "#fafafa",
                    }}
                >
                    {messages.map((msg, i) => (
                        <div key={i} style={{
                            display: "flex",
                            justifyContent: msg.sender === "user" ? "flex-end" : "flex-start",
                            animation: "slideUp 0.3s ease",
                        }}>
                            {msg.type === "text" && (
                                <div style={{
                                    maxWidth: "70%", padding: "14px 18px",
                                    borderRadius: msg.sender === "user"
                                        ? "18px 18px 4px 18px"
                                        : "18px 18px 18px 4px",
                                    backgroundColor: msg.sender === "user" ? "#2d6a4f" : "white",
                                    color: msg.sender === "user" ? "white" : "#1a1a1a",
                                    fontSize: "14px", lineHeight: "1.7",
                                    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
                                }}>
                                    {msg.text}
                                </div>
                            )}

                            {msg.type === "result" && (
                                <div style={{
                                    maxWidth: "85%", width: "100%",
                                    backgroundColor: "white", borderRadius: "16px",
                                    padding: "20px", boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                                    border: "1.5px solid #e5e7eb",
                                }}>
                                    <p style={{ margin: "0 0 16px", fontWeight: "800", fontSize: "16px", color: "#1a1a1a" }}>
                                        🩺 Triage Result
                                    </p>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                                        <div style={{
                                            backgroundColor: "#f0f7f4", borderRadius: "12px",
                                            padding: "14px", textAlign: "center",
                                        }}>
                                            <p style={{ margin: "0 0 4px", fontSize: "11px", color: "#6b7280", fontWeight: "600", textTransform: "uppercase" }}>
                                                Recommended
                                            </p>
                                            <p style={{ margin: 0, fontSize: "15px", fontWeight: "800", color: "#2d6a4f" }}>
                                                {msg.dept}
                                            </p>
                                        </div>
                                        <div style={{
                                            backgroundColor: msg.severityBg, borderRadius: "12px",
                                            padding: "14px", textAlign: "center",
                                        }}>
                                            <p style={{ margin: "0 0 4px", fontSize: "11px", color: "#6b7280", fontWeight: "600", textTransform: "uppercase" }}>
                                                Severity
                                            </p>
                                            <p style={{ margin: 0, fontSize: "15px", fontWeight: "800", color: msg.severityColor }}>
                                                {msg.severity}
                                            </p>
                                        </div>
                                    </div>

                                    {msg.matched?.length > 0 && (
                                        <div style={{ marginBottom: "16px" }}>
                                            <p style={{ margin: "0 0 8px", fontSize: "12px", color: "#6b7280", fontWeight: "600", textTransform: "uppercase" }}>
                                                Detected Symptoms
                                            </p>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                                {msg.matched.map((s, i) => (
                                                    <span key={i} style={{
                                                        backgroundColor: "#f0f7f4", color: "#2d6a4f",
                                                        padding: "4px 12px", borderRadius: "20px",
                                                        fontSize: "12px", fontWeight: "600",
                                                    }}>
                                                        {s}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                        <button
                                            onClick={() => navigate("/hospitals")}
                                            style={{
                                                width: "100%", padding: "14px",
                                                backgroundColor: "#2d6a4f", color: "white",
                                                border: "none", borderRadius: "12px",
                                                fontSize: "14px", fontWeight: "700",
                                                cursor: "pointer", transition: "all 0.2s ease",
                                            }}
                                            onMouseEnter={(e) => e.target.style.backgroundColor = "#1e4d37"}
                                            onMouseLeave={(e) => e.target.style.backgroundColor = "#2d6a4f"}
                                        >
                                            🏥 Find {msg.dept} Doctor Near Me
                                        </button>
                                        <p style={{ margin: 0, textAlign: "center", fontSize: "12px", color: "#6b7280" }}>
                                            You'll see hospitals with {msg.dept} specialists sorted by distance
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}

                    {loading && (
                        <div style={{
                            display: "flex", gap: "6px", padding: "14px 18px",
                            backgroundColor: "white", borderRadius: "18px 18px 18px 4px",
                            width: "fit-content", boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
                            alignItems: "center",
                        }}>
                            {[0, 1, 2].map((i) => (
                                <div key={i} style={{
                                    width: "8px", height: "8px", borderRadius: "50%",
                                    backgroundColor: "#2d6a4f",
                                    animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite`,
                                }} />
                            ))}
                        </div>
                    )}
                </div>

                {/* INPUT */}
                <div style={{
                    padding: "16px 24px", borderTop: "1px solid #e5e7eb",
                    backgroundColor: "white", display: "flex", gap: "12px",
                }}>
                    <input
                        className="triage-input"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                        placeholder="Describe your symptoms..."
                        style={{
                            flex: 1, padding: "14px 20px",
                            borderRadius: "25px", border: "1.5px solid #e5e7eb",
                            fontSize: "14px", backgroundColor: "#fafafa",
                            fontFamily: "inherit", transition: "all 0.2s ease",
                        }}
                    />
                    <button
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        style={{
                            padding: "14px 24px",
                            backgroundColor: input.trim() && !loading ? "#2d6a4f" : "#e5e7eb",
                            color: input.trim() && !loading ? "white" : "#9ca3af",
                            border: "none", borderRadius: "25px",
                            fontSize: "14px", fontWeight: "700",
                            cursor: input.trim() && !loading ? "pointer" : "not-allowed",
                            transition: "all 0.2s ease", whiteSpace: "nowrap",
                        }}
                    >
                        {loading ? "..." : "Send →"}
                    </button>
                </div>

                {/* DISCLAIMER */}
                <div style={{
                    padding: "12px 24px", backgroundColor: "#fef3c7",
                    borderTop: "1px solid #fde68a",
                    textAlign: "center", fontSize: "12px", color: "#92400e",
                }}>
                    ⚠️ This AI assistant provides general guidance only. Always consult a qualified doctor for medical advice.
                </div>
            </div>
        </div>
    );
}