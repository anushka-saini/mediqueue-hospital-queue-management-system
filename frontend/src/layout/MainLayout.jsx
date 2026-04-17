import Sidebar from "../components/Sidebar";
import { Outlet } from "react-router-dom";
import "../styles/layout.css";

function MainLayout() {
    return (
        <div className="layout">
            <Sidebar />
            <div className="main-content">
                <Outlet />
            </div>
        </div>
    );
}

export default MainLayout;