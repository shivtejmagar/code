
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  Mail, 
  Linkedin, 
  Calendar, 
  BarChart2, 
  Sparkles,
  X,
  Settings,
  LogOut
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Prospects', path: '/prospects', icon: Users },
  { label: 'Companies', path: '/companies', icon: Building2 },
  { label: 'Email', path: '/email', icon: Mail },
  { label: 'LinkedIn', path: '/linkedin', icon: Linkedin },
  { label: 'Deals', path: '/deals', icon: BarChart2 },
  { label: 'Meetings', path: '/meetings', icon: Calendar },
  { label: 'AI Content', path: '/content', icon: Sparkles },
  { label: 'Settings', path: '/settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 bottom-0 w-64 bg-dark border-r border-dark-secondary flex flex-col z-50
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-dark-secondary shrink-0">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center mr-3">
              <span className="font-bold text-white">N</span>
            </div>
            <span className="text-xl font-bold tracking-tight">Nexus</span>
          </div>
          <button 
            onClick={onClose}
            className="md:hidden text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center px-3 py-2.5 rounded-md transition-all duration-200 group ${
                  isActive 
                    ? 'bg-primary text-white shadow-lg shadow-primary/30' 
                    : 'text-gray-400 hover:bg-dark-secondary hover:text-white'
                }`}
              >
                <Icon size={20} className={`mr-3 shrink-0 ${isActive ? 'text-white' : 'text-icon group-hover:text-white'}`} />
                <span className="font-medium text-sm">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-dark-secondary mt-auto">
          <div className="flex items-center justify-between p-2 rounded-md bg-dark-secondary/50 group relative">
            <div className="flex items-center min-w-0">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-dark-secondary" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-blue-500 flex items-center justify-center text-xs font-bold shrink-0">
                  {user?.name?.charAt(0) || 'U'}
                </div>
              )}
              <div className="ml-3 overflow-hidden">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'Guest'}</p>
                <p className="text-xs text-gray-400 truncate">{user?.role || 'Viewer'}</p>
              </div>
            </div>
            
            <button 
              onClick={handleLogout}
              className="text-gray-500 hover:text-red-400 p-1.5 rounded-full hover:bg-white/10 transition-colors"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
