import { useState } from "react";
import { Outlet, useNavigate, NavLink } from "react-router-dom";
import {
    Menu,
    LayoutDashboard,
    UserRound,
    ClipboardList,
    Bell,
    Settings,
    LogOut,
} from "lucide-react";

import { logout } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../hooks/useNotifications";
import logo from "../assets/lcc-logo.jpg";
import "../styles/StudentLayout.css";

function StudentLayout() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { notifications } = useNotifications(user?.uid);
    const unread = notifications.filter((item) => !item.isRead).length;
    const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 700);

    const studentName =
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
        user?.name ||
        user?.displayName ||
        "Student";

    const toggleSidebar = () => setSidebarOpen((previous) => !previous);
    const closeSidebarOnMobile = () => {
        if (window.innerWidth <= 700) setSidebarOpen(false);
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate("/");
        } catch (error) {
            alert(error.message);
        }
    };

    const navClass = ({ isActive }) => isActive ? "nav-link active" : "nav-link";

    return (
        <div className={`student-layout ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
            <header className="student-header">
                <div className="student-header-left">
                    <button
                        type="button"
                        className="sidebar-toggle"
                        onClick={toggleSidebar}
                        aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
                        title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
                    >
                        <Menu size={22} />
                    </button>

                    <div className="student-title">
                        <img src={logo} alt="Clinic Management System" className="student-logo" />
                        <div>
                            <h2>Clinic Management System</h2>
                            <span>Student Portal</span>
                        </div>
                    </div>
                </div>

                <div className="student-user">
                    <NavLink
                        to="/student/notifications"
                        className="student-bell"
                        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                        title={unread > 0 ? `${unread} unread notifications` : "Notifications"}
                    >
                        <Bell size={19} />
                        {unread > 0 && <span className="student-bell-count">{unread > 9 ? "9+" : unread}</span>}
                    </NavLink>

                    <div className="student-user-info">
                        <span>{studentName}</span>
                        <small>Student</small>
                    </div>

                    <div className="student-avatar" aria-label={`${studentName} avatar`}>
                        {studentName.charAt(0).toUpperCase()}
                    </div>

                    <button type="button" className="logout-btn" onClick={handleLogout} title="Logout">
                        <LogOut size={17} />
                        <span>Logout</span>
                    </button>
                </div>
            </header>

            <div className="student-body">
                <aside className="sidebar" aria-label="Student navigation">
                    <div className="sidebar-section">
                        <div className="sidebar-section-title">MAIN</div>
                        <NavLink to="/student/dashboard" end onClick={closeSidebarOnMobile} className={navClass} title="Student Dashboard">
                            <span className="nav-icon"><LayoutDashboard size={18} /></span>
                            <span className="nav-text">Student Dashboard</span>
                        </NavLink>
                    </div>

                    <div className="sidebar-section">
                        <div className="sidebar-section-title">HEALTH SERVICES</div>
                        <NavLink to="/student/medical-profile" onClick={closeSidebarOnMobile} className={navClass} title="My Medical Profile">
                            <span className="nav-icon"><UserRound size={18} /></span>
                            <span className="nav-text">My Medical Profile</span>
                        </NavLink>
                        <NavLink to="/student/history" onClick={closeSidebarOnMobile} className={navClass} title="Visit History">
                            <span className="nav-icon"><ClipboardList size={18} /></span>
                            <span className="nav-text">Visit History</span>
                        </NavLink>
                    </div>

                    <div className="sidebar-section">
                        <div className="sidebar-section-title">ACCOUNT</div>
                        <NavLink to="/student/notifications" onClick={closeSidebarOnMobile} className={navClass} title="Notifications">
                            <span className="nav-icon"><Bell size={18} /></span>
                            <span className="nav-text">Notifications</span>
                        </NavLink>
                        <NavLink to="/student/studentprofile" onClick={closeSidebarOnMobile} className={navClass} title="My Profile">
                            <span className="nav-icon"><Settings size={18} /></span>
                            <span className="nav-text">My Profile</span>
                        </NavLink>
                    </div>

                </aside>

                {sidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar} />}

                <main className="content">
                    <Outlet key={user?.uid} />
                </main>
            </div>
        </div>
    );
}

export default StudentLayout;
