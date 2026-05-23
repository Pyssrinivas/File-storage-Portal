import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { StudentDashboard } from './pages/StudentDashboard';
import { Loader2 } from 'lucide-react';

function MainApp() {
  const { currentUser, isAdmin, loading } = useAuth();

  // Unified loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 text-slate-100">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-12 w-12 rounded-full border-4 border-indigo-500/10 animate-ping" />
          <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
        </div>
        <span className="text-sm font-semibold text-slate-400 tracking-wide uppercase">
          Initializing Session
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      <Navbar />
      <main className="flex-1 flex flex-col">
        {currentUser ? (
          isAdmin ? <AdminDashboard /> : <StudentDashboard />
        ) : (
          <AuthPage />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
