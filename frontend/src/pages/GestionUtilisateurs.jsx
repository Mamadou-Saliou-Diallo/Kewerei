
import { useEffect, useState } from 'react';

import {
    obtenirUtilisateurs,
    creerCompteUtilisateur,
    modifierStatutUtilisateur,
    reinitialiserMotDePasse
} from '../services/authService';

import { getMembres } from '../services/membresService';

import './GestionUtilisateurs.css';

function GestionUtilisateurs() {
    const [utilisateurs, setUtilisateurs] = useState([]);
    const [membres, setMembres] = useState([]);

    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    const [recherche, setRecherche] = useState('');

    const [modalOuvert, setModalOuvert] = useState(false);
    const [membreId, setMembreId] = useState('');
    const [email, setEmail] = useState('');

    const [operationEnCours, setOperationEnCours] = useState(false);
    const [motDePasseTemporaire, setMotDePasseTemporaire] = useState('');
    const [nomCompteTemporaire, setNomCompteTemporaire] = useState('');

    // Charger les comptes et les membres
    const chargerDonnees = async () => {
        setChargement(true);
        setErreur('');

        try {
            const [comptesData, membresData] = await Promise.all([
                obtenirUtilisateurs(),
                getMembres()
            ]);

            setUtilisateurs(Array.isArray(comptesData) ? comptesData : []);
            setMembres(Array.isArray(membresData) ? membresData : []);

        } catch (error) {
            setErreur(error.message || 'Erreur lors du chargement des données.');
        } finally {
            setChargement(false);
        }
    };

    useEffect(() => {
        chargerDonnees();
    }, []);

    // Créer un compte membre
    const gererCreation = async (e) => {
        e.preventDefault();

        if (!membreId || !email.trim()) {
            setErreur('Veuillez sélectionner un membre et renseigner son email.');
            return;
        }

        setOperationEnCours(true);
        setErreur('');
        setMessage('');

        try {
            const resultat = await creerCompteUtilisateur(
                Number(membreId),
                email.trim()
            );

            setNomCompteTemporaire(
                resultat.utilisateur.nom_complet
            );

            setMotDePasseTemporaire(
                resultat.mot_de_passe_temporaire
            );

            setModalOuvert(false);
            setMembreId('');
            setEmail('');

            await chargerDonnees();

        } catch (error) {
            setErreur(error.message);
        } finally {
            setOperationEnCours(false);
        }
    };

    // Activer ou désactiver un compte
    const gererStatut = async (utilisateur) => {
        const nouveauStatut = !utilisateur.actif;

        const confirmation = window.confirm(
            nouveauStatut
                ? `Activer le compte de ${utilisateur.nom_complet} ?`
                : `Désactiver le compte de ${utilisateur.nom_complet} ?`
        );

        if (!confirmation) return;

        setErreur('');
        setMessage('');

        try {
            await modifierStatutUtilisateur(
                utilisateur.id,
                nouveauStatut
            );

            setMessage(
                nouveauStatut
                    ? 'Compte activé avec succès.'
                    : 'Compte désactivé avec succès.'
            );

            await chargerDonnees();

        } catch (error) {
            setErreur(error.message);
        }
    };

    // Réinitialiser le mot de passe
    const gererReinitialisation = async (utilisateur) => {
        const confirmation = window.confirm(
            `Réinitialiser le mot de passe de ${utilisateur.nom_complet} ?`
        );

        if (!confirmation) return;

        setErreur('');
        setMessage('');

        try {
            const resultat = await reinitialiserMotDePasse(
                utilisateur.id
            );

            setNomCompteTemporaire(utilisateur.nom_complet);

            setMotDePasseTemporaire(
                resultat.mot_de_passe_temporaire
            );

        } catch (error) {
            setErreur(error.message);
        }
    };

    // Fermer la fenêtre du mot de passe temporaire
    const fermerMotDePasse = () => {
        setMotDePasseTemporaire('');
        setNomCompteTemporaire('');
    };

    // Recherche
    const utilisateursFiltres = utilisateurs.filter((utilisateur) => {
        const rechercheMinuscule = recherche.toLowerCase();

        return (
            utilisateur.nom_complet?.toLowerCase().includes(rechercheMinuscule) ||
            utilisateur.email?.toLowerCase().includes(rechercheMinuscule) ||
            String(utilisateur.membre_id || '').includes(rechercheMinuscule)
        );
    });

    const totalComptes = utilisateurs.length;
    const comptesActifs = utilisateurs.filter(u => u.actif).length;
    const comptesDesactives = totalComptes - comptesActifs;
    const comptesMembres = utilisateurs.filter(
        u => u.role === 'membre'
    ).length;

    const membresSansCompte = membres.filter((membre) => {
        return !utilisateurs.some(
            utilisateur => Number(utilisateur.membre_id) === Number(membre.id)
        );
    });

    if (chargement) {
        return (
            <div className="gestion-users-loading">
                Chargement des utilisateurs...
            </div>
        );
    }

    return (
        <div className="gestion-users-page">

            {/* MESSAGES */}
            {erreur && (
                <div className="gestion-users-alert error">
                    {erreur}
                    <button onClick={() => setErreur('')}>×</button>
                </div>
            )}

            {message && (
                <div className="gestion-users-alert success">
                    {message}
                    <button onClick={() => setMessage('')}>×</button>
                </div>
            )}

            {/* STATISTIQUES */}
            <section className="gestion-users-stats">

                <div className="gestion-users-stat">
                    <span>Total des comptes</span>
                    <strong>{totalComptes}</strong>
                    <small>Comptes enregistrés</small>
                </div>

                <div className="gestion-users-stat">
                    <span>Comptes actifs</span>
                    <strong>{comptesActifs}</strong>
                    <small>Accès autorisés</small>
                </div>

                <div className="gestion-users-stat">
                    <span>Comptes désactivés</span>
                    <strong>{comptesDesactives}</strong>
                    <small>Accès suspendus</small>
                </div>

                <div className="gestion-users-stat">
                    <span>Comptes membres</span>
                    <strong>{comptesMembres}</strong>
                    <small>Comptes associés aux membres</small>
                </div>

            </section>

            {/* BARRE D'ACTIONS */}
            <section className="gestion-users-toolbar">

                <div>
                    <h2>Liste des utilisateurs</h2>
                    <p>
                        Gérez les accès aux espaces KÉWÉRÉ.
                    </p>
                </div>

                <button
                    type="button"
                    className="gestion-users-add"
                    onClick={() => {
                        setErreur('');
                        setModalOuvert(true);
                    }}
                >
                    + Créer un compte
                </button>

            </section>

            {/* RECHERCHE */}
            <div className="gestion-users-search">
                <input
                    type="search"
                    placeholder="Rechercher par nom, email ou identifiant..."
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                />
            </div>

            {/* TABLEAU */}
            <section className="gestion-users-table-container">

                <div className="gestion-users-table-scroll">
                    <table className="gestion-users-table">

                        <thead>
                            <tr>
                                <th>Utilisateur</th>
                                <th>Membre ID</th>
                                <th>Email</th>
                                <th>Rôle</th>
                                <th>Statut</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {utilisateursFiltres.length > 0 ? (
                                utilisateursFiltres.map((utilisateur) => (
                                    <tr key={utilisateur.id}>

                                        <td>
                                            <strong>
                                                {utilisateur.nom_complet}
                                            </strong>
                                        </td>

                                        <td>
                                            {utilisateur.membre_id
                                                ? `#${utilisateur.membre_id}`
                                                : '—'}
                                        </td>

                                        <td>{utilisateur.email}</td>

                                        <td>
                                            <span className={`user-role ${
                                                utilisateur.role === 'admin'
                                                    ? 'admin'
                                                    : 'membre'
                                            }`}>
                                                {utilisateur.role === 'admin'
                                                    ? 'Administrateur'
                                                    : 'Membre'}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={`user-status ${
                                                utilisateur.actif
                                                    ? 'active'
                                                    : 'inactive'
                                            }`}>
                                                {utilisateur.actif
                                                    ? 'Actif'
                                                    : 'Désactivé'}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="gestion-users-actions">

                                                <button
                                                    type="button"
                                                    className="user-action-password"
                                                    onClick={() =>
                                                        gererReinitialisation(utilisateur)
                                                    }
                                                    title="Réinitialiser le mot de passe"
                                                >
                                                    Réinitialiser
                                                </button>

                                                <button
                                                    type="button"
                                                    className={
                                                        utilisateur.actif
                                                            ? 'user-action-disable'
                                                            : 'user-action-enable'
                                                    }
                                                    onClick={() =>
                                                        gererStatut(utilisateur)
                                                    }
                                                >
                                                    {utilisateur.actif
                                                        ? 'Désactiver'
                                                        : 'Activer'}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="users-empty">
                                        Aucun utilisateur trouvé.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                    </table>
                </div>

                <div className="gestion-users-table-footer">
                    {utilisateursFiltres.length} compte(s) affiché(s)
                </div>

            </section>

            {/* MODAL CRÉATION COMPTE */}
            {modalOuvert && (
                <div className="gestion-users-overlay">

                    <div className="gestion-users-modal">

                        <div className="gestion-users-modal-header">
                            <div>
                                <h2>Créer un compte membre</h2>
                                <p>
                                    Associez un compte à un membre existant.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOuvert(false)}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={gererCreation}>

                            <div className="gestion-users-form-group">
                                <label htmlFor="membre_id">
                                    Sélectionner un membre
                                </label>

                                <select
                                    id="membre_id"
                                    value={membreId}
                                    onChange={(e) => setMembreId(e.target.value)}
                                    required
                                >
                                    <option value="">
                                        Choisir un membre
                                    </option>

                                    {membresSansCompte.map((membre) => (
                                        <option
                                            key={membre.id}
                                            value={membre.id}
                                        >
                                            {membre.matricule} - {membre.nom_complet}
                                        </option>
                                    ))}
                                </select>

                                {membresSansCompte.length === 0 && (
                                    <small>
                                        Tous les membres possèdent déjà un compte.
                                    </small>
                                )}
                            </div>

                            <div className="gestion-users-form-group">
                                <label htmlFor="emailUtilisateur">
                                    Adresse email
                                </label>

                                <input
                                    id="emailUtilisateur"
                                    type="email"
                                    placeholder="exemple@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="gestion-users-info">
                                <strong>Mot de passe automatique</strong>
                                <p>
                                    Un mot de passe temporaire sécurisé sera
                                    généré automatiquement après la création
                                    du compte.
                                </p>
                            </div>

                            <div className="gestion-users-modal-actions">

                                <button
                                    type="button"
                                    className="users-cancel-button"
                                    onClick={() => setModalOuvert(false)}
                                >
                                    Annuler
                                </button>

                                <button
                                    type="submit"
                                    className="users-submit-button"
                                    disabled={operationEnCours || membresSansCompte.length === 0}
                                >
                                    {operationEnCours
                                        ? 'Création...'
                                        : 'Créer le compte'}
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

            {/* MODAL MOT DE PASSE TEMPORAIRE */}
            {motDePasseTemporaire && (
                <div className="gestion-users-overlay">

                    <div className="gestion-users-modal password-modal">

                        <div className="password-success-icon">
                            ✓
                        </div>

                        <h2>Mot de passe temporaire</h2>

                        <p>
                            Compte de <strong>{nomCompteTemporaire}</strong>
                        </p>

                        <div className="temporary-password">
                            <code>{motDePasseTemporaire}</code>

                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard.writeText(
                                        motDePasseTemporaire
                                    );
                                    setMessage('Mot de passe copié.');
                                }}
                            >
                                Copier
                            </button>
                        </div>

                        <div className="password-warning">
                            Conservez ce mot de passe et transmettez-le
                            directement au membre concerné. Il ne sera plus
                            affiché après la fermeture de cette fenêtre.
                        </div>

                        <button
                            type="button"
                            className="users-submit-button password-close"
                            onClick={fermerMotDePasse}
                        >
                            J'ai enregistré le mot de passe
                        </button>

                    </div>
                </div>
            )}

        </div>
    );
}

export default GestionUtilisateurs;