
import { useEffect, useState } from 'react';
import {
    getPays,
    ajouterPays,
    modifierPays,
    supprimerPays,
} from '../services/paysService';
import './Pays.css';

function Pays() {
    const [pays, setPays] = useState([]);
    const [nom, setNom] = useState('');
    const [paysEnModification, setPaysEnModification] = useState(null);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    const chargerPays = async () => {
        try {
            setChargement(true);
            const data = await getPays();
            setPays(data);
            setErreur('');
        } catch (error) {
            setErreur(error.message);
        } finally {
            setChargement(false);
        }
    };

    useEffect(() => {
        chargerPays();
    }, []);

    const enregistrerPays = async (e) => {
        e.preventDefault();

        const nomNettoye = nom.trim();

        if (!nomNettoye) {
            setErreur('Le nom du pays est obligatoire.');
            return;
        }

        try {
            if (paysEnModification) {
                await modifierPays(paysEnModification.id, nomNettoye);
                setMessage('Pays modifié avec succès.');
            } else {
                await ajouterPays(nomNettoye);
                setMessage('Pays ajouté avec succès.');
            }

            setNom('');
            setPaysEnModification(null);
            setErreur('');
            await chargerPays();
        } catch (error) {
            setErreur(error.message);
            setMessage('');
        }
    };

    const preparerModification = (p) => {
        setPaysEnModification(p);
        setNom(p.nom);
        setErreur('');
        setMessage('');
    };

    const annulerModification = () => {
        setPaysEnModification(null);
        setNom('');
        setErreur('');
        setMessage('');
    };

    const handleSupprimer = async (id) => {
        const confirmation = window.confirm(
            'Voulez-vous vraiment supprimer ce pays ?'
        );

        if (!confirmation) return;

        try {
            await supprimerPays(id);
            setMessage('Pays supprimé avec succès.');
            setErreur('');
            await chargerPays();
        } catch (error) {
            setErreur(error.message);
            setMessage('');
        }
    };

    return (
        <div className="pays-page">
            <div className="pays-header">
                <div>
                    <h1>Gestion des pays</h1>
                    <p>Gérez les pays associés aux membres de KÉWÉRÉ.</p>
                </div>

                <div className="pays-total">
                    <span>Total des pays</span>
                    <strong>{pays.length}</strong>
                </div>
            </div>

            {erreur && <div className="pays-alert pays-alert-error">{erreur}</div>}
            {message && <div className="pays-alert pays-alert-success">{message}</div>}

            <div className="pays-form-card">
                <h2>
                    {paysEnModification ? 'Modifier un pays' : 'Ajouter un pays'}
                </h2>

                <form onSubmit={enregistrerPays} className="pays-form">
                    <div className="pays-form-group">
                        <label htmlFor="nom-pays">Nom du pays</label>
                        <input
                            id="nom-pays"
                            type="text"
                            placeholder="Ex : Sénégal"
                            value={nom}
                            onChange={(e) => setNom(e.target.value)}
                            required
                        />
                    </div>

                    <div className="pays-form-actions">
                        <button type="submit" className="pays-btn-primary">
                            {paysEnModification ? 'Enregistrer' : 'Ajouter'}
                        </button>

                        {paysEnModification && (
                            <button
                                type="button"
                                className="pays-btn-secondary"
                                onClick={annulerModification}
                            >
                                Annuler
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="pays-table-card">
                <div className="pays-table-header">
                    <h2>Liste des pays</h2>
                    <span>{pays.length} pays enregistrés</span>
                </div>

                {chargement ? (
                    <p className="pays-loading">Chargement des pays...</p>
                ) : pays.length === 0 ? (
                    <p className="pays-empty">Aucun pays enregistré.</p>
                ) : (
                    <div className="pays-table-wrapper">
                        <table className="pays-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nom du pays</th>
                                    <th>Date de création</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {pays.map((p) => (
                                    <tr key={p.id}>
                                        <td>{p.id}</td>
                                        <td className="pays-name">{p.nom}</td>
                                        <td>
                                            {p.created_at
                                                ? new Date(p.created_at).toLocaleDateString('fr-FR')
                                                : '-'}
                                        </td>
                                        <td>
                                            <div className="pays-actions">
                                                <button
                                                    type="button"
                                                    className="pays-btn-edit"
                                                    onClick={() => preparerModification(p)}
                                                >
                                                    Modifier
                                                </button>

                                                <button
                                                    type="button"
                                                    className="pays-btn-delete"
                                                    onClick={() => handleSupprimer(p.id)}
                                                >
                                                    Supprimer
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Pays;
