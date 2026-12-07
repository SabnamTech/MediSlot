
import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function AppointmentForm() {
  const [patientName, setPatientName] = useState("");
  const [mobile, setMobile] = useState("");
  const [doctor, setDoctor] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [idProof, setIdProof] = useState(null);
  const [message, setMessage] = useState("");

  const today = new Date();
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    if (!/^[0-9]{10}$/.test(mobile)) {
      setMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (date < minDate) {
      setMessage("Please select today or a future date.");
      return;
    }

    if (!idProof) {
      setMessage("Please upload your ID proof.");
      return;
    }

    const allowedTypes = ["application/pdf", "image/jpeg"];

    if (!allowedTypes.includes(idProof.type)) {
      setMessage("Only PDF and JPG files are allowed.");
      return;
    }

    if (idProof.size > 2 * 1024 * 1024) {
      setMessage("ID proof must be smaller than 2 MB.");
      return;
    }

    setMessage(
      "Form validation successful! Booking will be saved after backend integration."
    );
  }

  return (
    <main className="container">
      <header className="nav">
        <h2>MediSlot</h2>
        <Link to="/dashboard">Back to dashboard</Link>
      </header>

      <section className="card form-card">
        <h1>Book Appointment</h1>
        <p>Enter your details to request a doctor appointment.</p>

        <form onSubmit={handleSubmit}>
          <label>Patient Name</label>
          <input
            type="text"
            placeholder="Enter patient name"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />

          <label>Mobile Number</label>
          <input
            type="tel"
            placeholder="Enter 10-digit mobile number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            maxLength="10"
            required
          />

          <label>Select Doctor</label>
          <select
            value={doctor}
            onChange={(e) => setDoctor(e.target.value)}
            required
          >
            <option value="">Choose doctor</option>
            <option value="Dr. Sharma">Dr. Sharma - General Physician</option>
            <option value="Dr. Das">Dr. Das - Cardiologist</option>
            <option value="Dr. Ahmed">Dr. Ahmed - Dermatologist</option>
          </select>

          <label>Appointment Date</label>
          <input
            type="date"
            min={minDate}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />

          <label>Time Slot</label>
          <select
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          >
            <option value="">Choose time slot</option>
            <option value="10:00 AM">10:00 AM</option>
            <option value="11:00 AM">11:00 AM</option>
            <option value="12:00 PM">12:00 PM</option>
            <option value="2:00 PM">2:00 PM</option>
            <option value="3:00 PM">3:00 PM</option>
          </select>

          <label>ID Proof (PDF/JPG, maximum 2 MB)</label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg"
            onChange={(e) => setIdProof(e.target.files[0] || null)}
            required
          />

          {message && (
            <p role="status" aria-live="polite">{message}</p>
          )}

          <button className="btn" type="submit">
            Submit Appointment Request
          </button>
        </form>
      </section>
    </main>
  );
}
