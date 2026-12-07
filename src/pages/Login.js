
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../App.css";
function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const demoAdmin = {
      id: "admin-001",
      fullName: "MediSlot Admin",
      email: "admin@medislot.demo",
      password: "Admin@123",
      role: "Admin"
    };

    const users = JSON.parse(
      localStorage.getItem("medislot_demo_users") || "[]"
    );

    const allUsers = [...users, demoAdmin];

    const loggedInUser = allUsers.find(
      (user) =>
        user.email.toLowerCase() === email.toLowerCase() &&
        user.password === password
    );

    if (!loggedInUser) {
      setError("Invalid email or password.");
      return;
    }

    const sessionUser = {
      id: loggedInUser.id,
      fullName: loggedInUser.fullName,
      email: loggedInUser.email,
      role: loggedInUser.role
    };

    localStorage.setItem(
      "medislot_demo_session",
      JSON.stringify(sessionUser)
    );

    navigate("/dashboard");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon">M</div>
          <h2>MediSlot</h2>
          <p>Doctor Appointment Booking System</p>
        </div>

        <h1>Welcome Back</h1>
        <p className="auth-subtitle">
          Login to manage your appointments.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="auth-button">
            Login
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/signup">Create Account</Link>
        </p>

        <div className="demo-credentials">
          <strong>Temporary Admin Demo Login</strong>
          <p>Email: admin@medislot.demo</p>
          <p>Password: Admin@123</p>
        </div>
      </div>
    </div>
  );
}

export default Login;
