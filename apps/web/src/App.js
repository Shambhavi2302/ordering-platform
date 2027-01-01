import Login from './components/Login';
import Register from './components/Register';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './components/Dashboard';
import MenuPage from './components/MenuPage';
import Profile from './components/Profile'
import SiteHeader from './components/SiteHeader';
import AdminMenuPage from './components/AdminMenuPage';
import Cart from './components/Cart';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

function App() {
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/cart") {
      setCartOpen(true);
    }
  }, [location.pathname]);

  function closeCart() {
    setCartOpen(false);
    if (location.pathname === "/cart") {
      navigate("/menu", { replace: true });
    }
  }

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" />
      <AuthProvider>
        <SiteHeader onOpenCart={() => setCartOpen(true)} />
        <Cart isOpen={cartOpen} onClose={closeCart} />
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/cart" element={<Navigate to="/menu" replace />} />
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin/menu" element={<AdminMenuPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </div>
  );
}

export default App;
