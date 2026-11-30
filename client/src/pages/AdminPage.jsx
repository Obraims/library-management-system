import { useEffect, useState } from 'react';
import { API_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';

async function fetchAdminData(path, token) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Could not load ${path.split('/').pop()}.`);
  }
  return response.json();
}

export default function AdminPage() {
  const { token } = useAuth();
  const [borrowRequests, setBorrowRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all([
      fetchAdminData('/admin/borrow-requests', token),
      fetchAdminData('/admin/bookings', token),
    ])
      .then(([requests, reservations]) => {
        if (!active) return;
        setBorrowRequests(requests);
        setBookings(reservations);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load librarian data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const updateRequest = async (request, status) => {
    setBusyRequestId(request.id);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/admin/borrow-requests/${request.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          ...(status === 'RETURNED' ? { returnDate: new Date().toISOString() } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || 'Unable to update this borrow request.');
      }

      setBorrowRequests((current) =>
        current.map((item) => (item.id === data.id ? data : item)),
      );
      setMessage(`Request for "${request.book?.title || 'book'}" updated to ${status}.`);
    } catch (err) {
      setError(err.message || 'Unable to update this borrow request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const actionsFor = (request) => {
    if (request.status === 'PENDING') {
      return [
        ['APPROVED', 'Approve'],
        ['REJECTED', 'Reject'],
      ];
    }
    if (request.status === 'APPROVED') {
      return [
        ['OVERDUE', 'Mark overdue'],
        ['RETURNED', 'Mark returned'],
      ];
    }
    if (request.status === 'OVERDUE') {
      return [['RETURNED', 'Mark returned']];
    }
    return [];
  };

  return (
    <div className="workspace-page admin-page">
      <section className="page-intro">
        <span className="hero-badge">Librarian Workspace</span>
        <h1 className="page-heading">Library Administration</h1>
        <p className="page-subheading">
          Review borrow requests and view study-space bookings.
        </p>
      </section>

      {error && <div className="form-alert error" role="alert">{error}</div>}
      {message && <div className="form-alert success" role="status">{message}</div>}

      {loading ? (
        <div className="panel-card"><p className="muted-note">Loading administration data...</p></div>
      ) : (
        <div className="admin-sections">
          <section className="panel-card">
            <h2 className="panel-title">Borrow Requests ({borrowRequests.length})</h2>
            {borrowRequests.length === 0 ? (
              <p className="muted-note">There are no borrow requests to review.</p>
            ) : (
              <div className="activity-list">
                {borrowRequests.map((request) => (
                  <article className="activity-item admin-request" key={request.id}>
                    <div className="activity-main">
                      <strong className="activity-title">{request.book?.title || 'Book'}</strong>
                      <span className="activity-meta">
                        {request.user?.name || request.user?.email || 'Patron'} · Due{' '}
                        {new Date(request.dueDate).toLocaleDateString()}
                      </span>
                      {request.fineAmount > 0 && (
                        <span className="activity-note">Fine: ${request.fineAmount.toFixed(2)}</span>
                      )}
                    </div>
                    <div className="admin-request-actions">
                      <span className={`status-pill ${String(request.status).toLowerCase()}`}>
                        {request.status}
                      </span>
                      {actionsFor(request).map(([status, label]) => (
                        <button
                          className="secondary-button small-btn"
                          disabled={busyRequestId === request.id}
                          key={status}
                          onClick={() => updateRequest(request, status)}
                          type="button"
                        >
                          {busyRequestId === request.id ? 'Saving...' : label}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="panel-card">
            <h2 className="panel-title">Study-Space Bookings ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <p className="muted-note">There are no study-space bookings.</p>
            ) : (
              <div className="activity-list">
                {bookings.map((booking) => (
                  <article className="activity-item" key={booking.id}>
                    <div className="activity-main">
                      <strong className="activity-title">{booking.space?.name || 'Study Space'}</strong>
                      <span className="activity-meta">
                        {booking.user?.name || booking.user?.email || 'Patron'} ·{' '}
                        {new Date(booking.date).toLocaleDateString()}
                      </span>
                      <span className="activity-note">
                        {new Date(booking.startTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {' – '}
                        {new Date(booking.endTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {booking.purpose ? ` · ${booking.purpose}` : ''}
                      </span>
                    </div>
                    <span className={`status-pill ${String(booking.status).toLowerCase()}`}>
                      {booking.status}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
