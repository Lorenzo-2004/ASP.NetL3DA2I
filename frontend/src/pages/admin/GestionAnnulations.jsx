import React, { useEffect, useState } from 'react';
import api from '../../services/api'; // ⚠️ adapte le chemin si besoin
import { FaCheck, FaTimes, FaClock, FaExclamationTriangle } from 'react-icons/fa';

const FILTRES = [
    { value: 'En attente', label: 'En attente' },
    { value: 'Approuvé', label: 'Approuvées' },
    { value: 'Refusé', label: 'Refusées' },
    { value: '', label: 'Toutes' },
];

export default function GestionAnnulations() {
    const [annulations, setAnnulations] = useState([]);
    const [filtre, setFiltre] = useState('En attente');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalAction, setModalAction] = useState(null); // { annulation, statut: 'Approuvé' | 'Refusé' }
    const [commentaire, setCommentaire] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchAnnulations();
    }, [filtre]);

    const fetchAnnulations = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get('/emploidutemps/annulations', {
                params: filtre ? { statut: filtre } : {}
            });
            setAnnulations(res.data);
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === 'string' ? data : data?.message || "Erreur de chargement.");
        } finally {
            setLoading(false);
        }
    };

    const openModal = (annulation, statut) => {
        setModalAction({ annulation, statut });
        setCommentaire('');
    };

    const closeModal = () => setModalAction(null);

    const handleTraiter = async () => {
        setSubmitting(true);
        try {
            await api.post(`/emploidutemps/annulations/${modalAction.annulation.id}/traiter`, {
                statut: modalAction.statut,
                commentaireAdmin: commentaire || null
            });
            closeModal();
            fetchAnnulations();
        } catch (err) {
            const data = err.response?.data;
            alert(typeof data === 'string' ? data : data?.message || "Erreur lors du traitement.");
        } finally {
            setSubmitting(false);
        }
    };

    const badgeStatut = (statut) => {
        const styles = {
            'En attente': 'bg-orange-50 text-orange-600 border-orange-200',
            'Approuvé': 'bg-green-50 text-green-600 border-green-200',
            'Refusé': 'bg-red-50 text-red-600 border-red-200',
        };
        return (
            <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${styles[statut] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                {statut}
            </span>
        );
    };

    return (
        <div className="pt-8 pl-28 pr-8 bg-gray-50 min-h-screen pb-12">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Demandes d'annulation</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Validez ou refusez les indisponibilités signalées par les professeurs.
                </p>
            </div>

            {/* Filtres */}
            <div className="flex gap-2 mb-6">
                {FILTRES.map(f => (
                    <button
                        key={f.value}
                        onClick={() => setFiltre(f.value)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition ${filtre === f.value
                                ? 'bg-[#0a192f] text-white'
                                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex justify-center py-16">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700"></div>
                </div>
            ) : annulations.length === 0 ? (
                <div className="text-center py-16 text-gray-400 bg-white rounded-xl border border-gray-200">
                    Aucune demande {filtre ? `"${filtre.toLowerCase()}"` : ''} pour le moment.
                </div>
            ) : (
                <div className="space-y-3">
                    {annulations.map(a => (
                        <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                        <span className="font-semibold text-gray-900">{a.coursIntitule}</span>
                                        {badgeStatut(a.statut)}
                                    </div>
                                    <div className="text-sm text-gray-500 space-y-0.5">
                                        <div>Professeur : <span className="text-gray-700 font-medium">{a.professeurNom}</span></div>
                                        <div className="flex items-center gap-1.5">
                                            <FaClock className="text-gray-400" size={12} />
                                            Séance concernée : <span className="font-medium text-gray-700">{a.dateConcernee} ({a.jour}, {a.heureDebut} - {a.heureFin})</span>
                                        </div>
                                        <div className="flex items-start gap-1.5 mt-1">
                                            <FaExclamationTriangle className="text-gray-400 mt-0.5 shrink-0" size={12} />
                                            <span className="italic">"{a.motif}"</span>
                                        </div>
                                        {a.commentaireAdmin && (
                                            <div className="mt-1 text-xs text-gray-400">
                                                Commentaire admin : {a.commentaireAdmin}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {a.statut === 'En attente' && (
                                    <div className="flex gap-2 shrink-0">
                                        <button
                                            onClick={() => openModal(a, 'Approuvé')}
                                            className="flex items-center gap-1.5 text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                                        >
                                            <FaCheck size={12} /> Approuver
                                        </button>
                                        <button
                                            onClick={() => openModal(a, 'Refusé')}
                                            className="flex items-center gap-1.5 text-sm border border-red-200 text-red-600 px-4 py-2 rounded-lg hover:bg-red-50 transition"
                                        >
                                            <FaTimes size={12} /> Refuser
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modale de confirmation */}
            {modalAction && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">
                            {modalAction.statut === 'Approuvé' ? 'Approuver' : 'Refuser'} la demande
                        </h3>
                        <p className="text-sm text-gray-500 mb-4">
                            {modalAction.annulation.coursIntitule} — {modalAction.annulation.dateConcernee}
                        </p>

                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Commentaire {modalAction.statut === 'Refusé' ? '(recommandé)' : '(optionnel)'}
                        </label>
                        <textarea
                            value={commentaire}
                            onChange={(e) => setCommentaire(e.target.value)}
                            rows={3}
                            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-slate-400"
                            placeholder={modalAction.statut === 'Refusé' ? "Ex : merci de trouver un remplaçant..." : "Ex : bien noté, pensez à prévenir les étudiants..."}
                        />

                        <div className="flex justify-end gap-2">
                            <button
                                onClick={closeModal}
                                disabled={submitting}
                                className="px-4 py-2 text-sm rounded-lg text-gray-600 hover:bg-gray-100"
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleTraiter}
                                disabled={submitting}
                                className={`px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50 ${modalAction.statut === 'Approuvé' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                                    }`}
                            >
                                {submitting ? 'Envoi...' : `Confirmer le ${modalAction.statut.toLowerCase()}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}