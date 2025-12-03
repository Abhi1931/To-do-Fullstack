// Sidebar.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Offcanvas, Button, Nav } from "react-bootstrap";
import { useAuth } from "../../context/AuthContext";
import { FaBars, FaTachometerAlt, FaUsers, FaTasks, FaUserCog, FaHome, FaTimes } from "react-icons/fa";

const Sidebar = () => {
    const { user } = useAuth();
    const [show, setShow] = useState(false);

    const toggleSidebar = () => setShow(prev => !prev);

    return (
        <>
            {/* Sidebar Toggle Button */}
            <Button
                variant="primary"
                className="sidebar-toggle-btn"
                onClick={toggleSidebar}
                aria-label="Open navigation"
            >
                <FaBars />
            </Button>

            {/* Sidebar Offcanvas */}
            <Offcanvas
                show={show}
                onHide={toggleSidebar}
                backdrop={true}
                placement="start"
                className="custom-sidebar"
            >
                <Offcanvas.Header className="sidebar-header">
                    <Offcanvas.Title className="sidebar-title">📌 Navigation</Offcanvas.Title>
                    <button
                        type="button"
                        className="close-btn"
                        onClick={toggleSidebar}
                        aria-label="Close navigation"
                    >
                        <FaTimes />
                    </button>
                </Offcanvas.Header>
                <Offcanvas.Body>
                    <Nav className="flex-column">
                        {user?.role === "ADMIN" ? (
                            <>
                                <Nav.Link as={Link} to="/admin/dashboard" onClick={toggleSidebar} className="sidebar-item">
                                    <FaTachometerAlt className="me-2" /> Admin Dashboard
                                </Nav.Link>
                                <Nav.Link as={Link} to="/admin/users" onClick={toggleSidebar} className="sidebar-item">
                                    <FaUsers className="me-2" /> Manage Users
                                </Nav.Link>
                                <Nav.Link as={Link} to="/admin/tasks" onClick={toggleSidebar} className="sidebar-item">
                                    <FaTasks className="me-2" /> Manage Tasks
                                </Nav.Link>
                            </>
                        ) : (
                            <>
                                <Nav.Link as={Link} to="/user/dashboard" onClick={toggleSidebar} className="sidebar-item">
                                    <FaHome className="me-2" /> My Tasks
                                </Nav.Link>
                                <Nav.Link as={Link} to="/user/profile" onClick={toggleSidebar} className="sidebar-item">
                                    <FaUserCog className="me-2" /> Profile Settings
                                </Nav.Link>
                            </>
                        )}
                    </Nav>
                </Offcanvas.Body>
            </Offcanvas>

            {/* Inline styles (no `jsx` attribute). Recommended: move to Sidebar.css and import it instead */}
            <style>{`
        .sidebar-toggle-btn {
          position: fixed;
          top: 15px;
          left: 15px;
          width: 50px;
          height: 50px;
          border-radius: 50%;
          font-size: 22px;
          padding: 0;
          background: linear-gradient(45deg, #007bff, #6610f2);
          border: none;
          color: white;
          transition: 0.3s ease-in-out;
          box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.2);
          z-index: 1100; /* keep above content */
        }

        .sidebar-toggle-btn:hover {
          background: linear-gradient(45deg, #6610f2, #007bff);
          transform: scale(1.05);
        }

        .custom-sidebar .offcanvas-body {
          background: #222;
          color: #ddd;
          padding-right: 15px;
          height: 100%;
        }

        .custom-sidebar .offcanvas-header {
          background: #1b1b1b;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }

        .sidebar-title {
          font-weight: bold;
          font-size: 20px;
          color: #fff;
        }

        .close-btn {
          font-size: 18px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: #dc3545;
          color: white;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .close-btn:hover {
          background: #ff4c5b;
          transform: scale(1.05);
        }

        .sidebar-item {
          font-size: 18px;
          padding: 12px 15px;
          font-weight: 500;
          color: #ddd !important;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
        }

        .sidebar-item:hover {
          background: #007bff;
          color: #fff !important;
          border-radius: 6px;
        }

        @media (max-width: 992px) {
          .sidebar-toggle-btn {
            top: 10px;
            left: 10px;
            width: 44px;
            height: 44px;
            font-size: 20px;
          }
        }
      `}</style>
        </>
    );
};

export default Sidebar;