import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Shield, LogOut, User, FileText } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { currentUser, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-lg transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Portal Name */}
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-xl shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent tracking-tight">
              Vault<span className="text-indigo-400">Resume</span>
            </span>
          </div>

          {/* User Section */}
          {currentUser && (
            <div className="flex items-center gap-4 sm:gap-6">
              {/* User Identity Info */}
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-medium text-slate-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  {currentUser.email}
                </span>
                <span className="text-xs text-slate-500">Student Account</span>
              </div>

              {/* Mobile Profile Icon (Visible on small screens) */}
              <div className="sm:hidden p-1.5 bg-slate-800 rounded-full border border-slate-700">
                <User className="h-4 w-4 text-slate-300" />
              </div>

              {/* Admin Badge */}
              {isAdmin && (
                <div className="flex items-center gap-1 px-3 py-1 bg-indigo-500/10 border border-indigo-500/30 rounded-full text-indigo-400 text-xs font-semibold tracking-wide animate-pulse">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </div>
              )}

              {/* Divider */}
              <div className="h-6 w-[1px] bg-slate-800" />

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-300 bg-slate-800/80 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 border border-slate-700/80 rounded-xl shadow-sm transition-all duration-200 ease-in-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
