import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import KioskMonitor from './pages/KioskMonitor';
import OrgManagement from './pages/OrgManagement';
import BrandManagement from './pages/BrandManagement';
import UserManagement from './pages/UserManagement';

const PrivateRoute = ({ children, role }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return children;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
        <Route index element={<KioskMonitor />} />
        <Route path="orgs" element={<PrivateRoute role="SUPERADMIN"><OrgManagement /></PrivateRoute>} />
        <Route path="brands" element={<BrandManagement />} />
        <Route path="users" element={
  <PrivateRoute role="SUPERADMIN">
    <UserManagement />
  </PrivateRoute>
} />
      </Route>
    </Routes>
  );
}
export default App;