// /src/pages/Auth/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { Container, Form, Button, Alert, Card, Row, Col } from "react-bootstrap";
import { FaUser, FaLock } from "react-icons/fa";

const Login = () => {
    const navigate = useNavigate();
    const { login: contextLogin } = useAuth();

    const [formData, setFormData] = useState({ username: "", password: "" });
    const [errors, setErrors] = useState({});
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const validateAll = (data) => {
        const e = {};
        if (!data.username || data.username.length < 4) e.username = "Username must be at least 4 characters";
        if (!data.password || data.password.length < 6) e.password = "Password must be at least 6 characters";
        return e;
    };

    const handleChange = (ev) => {
        const { name, value } = ev.target;
        setFormData((p) => ({ ...p, [name]: value }));
        // clear single-field error for immediate UX
        setErrors((prev) => ({ ...prev, [name]: "" }));
        setError(null);
    };

    const handleSubmit = async (ev) => {
        ev.preventDefault();
        setError(null);

        const validation = validateAll(formData);
        setErrors(validation);
        if (Object.keys(validation).length) {
            setError("Please fix the errors before submitting.");
            return;
        }

        setLoading(true);
        try {

            const returnedUser = await authService.login(formData.username, formData.password);

            contextLogin(returnedUser);

            // navigate by role (works for string or array)
            const role = returnedUser?.role;
            const roleStr = Array.isArray(role) ? role.join(",") : (role ?? "");
            if (roleStr.toUpperCase().includes("ADMIN")) {
                navigate("/admin/dashboard");
            } else {
                navigate("/user/dashboard");
            }
            setErrors({});
            setError(null);
        } catch (err) {
            console.error("Login error:", err);

            const serverMsg =
                err?.message ||
                err?.response?.data?.message ||
                (typeof err === "string" ? err : null) ||
                "Invalid credentials. Please try again.";
            setError(serverMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ height: "100vh", display: "flex", justifyContent: "center", alignItems: "center" }}>
            <Container>
                <Row className="w-100">
                    <Col xs={12} md={6} lg={4} className="mx-auto">
                        <Card className="shadow-lg rounded-3 border-0">
                            <Card.Header className="text-center bg-primary text-white fw-bold" style={{ fontSize: "1.4rem" }}>
                                Welcome Back!
                            </Card.Header>
                            <Card.Body className="p-4">
                                <p className="text-center text-muted fw-bold" style={{ fontSize: "1.1rem", fontStyle: "italic" }}>
                                    "Stay organized, stay productive!" ✨
                                </p>

                                {error && <Alert variant="danger" className="text-center">{error}</Alert>}

                                <Form onSubmit={handleSubmit} noValidate>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Username</Form.Label>
                                        <div className="input-group has-validation">
                                            <span className="input-group-text"><FaUser /></span>
                                            <Form.Control
                                                autoFocus
                                                type="text"
                                                name="username"
                                                value={formData.username}
                                                onChange={handleChange}
                                                placeholder="Enter your username"
                                                required
                                                isInvalid={!!errors.username}
                                                aria-label="username"
                                            />
                                        </div>
                                        <Form.Control.Feedback type="invalid" className="d-block">{errors.username}</Form.Control.Feedback>
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Password</Form.Label>
                                        <div className="input-group has-validation">
                                            <span className="input-group-text"><FaLock /></span>
                                            <Form.Control
                                                type="password"
                                                name="password"
                                                value={formData.password}
                                                onChange={handleChange}
                                                placeholder="Enter your password"
                                                required
                                                isInvalid={!!errors.password}
                                                aria-label="password"
                                            />
                                        </div>
                                        <Form.Control.Feedback type="invalid" className="d-block">{errors.password}</Form.Control.Feedback>
                                    </Form.Group>

                                    <Button variant="primary" type="submit" className="w-100 rounded-2 fw-bold" style={{ fontSize: "1.1rem" }} disabled={loading}>
                                        {loading ? "Signing in..." : "Login"}
                                    </Button>
                                </Form>

                                <div className="mt-3 text-center">
                                    <p className="mb-1 text-muted">Don't have an account?</p>
                                    <Button variant="link" onClick={() => navigate("/register")} className="fw-bold">
                                        Register Here
                                    </Button>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default Login;