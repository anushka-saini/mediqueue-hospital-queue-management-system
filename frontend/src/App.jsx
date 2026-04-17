import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Queue from "./pages/Queue";
import Triage from "./pages/Triage";
import Hospitals from "./pages/Hospitals";
import DoctorPanel from "./pages/DoctorPanel";
import ReceptionPanel from "./pages/ReceptionPanel";
import Profile from "./pages/Profile";
import Login from "./pages/login";
import Admin from "./pages/Admin";
import Departments from "./pages/Departments";
import Doctors from "./pages/Doctors";
import Booking from "./pages/Booking";

import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";

function AdminRoute() {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    if (!u) return <Navigate to="/login" />;
    if (u.role !== "admin") return <Navigate to="/" />;
    return <Admin />;
}

function ReceptionRoute() {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    if (!u) return <Navigate to="/login" />;
    if (u.role !== "reception") return <Navigate to="/" />;
    return <ReceptionPanel />;
}

function Layout() {
    const location = useLocation();
    const hideSidebar = location.pathname === "/login";

    return (
        <div style={{ display: "flex" }}>
            {!hideSidebar && <Sidebar />}
            <div style={{ flex: 1 }}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/queue" element={<Queue />} />
                    <Route path="/triage" element={<Triage />} />
                    <Route path="/hospitals" element={<Hospitals />} />
                    <Route path="/hospital/:id/departments" element={<Departments />} />
                    <Route path="/hospital/:id/doctors/:dept" element={<Doctors />} />
                    <Route path="/book/:doctorId" element={<Booking />} />
                    <Route path="/doctor" element={<DoctorPanel />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/admin" element={<AdminRoute />} />
                    <Route path="/reception" element={<ReceptionRoute />} />
                </Routes>
            </div>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Layout />
        </BrowserRouter>
    );
}

export default App;
