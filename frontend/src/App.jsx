
import { useState } from 'react';

import Membres from './pages/Membres';
import Cotisations from './pages/Cotisations';
import Pays from './pages/Pays';
import Rapports from './pages/Rapports';
import GestionUtilisateurs from './pages/GestionUtilisateurs';

import {
    connecterUtilisateur,
    obtenirToken,
    obtenirUtilisateur,
    deconnecterUtilisateur
} from './services/authService';

import './App.css';

function App() {
    const [utilisateur, setUtilisateur] = useState(() => {
        return obtenirToken() ? obtenirUtilisateur() : null;
    });

    const [pageActive, setPageActive] = useState('dashboard');
    const [email, setEmail] = useState('');
    const [motDePasse, setMotDePasse] = useState('');
    const [erreur, setErreur] = useState('');
    const [chargement, setChargement] = useState(false);

    const estAdmin = utilisateur?.role === 'admin';

    const initiales = utilisateur?.nom_complet
        ? utilisateur.nom_complet
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(mot => mot.charAt(0).toUpperCase())
            .join('')
        : 'KW';

    // Navigation protégée
    const afficherPage = (page) => {
        const pagesAdmin = ['pays', 'utilisateurs'];

        if (pagesAdmin.includes(page) && !estAdmin) {
            setPageActive('dashboard');
            return;
        }

        setPageActive(page);
    };

    const gererConnexion = async (e) => {
        e.preventDefault();

        setErreur('');
        setChargement(true);

        try {
            const resultat = await connecterUtilisateur(
                email.trim(),
                motDePasse
            );

            setUtilisateur(resultat.utilisateur);
            setPageActive('dashboard');
            setEmail('');
            setMotDePasse('');
        } catch (error) {
            setErreur(error.message || 'Identifiants incorrects.');
        } finally {
            setChargement(false);
        }
    };

    const gererDeconnexion = () => {
        deconnecterUtilisateur();
        setUtilisateur(null);
        setPageActive('dashboard');
        setErreur('');
    };

    // ÉCRAN DE CONNEXION
    if (!utilisateur) {
        return (
            <div className="login-page">
                <div className="login-card">

                    <div className="login-brand">
                        <div className="brand-icon">K</div>
                        <div>
                            <h1>KÉWÉRÉ</h1>
                            <span>Gestion des cotisations</span>
                        </div>
                    </div>

                    <div className="login-heading">
                        <h2>Bienvenue</h2>
                        <p>Connectez-vous à votre espace KÉWÉRÉ.</p>
                    </div>

                    <form onSubmit={gererConnexion}>
                        <div className="login-field">
                            <label htmlFor="email">Adresse e-mail</label>
                            <input
                                id="email"
                                type="email"
                                placeholder="Votre adresse e-mail"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="username"
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="motDePasse">Mot de passe</label>
                            <input
                                id="motDePasse"
                                type="password"
                                placeholder="Votre mot de passe"
                                value={motDePasse}
                                onChange={(e) => setMotDePasse(e.target.value)}
                                required
                                autoComplete="current-password"
                            />
                        </div>

                        {erreur && (
                            <div className="login-error" role="alert">
                                {erreur}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={chargement}
                        >
                            {chargement
                                ? 'Connexion en cours...'
                                : 'Se connecter'}
                        </button>
                    </form>

                    <p className="login-footer">
                        KÉWÉRÉ © 2026 - Espace sécurisé
                    </p>
                </div>
            </div>
        );
    }

    const titres = {
        dashboard: 'Tableau de bord',
        membres: 'Membres',
        cotisations: 'Cotisations',
        pays: 'Pays',
        rapports: 'Rapports',
        utilisateurs: 'Gestion des utilisateurs'
    };

    const descriptions = {
        dashboard: 'Bienvenue dans votre espace de gestion.',
        membres: 'Consultation des membres de l’association KÉWÉRÉ.',
        cotisations: 'Suivi des cotisations de l’association KÉWÉRÉ.',
        pays: 'Gestion des pays de l’association KÉWÉRÉ.',
        rapports: 'Consultez les rapports de l’association KÉWÉRÉ.',
        utilisateurs: 'Création et gestion des comptes des membres.'
    };

    return (
        <div className="app-container">

            {/* BARRE LATERALE */}
            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-icon">K</div>
                    <div>
                        <h2>KÉWÉRÉ</h2>
                        <span>Gestion des cotisations</span>
                    </div>
                </div>

                <p className="menu-label">MENU PRINCIPAL</p>

                <nav>
                    <a
                        href="#"
                        className={pageActive === 'dashboard' ? 'active' : ''}
                        onClick={(e) => {
                            e.preventDefault();
                            afficherPage('dashboard');
                        }}
                    >
                        Tableau de bord
                    </a>

                    <a
                        href="#"
                        className={pageActive === 'membres' ? 'active' : ''}
                        onClick={(e) => {
                            e.preventDefault();
                            afficherPage('membres');
                        }}
                    >
                        Membres
                    </a>

                    <a
                        href="#"
                        className={pageActive === 'cotisations' ? 'active' : ''}
                        onClick={(e) => {
                            e.preventDefault();
                            afficherPage('cotisations');
                        }}
                    >
                        Cotisations
                    </a>

                    {estAdmin && (
                        <a
                            href="#"
                            className={pageActive === 'pays' ? 'active' : ''}
                            onClick={(e) => {
                                e.preventDefault();
                                afficherPage('pays');
                            }}
                        >
                            Pays
                        </a>
                    )}

                    <a
                        href="#"
                        className={pageActive === 'rapports' ? 'active' : ''}
                        onClick={(e) => {
                            e.preventDefault();
                            afficherPage('rapports');
                        }}
                    >
                        Rapports
                    </a>

                    {estAdmin && (
                        <a
                            href="#"
                            className={
                                pageActive === 'utilisateurs' ? 'active' : ''
                            }
                            onClick={(e) => {
                                e.preventDefault();
                                afficherPage('utilisateurs');
                            }}
                        >
                            Gestion des utilisateurs
                        </a>
                    )}
                </nav>

                <div className="sidebar-bottom">

                    <div className="admin-profile">
                        <div className="avatar">{initiales}</div>
                        <div>
                            <strong>{utilisateur.nom_complet}</strong>
                            <span>
                                {estAdmin
                                    ? 'Administrateur'
                                    : 'Membre KÉWÉRÉ'}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="logout-button"
                        onClick={gererDeconnexion}
                    >
                        Déconnexion
                    </button>

                </div>
            </aside>

            {/* CONTENU PRINCIPAL */}
            <main className="main-content">

                <header className="topbar">
                    <div>
                        <h1>{titres[pageActive]}</h1>
                        <p>{descriptions[pageActive]}</p>
                    </div>

                    <div className="top-actions">
                        <div className="avatar">{initiales}</div>
                    </div>
                </header>

                {/* TABLEAU DE BORD */}
                {pageActive === 'dashboard' && (
                    <>
                        <section className="welcome">
                            <div>
                                <span>ASSOCIATION KÉWÉRÉ</span>
                                <h2>
                                    La gestion de vos cotisations,
                                    en toute simplicité.
                                </h2>
                                <p>
                                    Suivez les membres et les contributions
                                    de votre association.
                                </p>
                            </div>

                            <div className="welcome-symbol">K</div>
                        </section>

                        <section className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-heading">
                                    Total des membres
                                </div>
                                <h2>111</h2>
                                <p>Membres enregistrés</p>
                            </div>

                            <div className="stat-card">
                                <div className="stat-heading">
                                    Montant attendu
                                </div>
                                <h2>1 332 000</h2>
                                <p>FCFA sur l'année</p>
                            </div>

                            <div className="stat-card">
                                <div className="stat-heading">
                                    Total encaissé
                                </div>
                                <h2>0</h2>
                                <p>FCFA enregistrés</p>
                            </div>

                            <div className="stat-card">
                                <div className="stat-heading">
                                    Reste à recouvrer
                                </div>
                                <h2>1 332 000</h2>
                                <p>FCFA à recouvrer</p>
                            </div>
                        </section>

                        <section className="content-grid">

                            <div className="panel">
                                <h3>Suivi des cotisations</h3>
                                <p className="muted">
                                    Vue générale de la situation annuelle
                                </p>

                                <div className="empty-chart">
                                    <p>
                                        Les statistiques des paiements
                                        apparaîtront ici.
                                    </p>
                                </div>
                            </div>

                            <div className="panel">
                                <h3>Actions rapides</h3>

                                {estAdmin && (
                                    <button
                                        className="action-button"
                                        onClick={() => afficherPage('membres')}
                                    >
                                        Ajouter un membre
                                    </button>
                                )}

                                <button
                                    className="action-button"
                                    onClick={() => afficherPage('cotisations')}
                                >
                                    Consulter les cotisations
                                </button>

                                <button
                                    className="action-button"
                                    onClick={() => afficherPage('rapports')}
                                >
                                    Consulter les rapports
                                </button>

                                {estAdmin && (
                                    <button
                                        className="action-button"
                                        onClick={() => afficherPage('utilisateurs')}
                                    >
                                        Gérer les utilisateurs
                                    </button>
                                )}
                            </div>

                        </section>

                        <footer>
                            KÉWÉRÉ © 2026 - Gestion des cotisations
                        </footer>
                    </>
                )}

                {pageActive === 'membres' && <Membres />}

                {pageActive === 'cotisations' && <Cotisations />}

                {pageActive === 'pays' && estAdmin && <Pays />}

                {pageActive === 'rapports' && <Rapports />}

                {pageActive === 'utilisateurs' && estAdmin && (
                    <GestionUtilisateurs />
                )}

            </main>
        </div>
    );
}

export default App;
