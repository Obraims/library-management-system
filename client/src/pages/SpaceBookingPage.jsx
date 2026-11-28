import { useState, useEffect } from 'react';
import { API_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';

export default function SpaceBookingPage() {
  const { token } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [spaceId, setSpaceId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [purpose, setPurpose] = useState('');
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      fetch(`${API_URL}/bookings/spaces`, { headers }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_URL}/bookings`, { headers }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([spaceList, bookingList]) => {
        const available = Array.isArray(spaceList) ? spaceList : [];
        setSpaces(available);
        if (available.length > 0) {
          setSpaceId((prev) => prev || available[0].id);
        }
        setBookings(Array.isArray(bookingList) ? bookingList : []);
        setLoadingSpaces(false);
      })
      .catch(() => {
        setError('Unable to load study spaces.');
        setLoadingSpaces(false);
      });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!spaceId || !date || !startTime || !endTime) {
      setError('Please select a space, date, start time, and end time.');
      return;
    }

    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);

    try {
      const dateIso = new Date(`${date}T00:00:00`).toISOString();
      const startIso = new Date(`${date}T${startTime}:00`).toISOString();
      const endIso = new Date(`${date}T${endTime}:00`).toISOString();

      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spaceId,
          date: dateIso,
          startTime: startIso,
          endTime: endIso,
          purpose: purpose.trim() || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Could not complete booking');
      }

      setBookings((prev) => [data, ...prev]);
      setSuccess('Study space booked successfully.');
      setPurpose('');
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="workspace-page">
      <section className="page-intro">
        <span className="hero-badge">Study Spaces</span>
        <h1 className="page-heading">Book a Study Space</h1>
        <p className="page-subheading">
          Reserve a quiet study room or conference room for your session.
        </p>
      </section>

      <div className="workspace-grid">
        <div className="panel-card">
          <h2 className="panel-title">New Reservation</h2>

          {error && <div className="form-alert error">{error}</div>}
          {success && <div className="form-alert success">{success}</div>}

          <form className="booking-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="space-select" className="form-label">
                Study Space
              </label>
              <select
                id="space-select"
                className="form-input"
                value={spaceId}
                onChange={(e) => setSpaceId(e.target.value)}
                disabled={loadingSpaces}
                required
              >
                {spaces.length === 0 && <option value="">Loading spaces...</option>}
                {spaces.map((space) => (
                  <option key={space.id} value={space.id}>
                    {space.name} — {space.location} (Capacity: {space.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="booking-date" className="form-label">
                Date
              </label>
              <input
                id="booking-date"
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="start-time" className="form-label">
                  Start Time
                </label>
                <input
                  id="start-time"
                  type="time"
                  className="form-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="end-time" className="form-label">
                  End Time
                </label>
                <input
                  id="end-time"
                  type="time"
                  className="form-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="booking-purpose" className="form-label">
                Purpose (optional)
              </label>
              <input
                id="booking-purpose"
                type="text"
                className="form-input"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Group study, exam prep, research..."
              />
            </div>

            <button
              type="submit"
              className="primary-button form-submit-btn"
              disabled={submitting || loadingSpaces || spaces.length === 0}
            >
              {submitting ? 'Submitting...' : 'Confirm Booking'}
            </button>
          </form>
        </div>

        <div className="panel-card">
          <h2 className="panel-title">Your Bookings ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <p className="muted-note">You have no space bookings yet.</p>
          ) : (
            <div className="activity-list">
              {bookings.map((b) => (
                <div key={b.id} className="activity-item">
                  <div className="activity-main">
                    <strong className="activity-title">{b.space?.name || 'Study Space'}</strong>
                    <span className="activity-meta">
                      {new Date(b.date).toLocaleDateString()} ·{' '}
                      {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' – '}
                      {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {b.purpose && <span className="activity-note">{b.purpose}</span>}
                  </div>
                  <span className="status-pill confirmed">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
