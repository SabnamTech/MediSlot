import { Link } from "react-router-dom";
export default function Dashboard() {
  return <main className="container">
    <header className="nav"><h2>MediSlot</h2><Link to="/login">Logout</Link></header>
    <h1>Appointment Dashboard</h1><p>Manage doctor appointments.</p>
    <Link className="btn" to="/appointment">+ Book Appointment</Link>
    <section className="stats">
      <article className="card"><h3>Total appointments</h3><h2>0</h2></article>
      <article className="card"><h3>Confirmed</h3><h2>0</h2></article>
      <article className="card"><h3>Completed</h3><h2>0</h2></article>
    </section>
    <h2>Appointments</h2><input placeholder="Search by patient name or ID" />
    <p>No appointments yet.</p>
  </main>;
}