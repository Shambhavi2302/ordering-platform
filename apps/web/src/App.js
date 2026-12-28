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

function App() {
  return (
    <div className="min-h-screen">
      <AuthProvider>
        <SiteHeader />
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/cart" element={<Cart />} />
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
