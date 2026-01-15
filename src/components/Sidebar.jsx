import { LayoutDashboard, Building2, Store, Users, LogOut, Monitor } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const menuItems = [
    { icon: <Monitor size={20} />, label: 'Giám sát Kiosk', path: '/', roles: ['SUPERADMIN', 'ORG_ADMIN', 'BRAND_ADMIN'] },
    { icon: <Building2 size={20} />, label: 'Organizations', path: '/orgs', roles: ['SUPERADMIN'] },
    { icon: <Store size={20} />, label: 'Brands', path: '/brands', roles: ['SUPERADMIN', 'ORG_ADMIN'] },
    { icon: <Users size={20} />, label: 'Tài khoản', path: '/users', roles: ['SUPERADMIN', 'ORG_ADMIN'] },
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="w-64 bg-[#161926] border-r border-gray-800 flex flex-col h-screen sticky top-0">
      <div className="p-6 flex items-center gap-3 border-b border-gray-800">
        <div className="bg-blue-600 p-2 rounded-lg text-white"><LayoutDashboard size={20}/></div>
        <span className="font-bold text-xl tracking-tight text-white">KIOSK MCP</span>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          item.roles.includes(user.role) && (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                location.pathname === item.path 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {item.icon} <span className="text-sm font-medium">{item.label}</span>
            </Link>
          )
        ))}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
        >
          <LogOut size={20} /> <span className="text-sm font-medium">Đăng xuất</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;