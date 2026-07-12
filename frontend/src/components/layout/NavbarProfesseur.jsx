import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { GraduationCap, LogOut, User, Calendar } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';


export default function NavbarProfesseur() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    const estActif = (chemin) => location.pathname === chemin;

    return (
        <header className="h-16 bg-white border-b border-slate-200 fixed top-0 right-0 left-0 z-30 flex items-center justify-between px-6 shadow-sm">
            <div className="flex items-center gap-8">
                <div className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#002347]" />
                    <span className="text-lg font-bold text-slate-800 tracking-tight">EMIT — Espace Professeur</span>
                </div>

                <nav className="hidden md:flex items-center gap-1">
                    <button
                        onClick={() => navigate('/EmploiDuTemps')}
                        className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition ${estActif('/professeur/emploi-du-temps')
                                ? 'text-[#002347] bg-slate-100'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                    >
                        <Calendar className="h-4 w-4" />
                        Emploi du temps
                    </button>
                </nav>
            </div>

            <div className="flex items-center gap-4">
                {user && (
                    <span className="text-sm text-slate-600 hidden sm:block">
                        {user.firstName} {user.lastName}
                    </span>
                )}

                <button
                    onClick={() => navigate('/professeur/profil')}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition"
                    title="Mon profil"
                >
                    <User className="h-4 w-4" />
                </button>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-500 hover:text-red-600 bg-slate-50 hover:bg-red-50 rounded-lg transition-all"
                >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Déconnexion</span>
                </button>
            </div>
        </header>
    );
}