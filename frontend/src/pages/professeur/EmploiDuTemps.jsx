import { useEffect, useState } from "react";
import api from "../../services/api"; 
import NavbarProfesseur from "../../components/layout/NavbarProfesseur";
import {
    Clock,
    MapPin,
    XCircle,
    AlertCircle,
    CheckCircle2,
    Clock3,
    XCircle as XCircleIcon,
} from "lucide-react";

const JOURS_ORDRE = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const JOURS_FR = {
    Monday: "Lundi",
    Tuesday: "Mardi",
    Wednesday: "Mercredi",
    Thursday: "Jeudi",
    Friday: "Vendredi",
    Saturday: "Samedi",
    Sunday: "Dimanche",
};

const STATUT_STYLE = {
    "En attente": { icon: Clock3, badge: "bg-orange-50 text-orange-600 border-orange-200" },
    "Approuvé": { icon: CheckCircle2, badge: "bg-green-50 text-green-600 border-green-200" },
    "Refusé": { icon: XCircleIcon, badge: "bg-red-50 text-red-600 border-red-200" },
};

export default function EmploiDuTemps() {
    const [emplois, setEmplois] = useState([]);
    const [mesAnnulations, setMesAnnulations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [modalCours, setModalCours] = useState(null);
    const [motif, setMotif] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchEmploi();
        fetchMesAnnulations();
    }, []);

    const fetchEmploi = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/emploidutemps/professeur/mon-edt");
            setEmplois(res.data);
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === "string" ? data : data?.message || "Impossible de charger votre emploi du temps.");
        } finally {
            setLoading(false);
        }
    };

    const fetchMesAnnulations = async () => {
        try {
            const res = await api.get("/emploidutemps/professeur/mes-annulations");
            setMesAnnulations(res.data);
        } catch (err) {
            console.error("Erreur chargement des annulations", err);
        }
    };

    // Retourne la demande d'annulation en cours (en attente ou approuvée) pour un créneau donné,
    // pour pouvoir afficher son statut directement dans le tableau de l'EDT.
    const annulationPourCreneau = (emploiId) =>
        mesAnnulations.find(
            (a) => a.emploiDuTempsId === emploiId && a.statut !== "Refusé"
        );

    const openModal = (cours) => {
        setModalCours(cours);
        setMotif("");
        setError("");
    };

    const closeModal = () => {
        setModalCours(null);
        setMotif("");
    };

    const handleAnnuler = async () => {
        if (!motif.trim()) {
            setError("Merci d'indiquer un motif d'indisponibilité.");
            return;
        }
        setSubmitting(true);
        setError("");
        try {
            const res = await api.post(`/emploidutemps/annuler/${modalCours.id}`, { motif });
            setSuccess(
                `Demande d'annulation envoyée pour "${modalCours.cours}" (séance du ${res.data.dateConcernee}). Elle sera validée par l'admin.`
            );
            closeModal();
            fetchEmploi();
            fetchMesAnnulations();
            setTimeout(() => setSuccess(""), 6000);
        } catch (err) {
            const data = err.response?.data;
            const msg = data?.message || data;
            setError(typeof msg === "string" ? msg : "Erreur lors de l'envoi de la demande.");
        } finally {
            setSubmitting(false);
        }
    };

    const emploisTries = [...emplois].sort((a, b) => {
        const jourA = JOURS_ORDRE.indexOf(a.jour);
        const jourB = JOURS_ORDRE.indexOf(b.jour);
        if (jourA !== jourB) return jourA - jourB;
        return a.heureDebut.localeCompare(b.heureDebut);
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-700"></div>
            </div>
        );
    }

    return (
        <>
            <NavbarProfesseur />

        <div className="p-6 md:p-10 max-w-6xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">Mon emploi du temps</h1>
            <p className="text-sm text-gray-500 mb-6">
                Consultez vos cours et signalez une indisponibilité si besoin.
            </p>

            {success && (
                <div className="mb-4 p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-200 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{success}</span>
                </div>
            )}

            {error && !modalCours && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Tableau de l'emploi du temps */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-10">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Jour</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Horaire</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Cours</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Niveau</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Salle</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Statut</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {emploisTries.map((e) => {
                            const annulation = annulationPourCreneau(e.id);
                            return (
                                <tr key={e.id} className="hover:bg-gray-50/60 transition-colors">
                                    <td className="p-4 text-gray-800 font-medium">{JOURS_FR[e.jour] || e.jour}</td>
                                    <td className="p-4 text-gray-600">
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                                            {e.heureDebut} - {e.heureFin}
                                        </span>
                                    </td>
                                    <td className="p-4 text-gray-800 font-medium">{e.cours}</td>
                                    <td className="p-4 text-gray-600">{e.mention} {e.niveau}</td>
                                    <td className="p-4 text-gray-600">
                                        <span className="flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-gray-400" />
                                            {e.salle}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        {annulation ? (
                                            <StatutBadge statut={annulation.statut} />
                                        ) : (
                                            <span
                                                className={`text-xs px-2.5 py-1 rounded-full border font-medium ${e.statut === "OCCUPE"
                                                        ? "bg-orange-50 text-orange-600 border-orange-200"
                                                        : "bg-green-50 text-green-600 border-green-200"
                                                    }`}
                                            >
                                                {e.statut === "OCCUPE" ? "En cours" : "Planifié"}
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-4 text-center">
                                        {annulation ? (
                                            <span className="text-xs text-gray-400">Demande envoyée</span>
                                        ) : (
                                            <button
                                                onClick={() => openModal(e)}
                                                className="flex items-center gap-1.5 text-sm text-red-600 border border-red-200 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors mx-auto"
                                            >
                                                <XCircle className="h-4 w-4" />
                                                Annuler
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {emploisTries.length === 0 && (
                            <tr>
                                <td colSpan={7} className="p-8 text-center text-gray-400">
                                    Aucun cours prévu dans votre emploi du temps.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Suivi des demandes d'annulation */}
            <div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Mes demandes d'annulation</h2>
                <p className="text-sm text-gray-500 mb-4">
                    Suivez le statut de vos signalements d'indisponibilité.
                </p>

                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="p-4 text-xs font-bold text-gray-600 uppercase">Cours</th>
                                <th className="p-4 text-xs font-bold text-gray-600 uppercase">Séance concernée</th>
                                <th className="p-4 text-xs font-bold text-gray-600 uppercase">Motif</th>
                                <th className="p-4 text-xs font-bold text-gray-600 uppercase">Statut</th>
                                <th className="p-4 text-xs font-bold text-gray-600 uppercase">Réponse admin</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {mesAnnulations.map((a) => (
                                <tr key={a.id} className="hover:bg-gray-50/60 transition-colors">
                                    <td className="p-4 text-gray-800 font-medium">{a.coursIntitule}</td>
                                    <td className="p-4 text-gray-600">
                                        {a.dateConcernee} <span className="text-gray-400">({a.jour}, {a.heureDebut} - {a.heureFin})</span>
                                    </td>
                                    <td className="p-4 text-gray-500 italic max-w-xs truncate" title={a.motif}>
                                        "{a.motif}"
                                    </td>
                                    <td className="p-4">
                                        <StatutBadge statut={a.statut} />
                                    </td>
                                    <td className="p-4 text-gray-400 text-sm">
                                        {a.commentaireAdmin || "—"}
                                    </td>
                                </tr>
                            ))}
                            {mesAnnulations.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-gray-400">
                                        Aucune demande envoyée pour le moment.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modale de demande d'annulation */}
            {modalCours && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-lg font-bold text-slate-900 mb-1">Signaler une indisponibilité</h3>
                        <p className="text-sm text-gray-500 mb-4">
                            {modalCours.cours} — {JOURS_FR[modalCours.jour] || modalCours.jour}{" "}
                            {modalCours.heureDebut} - {modalCours.heureFin}
                        </p>

                        {error && (
                            <div className="mb-3 p-2.5 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Motif d'indisponibilité
                        </label>
                        <textarea
                            value={motif}
                            onChange={(e) => setMotif(e.target.value)}
                            rows={3}
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-slate-400"
                            placeholder="Ex : rendez-vous médical, mission hors ville..."
                        />

                        <p className="text-xs text-gray-400 mb-4">
                            La demande concernera la prochaine occurrence de ce cours et sera envoyée à l'admin pour validation.
                        </p>

                        <div className="flex justify-end gap-2">
                            <button
                                onClick={closeModal}
                                disabled={submitting}
                                className="px-4 py-2 text-sm rounded-lg text-slate-600 hover:bg-gray-100"
                            >
                                Retour
                            </button>
                            <button
                                onClick={handleAnnuler}
                                disabled={submitting}
                                className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {submitting ? "Envoi..." : "Confirmer la demande"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </>
    );
}

function StatutBadge({ statut }) {
    const style = STATUT_STYLE[statut] || { icon: Clock3, badge: "bg-gray-50 text-gray-600 border-gray-200" };
    const Icon = style.icon;
    return (
        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium flex items-center gap-1 w-fit ${style.badge}`}>
            <Icon className="h-3 w-3" />
            {statut}
        </span>
    );
}