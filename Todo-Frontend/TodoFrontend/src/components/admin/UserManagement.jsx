// /src/pages/Admin/UserManagement.jsx
import React, { useEffect, useState } from "react";
import { Container, Table, Button, Modal, Form, Card, Alert, Spinner } from "react-bootstrap";
import { FaUserPlus, FaTrash, FaUsers } from "react-icons/fa";
import { userService } from "../../services/userService";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

const UserManagement = () => {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [creating, setCreating] = useState(false);
    const [newAdmin, setNewAdmin] = useState({ username: "", email: "", fullname: "", password: "" });
    const [deletedUsers, setDeletedUsers] = useState(new Set());
    const [adminErrors, setAdminErrors] = useState({});
    const [adminSuccess, setAdminSuccess] = useState("");
    const [adminErrorMsg, setAdminErrorMsg] = useState("");
    const [loadingUsers, setLoadingUsers] = useState(false);

    // cascade delete confirmation modal
    const [showCascadeModal, setShowCascadeModal] = useState(false);
    const [cascadeTarget, setCascadeTarget] = useState({ userId: null, taskCount: 0 });

    useEffect(() => {
        const controller = new AbortController();
        fetchUsers(controller.signal);
        return () => controller.abort();
    }, []);

    const fetchUsers = async (signal) => {
        setLoadingUsers(true);
        try {
            const list = await userService.getAllUsers();
            // ensure it's an array
            setUsers(Array.isArray(list) ? list : (list?.data ?? []));
        } catch (err) {
            console.error("❌ Failed to fetch users:", err);
            setUsers([]);
        } finally {
            if (!signal || !signal.aborted) setLoadingUsers(false);
        }
    };

    // helper: immutable add to Set
    const markDeleted = (id) => {
        setDeletedUsers((prev) => {
            const copy = new Set(prev);
            copy.add(id);
            return copy;
        });
    };

    // helper: immutable remove from array
    const removeUserFromState = (id) => {
        setUsers((prev) => prev.filter((u) => u?.id !== id));
        markDeleted(id);
    };

    // delete with cascade support
    const handleDeleteUser = async (userId) => {
        // first confirm
        const ok = window.confirm("⚠️ Are you sure you want to delete this user?");
        if (!ok) return;

        try {
            await userService.deleteUser(userId, false); // try without cascade first
            // success
            removeUserFromState(userId);
            alert("✅ User deleted successfully!");
        } catch (err) {
            console.error("❌ Failed to delete user:", err);
            // our userService throws server object for 409 (as implemented): { message, taskCount }
            if (err && err.taskCount) {
                // show confirm modal that asks to cascade-delete
                setCascadeTarget({ userId, taskCount: err.taskCount });
                setShowCascadeModal(true);
            } else {
                // fallback messages
                const msg = err?.message || (typeof err === "string" ? err : "Unable to delete user. Please try again.");
                alert(msg);
            }
        }
    };

    const handleCascadeDeleteConfirm = async () => {
        const { userId } = cascadeTarget;
        setShowCascadeModal(false);
        try {
            await userService.deleteUser(userId, true); // cascade=true
            removeUserFromState(userId);
            alert("✅ User and their tasks deleted successfully!");
        } catch (err) {
            console.error("❌ Cascade delete failed:", err);
            const msg = err?.message || "Cascade delete failed. Please try again.";
            alert(msg);
        } finally {
            setCascadeTarget({ userId: null, taskCount: 0 });
        }
    };

    // Validation (synchronous) — returns an errors object
    const computeAdminErrors = (values) => {
        const errs = {};
        const fullname = (values.fullname || "").trim();
        const username = (values.username || "").trim();
        const email = (values.email || "").trim();
        const password = values.password || "";

        if (fullname.length < 3) errs.fullname = "Full name must be at least 3 characters.";
        else if (/^[^a-zA-Z]/.test(fullname)) errs.fullname = "Full name should not start with a number or special character.";

        if (username.length < 4 || !/^[a-zA-Z0-9]+$/.test(username)) errs.username = "Username must be at least 4 alphanumeric characters.";
        else if (/^[^a-zA-Z]/.test(username)) errs.username = "Username should not start with a number or special character.";

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email.";

        if (password.length < 6) errs.password = "Password must be at least 6 characters.";
        else if (!/\d/.test(password)) errs.password = "Password must include at least one number.";
        else if (!/[!@#$%^&*]/.test(password)) errs.password = "Password must include a special character.";

        return errs;
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        setAdminErrorMsg("");
        setAdminSuccess("");

        // compute errors synchronously
        const errs = computeAdminErrors(newAdmin);
        setAdminErrors(errs);

        if (Object.keys(errs).length > 0) {
            setAdminErrorMsg("⚠️ Please correct the errors before submitting.");
            return;
        }

        // need current admin id to call registerAdmin
        const loggedInUserId = currentUser?.userId ?? currentUser?.id ?? null;
        if (!loggedInUserId) {
            setAdminErrorMsg("❌ Unable to determine current admin ID.");
            return;
        }

        setCreating(true);
        try {
            await authService.registerAdmin(newAdmin, loggedInUserId);
            setAdminSuccess("✅ Admin registered successfully!");
            setShowModal(false);
            setNewAdmin({ username: "", email: "", fullname: "", password: "" });
            setAdminErrors({});
            // refresh users list
            await fetchUsers();
        } catch (err) {
            console.error("❌ Failed to create admin:", err);
            const msg = err?.message || err?.response?.data?.message || "Registration failed. Please try again.";
            setAdminErrorMsg(msg);
        } finally {
            setCreating(false);
        }
    };

    const handleAdminInputChange = (e) => {
        const { name, value } = e.target;
        setNewAdmin((prev) => ({ ...prev, [name]: value }));
        // validate this field immediately for UX
        setAdminErrors((prev) => ({ ...prev, [name]: computeAdminErrors({ ...newAdmin, [name]: value })[name] || "" }));
    };

    return (
        <Container className="mt-5">
            <h2 className="mb-4 text-center text-primary fw-bold d-flex align-items-center justify-content-center">
                <FaUsers className="me-2 text-danger" size={35} /> User Management
            </h2>

            <Button variant="primary" className="mb-3 rounded-pill px-4 py-2 d-flex align-items-center" onClick={() => setShowModal(true)}>
                <FaUserPlus className="me-2" /> Create Admin
            </Button>

            <Card className="shadow-lg border-0">
                <Card.Body>
                    {loadingUsers ? (
                        <div className="text-center py-4"><Spinner animation="border" /></div>
                    ) : (
                        <Table responsive striped bordered hover className="mb-0 text-center">
                            <thead className="bg-dark text-white">
                            <tr>
                                <th>ID</th>
                                <th>Username</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                            </thead>
                            <tbody>
                            {users.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="text-center text-muted">No users found</td>
                                </tr>
                            )}
                            {users
                                .filter((u) => !deletedUsers.has(u.id))
                                .map((u) => {
                                    const roleLabel = (u?.roles?.[0]?.rolename) || u?.role || "USER";
                                    const isAdmin = roleLabel?.toString().toUpperCase().includes("ADMIN");
                                    return (
                                        <tr key={u.id}>
                                            <td>{u.id}</td>
                                            <td>{u.username}</td>
                                            <td>{u.email}</td>
                                            <td>
                          <span className={`badge ${isAdmin ? "bg-primary" : "bg-success"}`}>
                            {roleLabel}
                          </span>
                                            </td>
                                            <td>
                                                <Button variant="danger" size="sm" onClick={() => handleDeleteUser(u.id)}>
                                                    <FaTrash className="me-1" /> Delete
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* Create Admin Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton className="text-white" style={{ background: "linear-gradient(45deg, #007bff, #6610f2)" }}>
                    <Modal.Title>Create Admin</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {adminErrorMsg && <Alert variant="danger">{adminErrorMsg}</Alert>}
                    {adminSuccess && <Alert variant="success">{adminSuccess}</Alert>}
                    <Form onSubmit={handleCreateAdmin}>
                        <Form.Group className="mb-3">
                            <Form.Label>Full Name</Form.Label>
                            <Form.Control
                                type="text"
                                name="fullname"
                                required
                                value={newAdmin.fullname}
                                onChange={handleAdminInputChange}
                                isInvalid={!!adminErrors.fullname}
                            />
                            <Form.Control.Feedback type="invalid">{adminErrors.fullname}</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Username</Form.Label>
                            <Form.Control
                                type="text"
                                name="username"
                                required
                                value={newAdmin.username}
                                onChange={handleAdminInputChange}
                                isInvalid={!!adminErrors.username}
                            />
                            <Form.Control.Feedback type="invalid">{adminErrors.username}</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                name="email"
                                required
                                value={newAdmin.email}
                                onChange={handleAdminInputChange}
                                isInvalid={!!adminErrors.email}
                            />
                            <Form.Control.Feedback type="invalid">{adminErrors.email}</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Password</Form.Label>
                            <Form.Control
                                type="password"
                                name="password"
                                required
                                value={newAdmin.password}
                                onChange={handleAdminInputChange}
                                isInvalid={!!adminErrors.password}
                            />
                            <Form.Control.Feedback type="invalid">{adminErrors.password}</Form.Control.Feedback>
                        </Form.Group>

                        <Button variant="primary" type="submit" className="w-100 fw-bold" disabled={creating}>
                            {creating ? "Creating..." : "Create Admin"}
                        </Button>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Cascade Confirm Modal */}
            <Modal show={showCascadeModal} onHide={() => setShowCascadeModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Delete User With Tasks</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>
                        This user has <strong>{cascadeTarget.taskCount}</strong> tasks assigned.
                        Deleting them will also remove all their tasks. Do you want to continue?
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCascadeModal(false)}>Cancel</Button>
                    <Button variant="danger" onClick={handleCascadeDeleteConfirm}>Delete Anyway</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default UserManagement;