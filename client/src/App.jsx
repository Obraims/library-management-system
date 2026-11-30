import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ReadingListProvider } from './context/ReadingListContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import BookDetail from './pages/BookDetail';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReadingListPage from './pages/ReadingListPage';
import SpaceBookingPage from './pages/SpaceBookingPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <div className="app-shell">
          <Navbar />

          <main className="site-main">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/books/:id" element={<BookDetail />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/reading-list"
                element={
                  <ProtectedRoute>
                    <ReadingListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/spaces/book"
                element={
                  <ProtectedRoute>
                    <SpaceBookingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="LIBRARIAN">
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>

          <footer className="site-footer">
            <div className="footer-container">
              <p>© {new Date().getFullYear()} Athenaeum Library System. All rights reserved.</p>
            </div>
          </footer>
        </div>
      </ReadingListProvider>
    </AuthProvider>
  );
}
