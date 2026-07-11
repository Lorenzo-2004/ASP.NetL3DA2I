import { useEffect, useState } from "react";
import api from "../../services/api"; // ⚠️ adapte le chemin si besoin
import { Clock, MapPin, BookOpen, XCircle, AlertCircle, CheckCircle2 } from "lucide-react";

const JOURS_ORDRE = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const JOURS_FR = {
    Monday: "Lundi", Tuesday: "Mardi", Wednesday: "Mercredi",
    Thursday: "Jeudi", Friday: "Vendredi", Saturday: "Samedi", Sunday: "Dimanche",
};

export default function EmploiDuTemps() {
    const [emplois, setEmplois] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [modalCours, setModalCours] = useState(null);
    const [motif, setMotif] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchEmploi();
    }, []);

    const fetchEmploi = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/emploidutemps/professeur/mon-edt");
            setEmplois(res.data);
        } catch (err) {
            setError(err.response?.data || "Impossible de charger votre emploi du temps.");
        } finally {
            setLoading(false);
        }
    };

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
            await api.post(`/emploidutemps/annuler/${modalCours.id}`, { motif });
            setSuccess(`Demande d'annulation envoyée pour "${modalCours.cours}". Elle sera validée par l'admin.`);
            closeModal();
            fetchEmploi();
            setTimeout(() => setSuccess(""), 5000);
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || "Erreur lors de l'envoi de la demande.";
            setError(typeof msg === "string" ? msg : "Erreur lors de l'envoi de la demande.");
        } finally {
            setSubmitting(false);
        }
    };

    const parJour = JOURS_ORDRE.reduce((acc, jour) => {
        const items = emplois.filter((e) => e.jour === jour);
        if (items.length) acc[jour] = items.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
        return acc;
    }, {});

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-700"></div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 max-w-5xl mx-auto">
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

            {Object.keys(parJour).length === 0 && (
                <div className="text-center py-16 text-gray-400">
                    Aucun cours prévu dans votre emploi du temps.
                </div>
            )}

            <div className="space-y-6">
                {Object.entries(parJour).map(([jour, items]) => (
                    <div key={jour}>
                        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">
                            {JOURS_FR[jour] || jour}
                        </h2>
                        <div className="space-y-3">
                            {items.map((e) => (
                                <div
                                    key={e.id}
                                    className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-sm"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                            <BookOpen className="h-4 w-4 text-slate-500 shrink-0" />
                                            <span className="font-semibold text-slate-900">{e.cours}</span>
                                            <span
                                                className={`text-xs px-2 py-0.5 rounded-full ${e.statut === "OCCUPE"
                                                        ? "bg-orange-50 text-orange-600"
                                                        : "bg-green-50 text-green-600"
                                                    }`}
                                            >
                                                {e.statut === "OCCUPE" ? "En cours" : "À venir"}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <Clock className="h-3.5 w-3.5" /> {e.heureDebut} - {e.heureFin}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MapPin className="h-3.5 w-3.5" /> {e.salle}
                                            </span>
                                            <span>{e.mention} {e.niveau}</span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => openModal(e)}
                                        className="flex items-center gap-1.5 text-sm text-red-600 border border-red-200 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors self-start md:self-center"
                                    >
                                        <XCircle className="h-4 w-4" />
                                        Annuler
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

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
                            La demande sera envoyée à l'admin pour validation, le cours ne sera pas annulé immédiatement.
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
    );
}