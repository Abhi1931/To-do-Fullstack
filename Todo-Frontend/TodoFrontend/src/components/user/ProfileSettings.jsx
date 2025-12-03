import React, { useState, useEffect } from "react";
import { Container, Form, Button, Card, Alert, InputGroup } from "react-bootstrap";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { FaUser, FaUserTag, FaEnvelope, FaSave } from "react-icons/fa";

const ProfileSettings = () => {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    fullname: "",
    username: "",
    email: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (user && user.userId) {
      const fetchProfile = async () => {
        try {
          const userData = await userService.getUserProfile(user.userId);
          setProfile({
            fullname: userData.fullname || "",
            username: userData.username || "",
            email: userData.email || "",
          });
        } catch (error) {
          setError("Could not fetch profile data. Please try again later.");
        }
      };
      fetchProfile();
    }
  }, [user]);

  const validateForm = () => {
    const errors = {};
    if (!profile.fullname.trim()) errors.fullname = "Full name is required";
    if (!profile.username.trim()) errors.username = "Username is required";
    if (!profile.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(profile.email)) {
      errors.email = "Enter a valid email";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!validateForm()) return;

    try {
      const updatedProfile = await userService.updateUserProfile(user.userId, profile);
      setUser((prevUser) => ({
        ...prevUser,
        fullname: updatedProfile.fullname,
        username: updatedProfile.username,
        email: updatedProfile.email,
      }));
      setMessage("Profile updated successfully!");
    } catch (error) {
      setError("Failed to update profile. Please try again.");
    }
  };

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
    setValidationErrors({ ...validationErrors, [e.target.name]: "" });
  };

  return (
    <Container className="mt-5 d-flex justify-content-center">
      <Card className="shadow-lg profile-card">
        <Card.Header className="text-center profile-header">⚙ Profile Settings ({user.role})</Card.Header>
        <Card.Body>
          {message && <Alert variant="success">{message}</Alert>}
          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Full Name</Form.Label>
              <InputGroup>
                <InputGroup.Text><FaUser /></InputGroup.Text>
                <Form.Control
                  type="text"
                  name="fullname"
                  value={profile.fullname}
                  onChange={handleChange}
                  className={`profile-input ${validationErrors.fullname ? 'is-invalid' : ''}`}
                />
              </InputGroup>
              {validationErrors.fullname && <div className="text-danger">{validationErrors.fullname}</div>}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <InputGroup>
                <InputGroup.Text><FaUserTag /></InputGroup.Text>
                <Form.Control
                  type="text"
                  name="username"
                  value={profile.username}
                  onChange={handleChange}
                  className={`profile-input ${validationErrors.username ? 'is-invalid' : ''}`}
                />
              </InputGroup>
              {validationErrors.username && <div className="text-danger">{validationErrors.username}</div>}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Email</Form.Label>
              <InputGroup>
                <InputGroup.Text><FaEnvelope /></InputGroup.Text>
                <Form.Control
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleChange}
                  className={`profile-input ${validationErrors.email ? 'is-invalid' : ''}`}
                />
              </InputGroup>
              {validationErrors.email && <div className="text-danger">{validationErrors.email}</div>}
            </Form.Group>

            <div className="text-center">
              <Button variant="primary" type="submit" className="profile-btn">
                <FaSave className="me-2" /> Update Profile
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>

      {/* ✅ Custom Styles */}
      <style jsx>{`
        .profile-card {
          width: 100%;
          max-width: 500px;
          border-radius: 10px;
        }

        .profile-header {
          background: linear-gradient(45deg, #007bff, #6610f2);
          color: white;
          font-size: 20px;
          font-weight: bold;
          padding: 15px;
        }

        .profile-input {
          transition: all 0.3s ease-in-out;
        }

        .profile-input:focus {
          border-color: #007bff;
          box-shadow: 0 0 10px rgba(0, 123, 255, 0.5);
        }

        .profile-btn {
          background: linear-gradient(45deg, #007bff, #6610f2);
          border: none;
          font-size: 18px;
          padding: 10px 20px;
          border-radius: 5px;
          transition: all 0.3s ease;
        }

        .profile-btn:hover {
          background: linear-gradient(45deg, #6610f2, #007bff);
          transform: scale(1.05);
        }

        .is-invalid {
          border-color: #dc3545;
        }
      `}</style>
    </Container>
  );
};

export default ProfileSettings;
