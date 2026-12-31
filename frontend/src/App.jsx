import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import api from './lib/api';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Income from './pages/Income';
import Profile from './pages/Profile';
import Layouts from './components/Layouts';

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

const App = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(readStoredUser);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    api.get('/user/me')
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleAuthenticated = ({ token: nextToken, user: nextUser }) => {
    localStorage.setItem('token', nextToken);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    navigate('/');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    navigate('/login');
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={token ? <Navigate to="/" replace /> : <AuthPage onAuthenticated={handleAuthenticated} />}
      />
      <Route
        path="/register"
        element={token ? <Navigate to="/" replace /> : <AuthPage onAuthenticated={handleAuthenticated} />}
      />
      <Route
        element={token
          ? <Layouts user={user} onLogout={handleLogout} />
          : <Navigate to="/login" replace />}
      >
        <Route index element={<Dashboard />} />
        <Route path="transactions" element={<Dashboard focusSection="recent-transactions" />} />
        <Route path="budgets" element={<Dashboard focusSection="monthly-budget" />} />
        <Route path="analytics" element={<Dashboard focusSection="spending-overview" />} />
        <Route path="recurring-payments" element={<Dashboard focusSection="upcoming-payments" />} />
        <Route path="savings-goals" element={<Dashboard focusSection="savings-goals" />} />
        <Route path="income" element={<Income />} />
        <Route path="expense" element={<Expenses />} />
        <Route path="profile" element={<Profile onUserUpdated={setUser} />} />
        <Route path="accounts" element={<Profile onUserUpdated={setUser} />} />
        <Route path="settings" element={<Profile onUserUpdated={setUser} />} />
      </Route>
      <Route path="*" element={<Navigate to={token ? '/' : '/login'} replace />} />
    </Routes>
  );
};

export default App;
