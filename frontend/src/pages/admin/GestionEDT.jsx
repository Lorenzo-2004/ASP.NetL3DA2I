import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FaPlus, FaEdit, FaTrash, FaTimes, FaUserTie, FaLayerGroup, FaDoorOpen, FaClock } from 'react-icons/fa';

const JOURS = [
    { value: '1', label: 'Lundi', enumName: 'Monday' },
    { value: '2', label: 'Mardi', enumName: 'Tuesday' },
    { value: '3', label: 'Mercredi', enumName: 'Wednesday' },
    { value: '4', label: 'Jeudi', enumName: 'Thursday' },
    { value: '5', label: 'Vendredi', enumName: 'Friday' },
];

const emptyForm = {
    niveauId: '', coursId: '', salleId: '',
    jour: '1', heureDebut: '08:00', heureFin: '10:00'
};

export default function GestionEDT() {
    const [edt, setEdt] = useState([]);
    const [niveaux, setNiveaux] = useState([]);
    const [cours, setCours] = useState([]);
    const [salles, setSalles] = useState([]);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState(emptyForm);

    const token = localStorage.getItem('token');
    const config = { headers: { Authorization: `Bearer ${token}` } };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [resEdt, resNiveaux, resCours, resSalles] = await Promise.all([
                axios.get('/api/emploidutemps', config),
                axios.get('/api/niveaux', config),
                axios.get('/api/cours/definitions', config),
                axios.get('/api/salles', config)
            ]);
            setEdt(resEdt.data);
            setNiveaux(resNiveaux.data);
            setCours(resCours.data);
            setSalles(resSalles.data);
        } catch (err) {
            console.error("Erreur chargement", err);
        }
    };

    const resetForm = () => {
        setFormData(emptyForm);
        setEditingId(null);
        setError('');
        setShowModal(false);
    };

    // Le cours sélectionné actuellement, pour en déduire son professeur
    const coursSelectionne = cours.find(c => String(c.id) === String(formData.coursId));

    const handleEdit = (e) => {
        setEditingId(e.id);
        setError('');
        const jourEntry = JOURS.find(j => j.enumName === e.jour);
        setFormData({
            niveauId: e.niveauId ?? '',
            coursId: e.coursId ?? '',
            salleId: e.salleId ?? '',
            jour: jourEntry ? jourEntry.value : '1',
            heureDebut: e.heureDebut,
            heureFin: e.heureFin
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("suppression impossible parce qu'il est lié à un demande d'annulation")) return;
        try {
            await axios.delete(`/api/emploidutemps/${id}`, config);
            await fetchData();
        } catch (err) {
            const data = err.response?.data;
            alert(typeof data === 'string' ? data : data?.message || "Erreur lors de la suppression");
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!coursSelectionne?.professeurId) {
            setError("Ce cours n'a pas encore de professeur assigné. Attribuez-en un dans 'Gestion des Cours' avant de créer ce créneau.");
            return;
        }

        const payload = {
            niveauId: parseInt(formData.niveauId),
            coursId: parseInt(formData.coursId),
            professeurId: coursSelectionne.professeurId, // déduit automatiquement du cours
            salleId: parseInt(formData.salleId),
            jour: parseInt(formData.jour),
            heureDebut: formData.heureDebut,
            heureFin: formData.heureFin
        };

        if (Object.entries(payload).some(([k, v]) => v === '' || Number.isNaN(v))) {
            setError("Merci de remplir tous les champs avant de valider.");
            return;
        }

        try {
            if (editingId) {
                await axios.put(`/api/emploidutemps/${editingId}`, payload, config);
            } else {
                await axios.post('/api/emploidutemps', payload, config);
            }
            resetForm();
            await fetchData();
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === 'string' ? data : data?.message || "Erreur lors de l'enregistrement");
        }
    };

    return (
        <div className="pt-8 pl-28 pr-8 bg-gray-50 min-h-screen pb-12">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Gestion de l'Emploi du Temps</h1>
                    <p className="text-gray-500 text-sm mt-1">Planifiez les créneaux de cours par niveau, salle et horaire.</p>
                </div>
                <button
                    onClick={async () => { resetForm(); await fetchData(); setShowModal(true); }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#0a192f] text-white rounded-xl hover:bg-blue-950 shadow-sm transition"
                >
                    <FaPlus size={13} /> Ajouter un créneau
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Cours</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Professeur</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Niveau</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Salle</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Jour</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Horaire</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {edt.map(e => {
                            const jourFr = JOURS.find(j => j.enumName === e.jour)?.label || e.jour;
                            return (
                                <tr key={e.id} className="hover:bg-gray-50/60 transition-colors">
                                    <td className="p-4 font-medium text-gray-900">{e.cours}</td>
                                    <td className="p-4 text-gray-600">
                                        <span className="inline-flex items-center gap-1.5">
                                            <FaUserTie className="text-gray-400" size={12} />
                                            {e.professeur}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">
                                            <FaLayerGroup size={10} />
                                            {e.mention} {e.niveau}
                                        </span>
                                    </td>
                                    <td className="p-4 text-gray-600">
                                        <span className="inline-flex items-center gap-1.5">
                                            <FaDoorOpen className="text-gray-400" size={12} />
                                            {e.salle}
                                        </span>
                                    </td>
                                    <td className="p-4 text-gray-700 font-medium">{jourFr}</td>
                                    <td className="p-4 text-gray-600">
                                        <span className="inline-flex items-center gap-1.5">
                                            <FaClock className="text-gray-400" size={12} />
                                            {e.heureDebut} - {e.heureFin}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex justify-center gap-3 text-gray-400">
                                            <button onClick={() => handleEdit(e)} className="hover:text-blue-600 transition"><FaEdit /></button>
                                            <button onClick={() => handleDelete(e.id)} className="hover:text-red-600 transition"><FaTrash /></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {edt.length === 0 && (
                            <tr>
                                <td colSpan={7} className="p-10 text-center text-gray-400">Aucun créneau enregistré.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100">
                            <h2 className="text-lg font-bold text-gray-900">
                                {editingId ? "Modifier le créneau" : "Nouveau créneau"}
                            </h2>
                            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 transition">
                                <FaTimes size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {error && (
                                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200">
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-gray-600">Niveau</label>
                                    <select
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                                        value={formData.niveauId}
                                        onChange={e => setFormData({ ...formData, niveauId: e.target.value })}
                                        required
                                    >
                                        <option value="">Choisir...</option>
                                        {niveaux.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-gray-600">Salle</label>
                                    <select
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                                        value={formData.salleId}
                                        onChange={e => setFormData({ ...formData, salleId: e.target.value })}
                                        required
                                    >
                                        <option value="">Choisir...</option>
                                        {salles.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-600">Cours</label>
                                <select
                                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                                    value={formData.coursId}
                                    onChange={e => setFormData({ ...formData, coursId: e.target.value })}
                                    required
                                >
                                    <option value="">Choisir...</option>
                                    {cours.map(c => <option key={c.id} value={c.id}>{c.intitule}</option>)}
                                </select>
                            </div>

                            {/* Professeur déduit automatiquement du cours choisi, non modifiable ici */}
                            {formData.coursId && (
                                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2 text-sm">
                                    <FaUserTie className="text-slate-400" />
                                    {coursSelectionne?.professeurNom ? (
                                        <span className="text-gray-700">
                                            Professeur : <span className="font-semibold">{coursSelectionne.professeurNom}</span>
                                        </span>
                                    ) : (
                                        <span className="text-orange-600">
                                            Aucun professeur assigné à ce cours — allez dans "Gestion des Cours" pour en attribuer un.
                                        </span>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-gray-600">Jour</label>
                                    <select
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                                        value={formData.jour}
                                        onChange={e => setFormData({ ...formData, jour: e.target.value })}
                                    >
                                        {JOURS.map(j => <option key={j.value} value={j.value}>{j.label}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-gray-600">Début</label>
                                    <input
                                        type="time"
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                                        value={formData.heureDebut}
                                        onChange={e => setFormData({ ...formData, heureDebut: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-gray-600">Fin</label>
                                    <input
                                        type="time"
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition"
                                        value={formData.heureFin}
                                        onChange={e => setFormData({ ...formData, heureFin: e.target.value })}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 bg-[#0a192f] text-white rounded-xl font-bold hover:bg-blue-950 transition shadow-sm mt-2"
                            >
                                {editingId ? "Enregistrer les modifications" : "Créer le créneau"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}