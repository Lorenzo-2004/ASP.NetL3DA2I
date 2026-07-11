import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Correspondance entre la valeur envoyée au backend (int, castée en DayOfWeek côté C#)
// et le nom du jour renvoyé par l'API (DayOfWeek.ToString() => "Monday", "Tuesday", ...)
const JOURS = [
    { value: '1', label: 'Lundi', enumName: 'Monday' },
    { value: '2', label: 'Mardi', enumName: 'Tuesday' },
    { value: '3', label: 'Mercredi', enumName: 'Wednesday' },
    { value: '4', label: 'Jeudi', enumName: 'Thursday' },
    { value: '5', label: 'Vendredi', enumName: 'Friday' },
];

const emptyForm = {
    niveauId: '', coursId: '', professeurId: '', salleId: '',
    jour: '1', heureDebut: '08:00', heureFin: '10:00'
};

export default function GestionEDT() {
    const [edt, setEdt] = useState([]);
    const [niveaux, setNiveaux] = useState([]);
    const [cours, setCours] = useState([]);
    const [profs, setProfs] = useState([]);
    const [salles, setSalles] = useState([]);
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
            const [resEdt, resNiveaux, resCours, resProfs, resSalles] = await Promise.all([
                axios.get('/api/emploidutemps', config),
                axios.get('/api/niveaux', config),
                axios.get('/api/cours/definitions', config),
                axios.get('/api/professeurs', config),
                axios.get('/api/salles', config)
            ]);

            setEdt(resEdt.data);
            setNiveaux(resNiveaux.data);
            setCours(resCours.data);
            setProfs(resProfs.data);
            setSalles(resSalles.data);
        } catch (err) {
            console.error("Erreur chargement", err);
        }
    };

    const resetForm = () => {
        setFormData(emptyForm);
        setEditingId(null);
        setError('');
    };

    const handleEdit = (e) => {
        setEditingId(e.id);
        setError('');
        const jourEntry = JOURS.find(j => j.enumName === e.jour);
        setFormData({
            niveauId: e.niveauId ?? '',
            coursId: e.coursId ?? '',
            professeurId: e.professeurId ?? '',
            salleId: e.salleId ?? '',
            jour: jourEntry ? jourEntry.value : '1',
            heureDebut: e.heureDebut,
            heureFin: e.heureFin
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Supprimer ce créneau de l'emploi du temps ?")) return;
        try {
            await axios.delete(`/api/emploidutemps/${id}`, config);
            await fetchData();
        } catch (err) {
            const data = err.response?.data;
            alert(typeof data === 'string' ? data : data?.message || "Erreur lors de la suppression");
        }
    };

    const handleCreateOrUpdate = async (e) => {
        e.preventDefault();
        setError('');

        const payload = {
            niveauId: parseInt(formData.niveauId),
            coursId: parseInt(formData.coursId),
            professeurId: parseInt(formData.professeurId),
            salleId: parseInt(formData.salleId),
            jour: parseInt(formData.jour),
            heureDebut: formData.heureDebut,
            heureFin: formData.heureFin
        };

        if (Object.values(payload).some(v => v === '' || Number.isNaN(v))) {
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
        <div className="pt-8 pl-28 pr-8">
            <h1 className="text-2xl font-bold mb-6">Gestion de l'Emploi du Temps</h1>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {editingId && (
                <div className="mb-4 p-3 bg-blue-50 text-blue-700 text-sm rounded-lg border border-blue-200 flex justify-between items-center">
                    <span>Modification du créneau #{editingId}</span>
                    <button onClick={resetForm} className="text-xs font-semibold underline">
                        Annuler la modification
                    </button>
                </div>
            )}

            {/* Formulaire de création / modification */}
            <form onSubmit={handleCreateOrUpdate} className="grid grid-cols-4 gap-4 bg-white p-6 rounded-lg shadow mb-8">
                <select value={formData.niveauId} onChange={e => setFormData({ ...formData, niveauId: e.target.value })} className="border p-2 rounded">
                    <option value="">Niveau</option>
                    {niveaux.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
                </select>
                <select value={formData.coursId} onChange={e => setFormData({ ...formData, coursId: e.target.value })} className="border p-2 rounded">
                    <option value="">Cours</option>
                    {cours.map(c => <option key={c.id} value={c.id}>{c.intitule}</option>)}
                </select>
                <select value={formData.professeurId} onChange={e => setFormData({ ...formData, professeurId: e.target.value })} className="border p-2 rounded">
                    <option value="">Professeur</option>
                    {profs.map(p => <option key={p.id} value={p.id}>{p.nom} {p.prenom}</option>)}
                </select>
                <select value={formData.salleId} onChange={e => setFormData({ ...formData, salleId: e.target.value })} className="border p-2 rounded">
                    <option value="">Salle</option>
                    {salles.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
                <select
                    onChange={e => setFormData({ ...formData, jour: e.target.value })}
                    className="border p-2 rounded"
                    value={formData.jour}
                >
                    {JOURS.map(j => <option key={j.value} value={j.value}>{j.label}</option>)}
                </select>
                <input value={formData.heureDebut} type="time" onChange={e => setFormData({ ...formData, heureDebut: e.target.value })} className="border p-2 rounded" />
                <input value={formData.heureFin} type="time" onChange={e => setFormData({ ...formData, heureFin: e.target.value })} className="border p-2 rounded" />
                <button type="submit" className="bg-[#0a192f] text-white p-2 rounded">
                    {editingId ? "Modifier" : "Ajouter"}
                </button>
            </form>

            {/* Tableau de visualisation */}
            <table className="w-full text-left border-collapse bg-white rounded-lg shadow overflow-hidden">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 font-semibold text-gray-700">Cours</th>
                        <th className="p-4 font-semibold text-gray-700">Prof</th>
                        <th className="p-4 font-semibold text-gray-700">Salle</th>
                        <th className="p-4 font-semibold text-gray-700">Jour</th>
                        <th className="p-4 font-semibold text-gray-700">Horaire</th>
                        <th className="p-4 font-semibold text-gray-700 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {edt.map(e => {
                        const jourFr = JOURS.find(j => j.enumName === e.jour)?.label || e.jour;
                        return (
                            <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                                <td className="p-4 text-gray-800">{e.cours}</td>
                                <td className="p-4 text-gray-600">{e.professeur}</td>
                                <td className="p-4 text-gray-600">{e.salle}</td>
                                <td className="p-4 text-gray-600">{jourFr}</td>
                                <td className="p-4 text-gray-600 font-medium">{e.heureDebut} - {e.heureFin}</td>
                                <td className="p-4 flex justify-center gap-4">
                                    <button
                                        onClick={() => handleEdit(e)}
                                        className="text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        Modifier
                                    </button>
                                    <button
                                        onClick={() => handleDelete(e.id)}
                                        className="text-red-600 hover:text-red-800 font-medium"
                                    >
                                        Supprimer
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                    {edt.length === 0 && (
                        <tr>
                            <td colSpan={6} className="p-6 text-center text-gray-400">
                                Aucun créneau enregistré.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}