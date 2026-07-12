import { useEffect, useState } from "react";
import api from "../../services/api";
import { User, Mail, BookOpen, Layers, Lock, AlertCircle, CheckCircle2 } from "lucide-react";
import NavbarProfesseur from "../../components/layout/NavbarProfesseur"; // ⚠️ adapte le chemin si besoin

export default function Profil() {
    const [profil, setProfil] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [motDePasseActuel, setMotDePasseActuel] = useState("");
    const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [pwdError, setPwdError] = useState("");
    const [pwdSuccess, setPwdSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchProfil();
    }, []);

    const fetchProfil = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/professeurs/moi");
            setProfil(res.data);
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === "string" ? data : data?.message || "Impossible de charger votre profil.");
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPwdError("");
        setPwdSuccess("");

        if (nouveauMotDePasse !== confirmation) {
            setPwdError("Les mots de passe ne correspondent pas.");
            return;
        }
        if (nouveauMotDePasse.length < 6) {
            setPwdError("Le nouveau mot de passe doit contenir au moins 6 caractères.");
            return;
        }

        setSubmitting(true);
        try {
            await api.post("/auth/change-password", {
                motDePasseActuel: motDePasseActuel,
                nouveauMotDePasse: nouveauMotDePasse,
            });
            setPwdSuccess("Mot de passe mis à jour avec succès.");
            setMotDePasseActuel("");
            setNouveauMotDePasse("");
            setConfirmation("");
        } catch (err) {
            const data = err.response?.data;
            setPwdError(typeof data === "string" ? data : data?.message || "Erreur lors du changement de mot de passe.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <NavbarProfesseur />
            <div className="pt-24 px-6 pb-10 max-w-3xl mx-auto">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">Mon profil</h1>
                <p className="text-sm text-gray-500 mb-6">Vos informations et vos accès.</p>

                {loading ? (
                    <div className="flex justify-center py-16">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700"></div>
                    </div>
                ) : error ? (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                ) : (
                    <>
                        {/* Informations personnelles (lecture seule) */}
                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
                            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">Informations</h2>

                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-900">
                                    <User className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="font-semibold text-slate-900">{profil.nom} {profil.prenom}</div>
                                    <div className="text-sm text-gray-500 flex items-center gap-1.5">
                                        <Mail className="h-3.5 w-3.5" /> {profil.email}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                <div>
                                    <div className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                                        <Layers className="h-3 w-3" /> Mentions
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profil.mentions?.length > 0 ? (
                                            profil.mentions.map((m, i) => (
                                                <span key={i} className="px-2 py-1 bg-green-50 text-green-700 text-xs rounded-md font-medium">
                                                    {m}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-gray-400 italic">Aucune</span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                                        <BookOpen className="h-3 w-3" /> Cours enseignés
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profil.cours?.length > 0 ? (
                                            profil.cours.map((c, i) => (
                                                <span key={i} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-md font-medium">
                                                    {c}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-gray-400 italic">Aucun</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Changement de mot de passe */}
                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-1 flex items-center gap-2">
                                <Lock className="h-3.5 w-3.5" /> Changer mon mot de passe
                            </h2>
                            <p className="text-xs text-gray-500 mb-4">
                                Remplacez le mot de passe temporaire fourni par l'administration par un mot de passe personnel.
                            </p>

                            {pwdSuccess && (
                                <div className="mb-4 p-2.5 bg-green-50 text-green-700 text-sm rounded-lg border border-green-200 flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                                    <span>{pwdSuccess}</span>
                                </div>
                            )}
                            {pwdError && (
                                <div className="mb-4 p-2.5 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200 flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 shrink-0" />
                                    <span>{pwdError}</span>
                                </div>
                            )}

                            <form onSubmit={handleChangePassword} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mot de passe actuel</label>
                                    <input
                                        type="password"
                                        value={motDePasseActuel}
                                        onChange={(e) => setMotDePasseActuel(e.target.value)}
                                        required
                                        className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#002347]"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nouveau mot de passe</label>
                                        <input
                                            type="password"
                                            value={nouveauMotDePasse}
                                            onChange={(e) => setNouveauMotDePasse(e.target.value)}
                                            required
                                            minLength={6}
                                            className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#002347]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmation</label>
                                        <input
                                            type="password"
                                            value={confirmation}
                                            onChange={(e) => setConfirmation(e.target.value)}
                                            required
                                            minLength={6}
                                            className="w-full px-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#002347]"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="bg-[#002347] hover:bg-[#003466] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                                >
                                    {submitting ? "Enregistrement..." : "Mettre à jour le mot de passe"}
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}