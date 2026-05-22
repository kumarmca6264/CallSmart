import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sun, Moon, LogOut, PhoneCall, Star, LayoutDashboard, User } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 px-4 sm:px-6 py-4 flex items-center justify-between shadow-sm">
      <div className="flex items-center space-x-2">
        <div className="bg-sky-500 p-2 rounded-xl text-white shadow-md shadow-sky-500/20">
          <PhoneCall size={20} />
        </div>
        <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent hidden sm:inline">
          CallSmart
        </span>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-4">
        <Link
          to="/"
          className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            isActive('/') 
              ? 'text-sky-500 bg-sky-50 dark:bg-sky-950/30' 
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
          title="Dashboard"
        >
          <LayoutDashboard size={16} />
          <span className="hidden md:inline">Dashboard</span>
        </Link>
        
        <Link
          to="/favorites"
          className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            isActive('/favorites') 
              ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/30' 
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
          title="Favorites"
        >
          <Star size={16} />
          <span className="hidden md:inline">Favorites</span>
        </Link>
      </div>

      <div className="flex items-center space-x-4">
        {/* Dark Mode Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle Dark Mode"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* User Card */}
        <div className="flex items-center space-x-3 pl-4 border-l border-slate-200 dark:border-slate-800">
          <div className="flex flex-col text-right hidden sm:flex">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{user.username}</span>
            <span className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[120px]">{user.email}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold text-sm">
            {user.username.charAt(0).toUpperCase()}
          </div>
          
          <button
            onClick={logout}
            className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </nav>
  );
}
