import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FaPlus, FaEdit, FaTrash, FaTimes, FaUserTie, FaLayerGroup } from 'react-icons/fa';

const emptyForm = {
    intitule: '',
    description: '',
    niveauId: '',
    professeurId: ''
};

export default function GestionCours() {
    const [cours, setCours] = useState([]);
    const [profs, setProfs] = useState([]);
    const [niveaux, setNiveaux] = useState([]);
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
            const [resCours, resProfs, resNiveaux] = await Promise.all([
                axios.get('/api/cours/definitions', config),
                axios.get('/api/professeurs', config),
                axios.get('/api/niveaux', config)
            ]);
            setCours(resCours.data);
            setProfs(resProfs.data);
            setNiveaux(resNiveaux.data);
        } catch (e) { console.error("Erreur chargement:", e); }
    };

    const resetForm = () => {
        setFormData(emptyForm);
        setEditingId(null);
        setError('');
        setShowModal(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.intitule.trim() || !formData.niveauId) {
            setError("Le nom du cours et le niveau sont obligatoires.");
            return;
        }

        const payload = {
            intitule: formData.intitule,
            description: formData.description || '',
            niveauId: parseInt(formData.niveauId),
            professeurId: formData.professeurId ? parseInt(formData.professeurId) : null
        };

        try {
            if (editingId) {
                await axios.put(`/api/cours/${editingId}`, payload, config);
            } else {
                await axios.post('/api/cours', payload, config);
            }
            resetForm();
            fetchData();
        } catch (err) {
            const data = err.response?.data;
            setError(typeof data === 'string' ? data : data?.message || "Erreur lors de l'enregistrement");
        }
    };

    const handleEdit = (c) => {
        setEditingId(c.id);
        setError('');
        setFormData({
            intitule: c.intitule || '',
            description: c.description || '',
            niveauId: c.niveauId ?? '',
            professeurId: c.professeurId ?? ''
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Supprimer ce cours ?")) return;
        try {
            await axios.delete(`/api/cours/${id}`, config);
            fetchData();
        } catch (err) {
            if (err.response?.status === 404) {
                fetchData();
                return;
            }
            const data = err.response?.data;
            alert(typeof data === 'string' ? data : data?.message || "Erreur de suppression");
        }
    };

    return (
        <div className="pt-8 pl-28 pr-8 bg-gray-50 min-h-screen pb-12">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Gestion des Cours</h1>
                    <p className="text-gray-500 text-sm mt-1">Créez les matières et associez un professeur à chacune.</p>
                </div>
                <button
                    onClick={async () => { resetForm(); await fetchData(); setShowModal(true); }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#0a192f] text-white rounded-xl hover:bg-blue-950 shadow-sm transition"
                >
                    <FaPlus size={13} /> Ajouter un cours
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Cours</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Niveau</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase">Professeur</th>
                            <th className="p-4 text-xs font-bold text-gray-600 uppercase text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {cours.map((c) => (
                            <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                                <td className="p-4">
                                    <div className="font-medium text-gray-900">{c.intitule}</div>
                                    {c.description && (
                                        <div className="text-xs text-gray-400 mt-0.5 max-w-xs truncate">{c.description}</div>
                                    )}
                                </td>
                                <td className="p-4">
                                    <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">
                                        <FaLayerGroup size={10} />
                                        {c.niveauLabel || "Non défini"}
                                    </span>
                                </td>
                                <td className="p-4">
                                    {c.professeurNom ? (
                                        <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                                            <FaUserTie className="text-gray-400" size={12} />
                                            {c.professeurNom}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-orange-500 italic">Non assigné</span>
                                    )}
                                </td>
                                <td className="p-4">
                                    <div className="flex justify-center gap-3 text-gray-400">
                                        <button onClick={() => handleEdit(c)} className="hover:text-blue-600 transition"><FaEdit /></button>
                                        <button onClick={() => handleDelete(c.id)} className="hover:text-red-600 transition"><FaTrash /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {cours.length === 0 && (
                            <tr>
                                <td colSpan={4} className="p-10 text-center text-gray-400">Aucun cours enregistré.</td>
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
                                {editingId ? "Modifier le cours" : "Nouveau cours"}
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

                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-600">Nom du cours</label>
                                <input
                                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                                    placeholder="Ex : Algorithmique avancée"
                                    value={formData.intitule}
                                    onChange={e => setFormData({ ...formData, intitule: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-gray-600">Description</label>
                                <textarea
                                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none"
                                    placeholder="Brève description du contenu du cours"
                                    rows={3}
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>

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
                                    <label className="text-sm font-semibold text-gray-600">Professeur</label>
                                    <select
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition bg-white"
                                        value={formData.professeurId}
                                        onChange={e => setFormData({ ...formData, professeurId: e.target.value })}
                                    >
                                        <option value="">Non assigné</option>
                                        {profs.map(p => (
                                            <option key={p.id} value={p.id}>{p.nom} {p.prenom}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 bg-[#0a192f] text-white rounded-xl font-bold hover:bg-blue-950 transition shadow-sm mt-2"
                            >
                                {editingId ? "Enregistrer les modifications" : "Créer le cours"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}