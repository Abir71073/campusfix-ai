import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { LogOut, Home, AlertCircle, BarChart3, Settings, Menu, X, Map } from 'lucide-react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { cn } from '../lib/utils.ts';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = {
    STUDENT: [
      { name: 'Dashboard', path: '/student', icon: Home },
      { name: 'Report Issue', path: '/student/report', icon: AlertCircle },
      { name: 'Campus Map', path: '/map', icon: Map },
    ],
    STAFF: [
      { name: 'Dashboard', path: '/staff', icon: Home },
      { name: 'Campus Map', path: '/map', icon: Map },
    ],
    ADMIN: [
      { name: 'Dashboard', path: '/admin', icon: BarChart3 },
      { name: 'Incidents', path: '/admin/incidents', icon: AlertCircle },
      { name: 'Maintenance', path: '/admin/predictions', icon: Settings },
      { name: 'Campus Map', path: '/map', icon: Map },
    ]
  };

  const links = user ? navItems[user.role] : [];

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="w-full md:w-64 bg-zinc-950/80 backdrop-blur-md border-r border-pink-500/20 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-cyan-500/20">
          <h1 className="text-3xl font-display gta-gradient uppercase tracking-wide tracking-tight text-white flex items-center gap-2">
            <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500 text-white p-1 rounded-md">CF</span>
            CampusFix AI
          </h1>
          <p className="text-xs text-zinc-500 mt-1 capitalize">{user?.role} Portal</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-pink-500/10 text-pink-400" 
                    : "text-zinc-400 hover:bg-black hover:text-white"
                )}
              >
                <Icon className="w-5 h-5" />
                {link.name}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-pink-500/20">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 font-medium">
              {user?.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-500 rounded-lg hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-zinc-950/80 backdrop-blur-md border-b border-pink-500/20 p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            className="text-zinc-400 hover:text-white p-1"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <h1 className="text-2xl font-display text-white uppercase tracking-wide flex items-center gap-2">
            <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500 text-white p-1 rounded-md text-xs">CF</span>
            CampusFix
          </h1>
        </div>
      </header>

      {/* Mobile Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-zinc-950/95 backdrop-blur-xl border-b border-pink-500/20 absolute top-[73px] inset-x-0 z-40 shadow-2xl">
          <nav className="p-4 space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <button
                  key={link.path}
                  onClick={() => {
                    navigate(link.path);
                    setIsMobileMenuOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-pink-500/10 text-pink-400" 
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {link.name}
                </button>
              )
            })}
            <div className="pt-4 mt-4 border-t border-pink-500/20">
              <div className="flex items-center gap-3 mb-4 px-3">
                <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 font-medium">
                  {user?.name.charAt(0)}
                </div>
                <div className="overflow-hidden text-left">
                  <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                  <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-3 text-sm font-medium text-red-500 rounded-lg hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 no-scrollbar">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
