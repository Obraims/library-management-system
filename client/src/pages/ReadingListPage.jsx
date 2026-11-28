import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useReadingList } from '../context/ReadingListContext';

export default function ReadingListPage() {
  const { token } = useAuth();
  const { items, removeBook, clearList } = useReadingList();
  const [requests, setRequests] = useState([]);
  const [busyBookId, setBusyBookId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;

    fetch(`${API_URL}/borrow-requests`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setRequests(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, [token]);

  const handleBorrow = async (book) => {
    setError('');
    setMessage('');
    setBusyBookId(book.id);

    try {
      const res = await fetch(`${API_URL}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookId: book.id }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Could not submit borrow request');
      }

      setRequests((prev) => [data, ...prev]);
      removeBook(book.id);
      setMessage(`Borrow request submitted for "${book.title}".`);
    } catch (err) {
      setError(err.message || 'Borrow request failed');
    } finally {
      setBusyBookId(null);
    }
  };

  return (
    <div className="workspace-page">
      <section className="page-intro">
        <span className="hero-badge">Patron Account</span>
        <h1 className="page-heading">Reading List &amp; Borrow Requests</h1>
        <p className="page-subheading">
          Manage your saved books and submit borrow requests to the library.
        </p>
      </section>

      {error && <div className="form-alert error">{error}</div>}
      {message && <div className="form-alert success">{message}</div>}

      <div className="workspace-grid">
        <div className="panel-card">
          <div className="panel-header-row">
            <h2 className="panel-title">Saved Books ({items.length})</h2>
            {items.length > 0 && (
              <button type="button" className="secondary-button small-btn" onClick={clearList}>
                Clear List
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="empty-inline">
              <p className="muted-note">Your reading list is empty.</p>
              <Link to="/" className="auth-inline-link">
                Browse the catalog →
              </Link>
            </div>
          ) : (
            <div className="activity-list">
              {items.map((book) => (
                <div key={book.id} className="activity-item">
                  <div className="activity-main">
                    <Link to={`/books/${book.id}`} className="activity-title-link">
                      {book.title}
                    </Link>
                    <span className="activity-meta">by {book.author}</span>
                  </div>
                  <div className="activity-actions">
                    <button
                      type="button"
                      className="primary-button small-btn"
                      disabled={busyBookId === book.id}
                      onClick={() => handleBorrow(book)}
                    >
                      {busyBookId === book.id ? 'Requesting...' : 'Request Borrow'}
                    </button>
                    <button
                      type="button"
                      className="secondary-button small-btn"
                      onClick={() => removeBook(book.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel-card">
          <h2 className="panel-title">My Borrow Requests ({requests.length})</h2>
          {requests.length === 0 ? (
            <p className="muted-note">No borrow requests submitted yet.</p>
          ) : (
            <div className="activity-list">
              {requests.map((req) => (
                <div key={req.id} className="activity-item">
                  <div className="activity-main">
                    <strong className="activity-title">{req.book?.title || 'Book'}</strong>
                    <span className="activity-meta">
                      Due: {new Date(req.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <span className={`status-pill ${String(req.status).toLowerCase()}`}>
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
