import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Catalog from './pages/Catalog';
import CustomerAuth from './pages/CustomerAuth';
import './index.css';

// ─── Routing Helpers ────────────────────────────────────────────────────
const CustomerRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
};

// ─── App ────────────────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<CustomerAuth />} />
          <Route path="/" element={<Catalog />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
