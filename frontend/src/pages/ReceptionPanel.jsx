import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const TIME_SLOTS = [
    { id: "S1", label: "Morning 1",   start: "09:00", end: "10:00" },
    { id: "S2", label: "Morning 2",   start: "10:00", end: "11:00" },
    { id: "S3", label: "Morning 3",   start: "11:00", end: "12:00" },
    { id: "S4", label: "Afternoon 1", start: "14:00", end: "15:00" },
    { id: "S5", label: "Afternoon 2", start: "15:00", end: "16:00" },
    { id: "S6", label: "Evening 1",   start: "17:00", end: "18:00" },
    { id: "S7", label: "Evening 2",   start: "18:00", end: "19:00" },
];

const DEPARTMENTS = [
    "All Departments",
    "Cardiology","Neurology","Orthopedic","Gynecology",
    "General Physician","Dental","ENT","Dermatology","Pediatrics","Oncology"
];

const getCurrentSlot = () => {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    return TIME_SLOTS.find(s => t >= s.start && t < s.end) || null;
};

export default function ReceptionPanel() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [currentSlot, setCurrentSlot] = useState(getCurrentSlot());

    const [selectedDept, setSelectedDept] = useState("All Departments");
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [doctors, setDoctors] = useState([]);
    const [queue, setQueue] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("all");

    // Live clock
    useEffect(() => {
        const t = setInterval(() => {
            setCurrentTime(new Date());
            setCurrentSlot(getCurrentSlot());
        }, 1000);
        return () => clearInterval(t);
    }, []);

    // Auth check
    useEffect(() => {
        const stored = localStorage.getItem("user");
        if (!stored) { navigate("/login"); return; }
        const u = JSON.parse(stored);
        if (u.role !== "reception") { navigate("/login"); return; }
        setUser(u);
        const hId = u.hospitalId?._id || u.hospitalId;
        if (hId) fetchHospitalDoctors(String(hId));
        else setLoading(false);
    }, []);

    // Auto-refresh queue every 8 seconds
    useEffect(() => {
        if (!selectedDoctor) return;
        fetchQueue(selectedDoctor._id);
        const interval = setInterval(() => fetchQueue(selectedDoctor._id), 8000);
        return () => clearInterval(interval);
    }, [selectedDoctor]);

    const authHeader = () => ({
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
    });

    const fetchHospitalDoctors = async (hId) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/doctors/hospital/${hId}`);
            setDoctors(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.log("Failed to fetch doctors:", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchQueue = async (doctorId) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/queue/smart/${doctorId}`, authHeader());
            setQueue(res.data || []);
        } catch (err) {
            console.log("Queue fetch error:", err);
        }
    };

    const handleCheckIn = async (queueId) => {
        setActionLoading(true);
        try {
            await axios.put(`http://localhost:5000/api/queue/arrive/${queueId}`, {}, authHeader());
            await fetchQueue(selectedDoctor._id);
        } catch (err) { console.log(err); }
        finally { setActionLoading(false); }
    };

    const handleCallNext = async () => {
        const next = queue.find(q => q.status === "waiting" && q.hasArrived);
        if (!next) return;
        setActionLoading(true);
        try {
            await axios.put(`http://localhost:5000/api/queue/status/${next._id}`, { status: "in-progress" }, authHeader());
            await fetchQueue(selectedDoctor._id);
        } catch (err) { console.log(err); }
        finally { setActionLoading(false); }
    };

    const handleDone = async (id) => {
        setActionLoading(true);
        try {
            await axios.put(`http://localhost:5000/api/queue/status/${id}`, { status: "done" }, authHeader());
            await fetchQueue(selectedDoctor._id);
        } catch (err) { console.log(err); }
        finally { setActionLoading(false); }
    };

    const handleNoShow = async (id) => {
        setActionLoading(true);
        try {
            await axios.put(`http://localhost:5000/api/queue/skip/${id}`, {}, authHeader());
            await fetchQueue(selectedDoctor._id);
        } catch (err) { console.log(err); }
        finally { setActionLoading(false); }
    };

    const fmt = (d) => d.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:true });
    const fmtDate = (d) => d.toLocaleDateString("en-IN", { weekday:"long", year:"numeric", month:"long", day:"numeric" });

    const filteredDoctors = (Array.isArray(doctors) ? doctors : []).filter(d =>
        selectedDept === "All Departments" || d.specialization === selectedDept
    );

    const searchedQueue = queue.filter(entry => {
        const name = entry.patient?.name?.toLowerCase() || "";
        const token = String(entry.tokenNumber);
        const q = searchQuery.toLowerCase();
        return name.includes(q) || token.includes(q);
    });

    const displayQueue =
        activeTab === "arrived"   ? searchedQueue.filter(q => q.hasArrived && q.status === "waiting")
        : activeTab === "scheduled" ? searchedQueue.filter(q => !q.hasArrived && q.status === "scheduled")
        : searchedQueue;

    const servingPatient  = queue.find(q => q.status === "in-progress");
    const arrivedCount    = queue.filter(q => q.hasArrived && q.status === "waiting").length;
    const scheduledCount  = queue.filter(q => !q.hasArrived && q.status === "scheduled").length;
    const nextPatient     = queue.find(q => q.status === "waiting" && q.hasArrived);

    if (loading) return (
        <div style={{ padding:"40px", textAlign:"center", color:"#6b7280", fontSize:"16px" }}>
            Loading hospital data...
        </div>
    );

    return (
        <div style={{ padding:"24px", maxWidth:"1500px" }}>
            <style>{`
                @keyframes fadeInUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
                ::-webkit-scrollbar{width:4px}
                ::-webkit-scrollbar-thumb{background:#e5e7eb;border-radius:4px}
            `}</style>

            <div style={{ marginBottom:"18px" }}>
                <h1 style={{ margin:"0 0 4px", fontSize:"26px", fontWeight:"800" }}>🏥 OPD Reception Panel</h1>
                <p style={{ margin:0, color:"#6b7280", fontSize:"14px" }}>
                    {user?.hospitalName} — Managing all OPD queues
                </p>
            </div>

            <div style={{
                backgroundColor:"white", borderRadius:"18px", padding:"14px 22px",
                marginBottom:"18px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)",
                display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"12px",
            }}>
                <div>
                    <p style={{ margin:0, fontSize:"11px", color:"#9ca3af" }}>{fmtDate(currentTime)}</p>
                    <p style={{ margin:0, fontSize:"24px", fontWeight:"800", fontFamily:"monospace", color:"#1a1a1a" }}>
                        🕐 {fmt(currentTime)}
                    </p>
                </div>
                <div style={{ textAlign:"right" }}>
                    <p style={{ margin:"0 0 4px", fontSize:"11px", color:"#9ca3af" }}>Active Slot</p>
                    {currentSlot ? (
                        <div style={{ backgroundColor:"#2d6a4f", color:"white", padding:"6px 16px", borderRadius:"20px", fontSize:"13px", fontWeight:"700" }}>
                            ⏰ {currentSlot.label} | {currentSlot.start}–{currentSlot.end}
                        </div>
                    ) : (
                        <div style={{ backgroundColor:"#f3f4f6", color:"#9ca3af", padding:"6px 16px", borderRadius:"20px", fontSize:"13px", fontWeight:"600" }}>
                            No Active Slot
                        </div>
                    )}
                </div>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"240px 260px 1fr", gap:"18px" }}>

                <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                    <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"18px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                        <h3 style={{ margin:"0 0 12px", fontSize:"13px", fontWeight:"800" }}>🏷️ Departments</h3>
                        <div style={{ display:"flex", flexDirection:"column", gap:"3px" }}>
                            {DEPARTMENTS.map(dept => (
                                <button key={dept}
                                    onClick={() => { setSelectedDept(dept); setSelectedDoctor(null); setQueue([]); }}
                                    style={{
                                        padding:"7px 10px", borderRadius:"9px", border:"none", cursor:"pointer",
                                        textAlign:"left", fontSize:"12px", fontWeight:"500",
                                        backgroundColor: selectedDept === dept ? "#2d6a4f" : "transparent",
                                        color: selectedDept === dept ? "white" : "#374151",
                                        transition:"all 0.15s ease",
                                    }}
                                >
                                    {dept === "All Departments" ? "🏥 " : "• "}{dept}
                                    {dept !== "All Departments" && (
                                        <span style={{ float:"right", fontSize:"10px", color: selectedDept === dept ? "rgba(255,255,255,0.7)" : "#9ca3af" }}>
                                            {doctors.filter(d => d.specialization === dept).length}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"14px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                        <h3 style={{ margin:"0 0 8px", fontSize:"11px", fontWeight:"700", color:"#374151" }}>📐 Priority Formula</h3>
                        <div style={{ fontSize:"10px", fontFamily:"monospace", display:"flex", flexDirection:"column", gap:"5px" }}>
                            <div style={{ padding:"5px 8px", backgroundColor:"#f0f7f4", borderRadius:"7px", color:"#2d6a4f", fontWeight:"700" }}>W_pre = (P1×P2×P4) / P3</div>
                            <div style={{ padding:"5px 8px", backgroundColor:"#f0f7f4", borderRadius:"7px", color:"#2d6a4f", fontWeight:"700" }}>W_post = A1 × A2</div>
                            <div style={{ padding:"5px 8px", backgroundColor:"#1a1a1a", borderRadius:"7px", color:"white", fontWeight:"700" }}>FINAL = (0.4×W_pre) + (0.6×W_post)</div>
                            <div style={{ fontSize:"9px", color:"#9ca3af", lineHeight:"1.6" }}>P1=Booking P2=Age P3=Dist↓ P4=Slot · A1=Wait A2=Order</div>
                        </div>
                    </div>
                </div>

                <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"18px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)", maxHeight:"800px", overflowY:"auto" }}>
                    <h3 style={{ margin:"0 0 12px", fontSize:"13px", fontWeight:"800" }}>
                        👨‍⚕️ Doctors
                        <span style={{ marginLeft:"8px", fontSize:"11px", fontWeight:"600", color:"#6b7280", backgroundColor:"#f3f4f6", padding:"2px 7px", borderRadius:"9px" }}>
                            {filteredDoctors.length}
                        </span>
                    </h3>
                    <div style={{ display:"flex", flexDirection:"column", gap:"7px" }}>
                        {filteredDoctors.length === 0 ? (
                            <p style={{ color:"#9ca3af", fontSize:"12px", textAlign:"center", padding:"20px 0" }}>No doctors</p>
                        ) : filteredDoctors.map(doc => (
                            <div key={doc._id}
                                onClick={() => { setSelectedDoctor(doc); setQueue([]); fetchQueue(doc._id); setSearchQuery(""); setActiveTab("all"); }}
                                style={{
                                    padding:"10px 12px", borderRadius:"12px", cursor:"pointer", transition:"all 0.15s ease",
                                    backgroundColor: selectedDoctor?._id === doc._id ? "#f0f7f4" : "#f9fafb",
                                    border: selectedDoctor?._id === doc._id ? "2px solid #2d6a4f" : "2px solid transparent",
                                }}
                            >
                                <div style={{ display:"flex", alignItems:"center", gap:"9px" }}>
                                    <div style={{
                                        width:"34px", height:"34px", borderRadius:"50%", flexShrink:0,
                                        backgroundColor: selectedDoctor?._id === doc._id ? "#2d6a4f" : "#e5e7eb",
                                        color: selectedDoctor?._id === doc._id ? "white" : "#6b7280",
                                        display:"flex", alignItems:"center", justifyContent:"center",
                                        fontWeight:"700", fontSize:"13px",
                                    }}>
                                        {doc.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <div style={{ flex:1, minWidth:0 }}>
                                        <p style={{ margin:0, fontWeight:"700", fontSize:"12px", color:"#1a1a1a", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                                            {doc.name}
                                        </p>
                                        <p style={{ margin:0, fontSize:"10px", color:"#6b7280" }}>{doc.specialization}</p>
                                    </div>
                                    {selectedDoctor?._id === doc._id && (
                                        <span style={{ backgroundColor:"#2d6a4f", color:"white", padding:"2px 7px", borderRadius:"9px", fontSize:"10px", fontWeight:"700" }}>
                                            {queue.length}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                    {!selectedDoctor ? (
                        <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"60px 40px", textAlign:"center", boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                            <div style={{ fontSize:"52px", marginBottom:"14px" }}>👈</div>
                            <h3 style={{ margin:"0 0 8px", color:"#374151" }}>Select a Doctor</h3>
                            <p style={{ margin:0, color:"#9ca3af", fontSize:"13px" }}>Choose a department and doctor to view and manage their OPD queue.</p>
                        </div>
                    ) : (
                        <>
                            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"10px" }}>
                                {[
                                    { label:"Total",      value:queue.length,       color:"#2d6a4f", bg:"#f0f7f4" },
                                    { label:"Checked In", value:arrivedCount,       color:"#065f46", bg:"#d1fae5" },
                                    { label:"Scheduled",  value:scheduledCount,     color:"#92400e", bg:"#fef3c7" },
                                    { label:"Serving",    value:servingPatient?1:0, color:"#1e40af", bg:"#dbeafe" },
                                ].map((s,i) => (
                                    <div key={i} style={{ backgroundColor:s.bg, borderRadius:"12px", padding:"12px", textAlign:"center" }}>
                                        <h2 style={{ margin:"0 0 2px", fontSize:"26px", color:s.color, fontWeight:"800" }}>{s.value}</h2>
                                        <p style={{ margin:0, color:"#6b7280", fontSize:"11px", fontWeight:"600" }}>{s.label}</p>
                                    </div>
                                ))}
                            </div>

                            <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"18px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                                <h3 style={{ margin:"0 0 12px", fontSize:"14px", fontWeight:"800" }}>🟢 Currently Serving — {selectedDoctor.name}</h3>
                                {servingPatient ? (
                                    <div style={{ display:"flex", gap:"14px", alignItems:"center" }}>
                                        <div style={{ backgroundColor:"#f0f7f4", borderRadius:"12px", padding:"12px 18px", flex:1, display:"flex", alignItems:"center", gap:"12px" }}>
                                            <div style={{ width:"44px", height:"44px", borderRadius:"50%", backgroundColor:"#2d6a4f", color:"white", fontSize:"16px", fontWeight:"800", display:"flex", alignItems:"center", justifyContent:"center" }}>
                                                #{servingPatient.tokenNumber}
                                            </div>
                                            <div>
                                                <p style={{ margin:"0 0 2px", fontWeight:"700", fontSize:"14px" }}>
                                                    {servingPatient.patient?.name}
                                                    {servingPatient.isElderly && " 👴"}
                                                    {servingPatient.isChild && " 👶"}
                                                </p>
                                                <p style={{ margin:0, fontSize:"11px", color:"#6b7280" }}>
                                                    Age: {servingPatient.patientAge||"N/A"} · Score: <strong>{servingPatient.finalScore}</strong>
                                                </p>
                                            </div>
                                        </div>
                                        <button onClick={() => handleDone(servingPatient._id)} disabled={actionLoading}
                                            style={{ padding:"11px 18px", backgroundColor:"#2d6a4f", color:"white", border:"none", borderRadius:"11px", cursor:"pointer", fontWeight:"700", fontSize:"13px" }}>
                                            ✅ Done
                                        </button>
                                    </div>
                                ) : (
                                    <button onClick={handleCallNext} disabled={actionLoading || !nextPatient}
                                        style={{ width:"100%", padding:"13px", backgroundColor: nextPatient?"#2d6a4f":"#e5e7eb", color: nextPatient?"white":"#9ca3af", border:"none", borderRadius:"11px", fontSize:"13px", fontWeight:"700", cursor: nextPatient?"pointer":"not-allowed" }}>
                                        {nextPatient ? `➡️ Call Next — #${nextPatient.tokenNumber} ${nextPatient.patient?.name}` : "No checked-in patients waiting"}
                                    </button>
                                )}
                            </div>

                            <div style={{ backgroundColor:"white", borderRadius:"18px", padding:"18px", boxShadow:"0 4px 20px rgba(0,0,0,0.05)" }}>
                                <div style={{ display:"flex", gap:"10px", marginBottom:"14px", flexWrap:"wrap", alignItems:"center" }}>
                                    <input placeholder="🔍 Search by name or token..." value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        style={{ flex:1, minWidth:"160px", padding:"7px 12px", borderRadius:"9px", border:"1.5px solid #e5e7eb", fontSize:"12px", outline:"none", fontFamily:"inherit" }} />
                                    {[
                                        { key:"all",       label:`All (${queue.length})` },
                                        { key:"arrived",   label:`In (${arrivedCount})` },
                                        { key:"scheduled", label:`Sched. (${scheduledCount})` },
                                    ].map(tab => (
                                        <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                                            style={{ padding:"6px 12px", borderRadius:"18px", fontSize:"11px", fontWeight:"600", border:"none", cursor:"pointer", backgroundColor: activeTab===tab.key?"#2d6a4f":"#f3f4f6", color: activeTab===tab.key?"white":"#6b7280" }}>
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                <div style={{ display:"grid", gridTemplateColumns:"44px 1fr 72px 110px 64px 84px 120px", padding:"5px 8px", marginBottom:"5px", fontSize:"9px", fontWeight:"700", color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.5px" }}>
                                    <span>#</span><span>Patient</span><span>Slot</span><span>Scores</span><span>Final</span><span>Status</span><span>Action</span>
                                </div>

                                <div style={{ display:"flex", flexDirection:"column", gap:"5px", maxHeight:"420px", overflowY:"auto" }}>
                                    {displayQueue.length === 0 ? (
                                        <div style={{ textAlign:"center", padding:"28px", color:"#9ca3af" }}>
                                            <div style={{ fontSize:"28px", marginBottom:"6px" }}>🎉</div>
                                            <p style={{ margin:0, fontSize:"12px" }}>No patients found</p>
                                        </div>
                                    ) : displayQueue.map(entry => (
                                        <div key={entry._id} style={{
                                            display:"grid", gridTemplateColumns:"44px 1fr 72px 110px 64px 84px 120px",
                                            alignItems:"center", padding:"9px 8px", borderRadius:"10px",
                                            backgroundColor: entry.status==="in-progress"?"#f0f7f4":entry.hasArrived?"#fafffe":"white",
                                            border: entry.status==="in-progress"?"2px solid #2d6a4f":"1.5px solid #f3f4f6",
                                        }}>
                                            <span style={{ fontWeight:"800", fontSize:"13px", color:"#2d6a4f" }}>#{entry.tokenNumber}</span>
                                            <div>
                                                <p style={{ margin:0, fontWeight:"600", fontSize:"12px" }}>
                                                    {entry.patient?.name||"—"}{entry.isElderly&&" 👴"}{entry.isChild&&" 👶"}
                                                </p>
                                                <p style={{ margin:0, fontSize:"9px", color:"#9ca3af" }}>Age:{entry.patientAge||"?"} · {entry.distanceKm||0}km</p>
                                            </div>
                                            <span style={{ fontSize:"10px", color:"#374151" }}>{entry.appointmentSlot||"—"}</span>
                                            <div style={{ fontSize:"8px", color:"#9ca3af", lineHeight:"1.7", fontFamily:"monospace" }}>
                                                <div>P1:{entry.P1_bookingScore} P2:{entry.P2_ageScore}</div>
                                                <div>P3:{entry.P3_distanceScore} P4:{entry.P4_slotUrgency}</div>
                                                {entry.hasArrived && <div style={{ color:"#2d6a4f" }}>A1:{entry.A1_waitScore} A2:{entry.A2_arrivalScore}</div>}
                                            </div>
                                            <div style={{
                                                backgroundColor: entry.finalScore>0.3?"#d1fae5":entry.finalScore>0.1?"#fef3c7":"#fee2e2",
                                                color: entry.finalScore>0.3?"#065f46":entry.finalScore>0.1?"#92400e":"#dc2626",
                                                padding:"2px 5px", borderRadius:"5px", fontSize:"10px", fontWeight:"700", textAlign:"center"
                                            }}>
                                                {entry.finalScore}
                                            </div>
                                            <span style={{
                                                padding:"2px 7px", borderRadius:"18px", fontSize:"9px", fontWeight:"600",
                                                backgroundColor: entry.status==="in-progress"?"#d1fae5":entry.status==="waiting"?"#dbeafe":entry.status==="scheduled"?"#fef3c7":"#f3f4f6",
                                                color: entry.status==="in-progress"?"#065f46":entry.status==="waiting"?"#1e40af":entry.status==="scheduled"?"#92400e":"#6b7280",
                                            }}>
                                                {entry.status==="in-progress"?"🟢 Serving":entry.status==="waiting"?"✅ In":entry.status==="scheduled"?"📅 Sched.":entry.status}
                                            </span>
                                            <div style={{ display:"flex", gap:"3px" }}>
                                                {!entry.hasArrived && entry.status==="scheduled" && (
                                                    <button onClick={() => handleCheckIn(entry._id)} disabled={actionLoading}
                                                        style={{ padding:"4px 7px", fontSize:"10px", backgroundColor:"#2d6a4f", color:"white", border:"none", borderRadius:"6px", cursor:"pointer", fontWeight:"600" }}>
                                                        ✅ Check In
                                                    </button>
                                                )}
                                                {entry.status!=="in-progress" && entry.status!=="done" && (
                                                    <button onClick={() => handleNoShow(entry._id)} disabled={actionLoading}
                                                        style={{ padding:"4px 7px", fontSize:"10px", backgroundColor:"#fee2e2", color:"#dc2626", border:"none", borderRadius:"6px", cursor:"pointer", fontWeight:"600" }}>
                                                        No Show
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
