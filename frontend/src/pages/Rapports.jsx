import './Rapports.css';
import { useEffect, useMemo, useState } from 'react';

import {
    FileText,
    Users,
    Wallet,
    CircleDollarSign,
    TrendingUp,
    CalendarDays,
    Printer,
    FileSpreadsheet,
    UserCheck,
    Globe,
    UserPlus,
    CreditCard,
    CheckCircle,
    Clock,
    AlertCircle
} from 'lucide-react';

import { getMembres } from '../services/membresService';
import { getCotisations } from '../services/cotisationsService';
import { getPaiements } from '../services/paiementsService';

function Rapports() {
    const anneeActuelle = new Date().getFullYear();

    const [annee, setAnnee] = useState(anneeActuelle);
    const [typeRapport, setTypeRapport] = useState('cotisations');

    const [membres, setMembres] = useState([]);
    const [cotisations, setCotisations] = useState([]);
    const [paiements, setPaiements] = useState([]);

    const [chargementMembres, setChargementMembres] = useState(true);
    const [chargementCotisations, setChargementCotisations] = useState(true);
    const [chargementPaiements, setChargementPaiements] = useState(true);

    const [erreurMembres, setErreurMembres] = useState('');
    const [erreurCotisations, setErreurCotisations] = useState('');
    const [erreurPaiements, setErreurPaiements] = useState('');

    const anneesDisponibles = Array.from(
        { length: 6 },
        (_, index) => anneeActuelle - index
    );

    const typesRapports = [
        {
            value: 'cotisations',
            label: 'Rapport des cotisations',
            description: 'Situation générale des cotisations de l’association.'
        },
        {
            value: 'membres',
            label: 'Rapport des membres',
            description: 'Vue générale des membres enregistrés.'
        },
        {
            value: 'paiements',
            label: 'Rapport des paiements',
            description: 'Historique et suivi des paiements effectués.'
        }
    ];

    const rapportSelectionne = typesRapports.find(
        (rapport) => rapport.value === typeRapport
    );

    // FORMATAGE DES MONTANTS
    const formaterMontant = (montant) => {
        return `${Number(montant || 0).toLocaleString('fr-FR')} FCFA`;
    };

    // FORMATAGE DES DATES
    const formaterDate = (date) => {
        if (!date) return '—';

        const valeur = String(date).split('T')[0];
        const morceaux = valeur.split('-');

        if (morceaux.length === 3) {
            return `${morceaux[2]}/${morceaux[1]}/${morceaux[0]}`;
        }

        const dateConvertie = new Date(date);

        if (isNaN(dateConvertie.getTime())) return '—';

        return dateConvertie.toLocaleDateString('fr-FR');
    };

    // EXTRAIRE L'ANNÉE SANS PROBLÈME DE FUSEAU HORAIRE
    const obtenirAnnee = (date) => {
        if (!date) return null;

        const valeur = String(date);
        const correspondance = valeur.match(/^(\d{4})/);

        if (correspondance) {
            return Number(correspondance[1]);
        }

        const dateConvertie = new Date(date);

        return isNaN(dateConvertie.getTime())
            ? null
            : dateConvertie.getFullYear();
    };

    // CHARGEMENT DES DONNÉES
    useEffect(() => {
        let actif = true;

        const chargerDonnees = async () => {
            const resultats = await Promise.allSettled([
                getMembres(),
                getCotisations(),
                getPaiements()
            ]);

            if (!actif) return;

            // MEMBRES
            if (resultats[0].status === 'fulfilled') {
                setMembres(
                    Array.isArray(resultats[0].value)
                        ? resultats[0].value
                        : []
                );
                setErreurMembres('');
            } else {
                console.error(
                    'Erreur chargement membres :',
                    resultats[0].reason
                );

                setErreurMembres(
                    resultats[0].reason?.message ||
                    'Impossible de récupérer les membres.'
                );
            }

            setChargementMembres(false);

            // COTISATIONS
            if (resultats[1].status === 'fulfilled') {
                setCotisations(
                    Array.isArray(resultats[1].value)
                        ? resultats[1].value
                        : []
                );
                setErreurCotisations('');
            } else {
                console.error(
                    'Erreur chargement cotisations :',
                    resultats[1].reason
                );

                setErreurCotisations(
                    resultats[1].reason?.message ||
                    'Impossible de récupérer les cotisations.'
                );
            }

            setChargementCotisations(false);

            // PAIEMENTS
            if (resultats[2].status === 'fulfilled') {
                setPaiements(
                    Array.isArray(resultats[2].value)
                        ? resultats[2].value
                        : []
                );
                setErreurPaiements('');
            } else {
                console.error(
                    'Erreur chargement paiements :',
                    resultats[2].reason
                );

                setErreurPaiements(
                    resultats[2].reason?.message ||
                    'Impossible de récupérer les paiements.'
                );
            }

            setChargementPaiements(false);
        };

        chargerDonnees();

        return () => {
            actif = false;
        };
    }, []);

    // FILTRAGE DES COTISATIONS PAR ANNÉE
    const cotisationsAnnee = useMemo(() => {
        return cotisations.filter(
            (cotisation) => Number(cotisation.annee) === Number(annee)
        );
    }, [cotisations, annee]);

    // FILTRAGE DES PAIEMENTS PAR DATE DE PAIEMENT
    const paiementsAnnee = useMemo(() => {
        return paiements.filter(
            (paiement) =>
                obtenirAnnee(paiement.date_paiement) === Number(annee)
        );
    }, [paiements, annee]);

    // STATISTIQUES DES MEMBRES
    const statistiquesMembres = useMemo(() => {
        const membresActifs = membres.filter((membre) => {
            const statut = String(membre.statut || '')
                .trim()
                .toLowerCase();

            return statut === 'actif' || statut === 'active';
        });

        const pays = membres.reduce((acc, membre) => {
            const nomPays = membre.pays || 'Non renseigné';

            acc[nomPays] = (acc[nomPays] || 0) + 1;

            return acc;
        }, {});

        const nouveauxMembres = membres.filter((membre) => {
            return (
                obtenirAnnee(membre.date_adhesion) === Number(annee)
            );
        });

        return {
            total: membres.length,
            actifs: membresActifs.length,
            nombrePays: Object.keys(pays).length,
            nouveaux: nouveauxMembres.length,
            pays
        };
    }, [membres, annee]);

    // STATISTIQUES DES COTISATIONS
    const statistiquesCotisations = useMemo(() => {
        const totalAttendu = cotisationsAnnee.reduce(
            (total, cotisation) =>
                total + Number(cotisation.montant_attendu || 0),
            0
        );

        const totalPaye = cotisationsAnnee.reduce(
            (total, cotisation) =>
                total + Number(cotisation.montant_paye || 0),
            0
        );

        const totalRestant = cotisationsAnnee.reduce(
            (total, cotisation) =>
                total + Number(cotisation.reste_a_payer || 0),
            0
        );

        const payees = cotisationsAnnee.filter(
            (cotisation) => cotisation.statut === 'paye'
        ).length;

        const partielles = cotisationsAnnee.filter(
            (cotisation) => cotisation.statut === 'partiel'
        ).length;

        const nonPayees = cotisationsAnnee.filter(
            (cotisation) => cotisation.statut === 'non_paye'
        ).length;

        return {
            nombre: cotisationsAnnee.length,
            totalAttendu,
            totalPaye,
            totalRestant,
            payees,
            partielles,
            nonPayees
        };
    }, [cotisationsAnnee]);

    // STATISTIQUES DES PAIEMENTS
    const statistiquesPaiements = useMemo(() => {
        const total = paiementsAnnee.reduce(
            (somme, paiement) =>
                somme + Number(paiement.montant || 0),
            0
        );

        const modes = {
            especes: { label: 'Espèces', nombre: 0, montant: 0 },
            wave: { label: 'Wave', nombre: 0, montant: 0 },
            orange_money: {
                label: 'Orange Money',
                nombre: 0,
                montant: 0
            }
        };

        paiementsAnnee.forEach((paiement) => {
            const mode = paiement.mode_paiement;
            const montant = Number(paiement.montant || 0);

            if (modes[mode]) {
                modes[mode].nombre += 1;
                modes[mode].montant += montant;
            }
        });

        return {
            nombre: paiementsAnnee.length,
            total,
            modes
        };
    }, [paiementsAnnee]);

    // LIBELLÉ DU MODE DE PAIEMENT
    const obtenirModePaiement = (mode) => {
        const modes = {
            especes: 'Espèces',
            wave: 'Wave',
            orange_money: 'Orange Money'
        };

        return modes[mode] || 'Non renseigné';
    };

    // LIBELLÉ DU STATUT DE COTISATION
    const obtenirStatut = (statut) => {
        const statuts = {
            paye: 'Payée',
            partiel: 'Partiellement payée',
            non_paye: 'Non payée'
        };

        return statuts[statut] || 'Non renseigné';
    };

    const imprimerRapport = () => {
        window.print();
    };

    return (
        <div className="rapports-page">

            {/* EN-TÊTE POUR IMPRESSION / PDF */}
            <div className="rapports-print-header">
                <div className="rapports-print-brand-text">
                    <h1>KÉWÉRÉ</h1>
                    <p>Gestion des cotisations</p>
                </div>

                <div className="rapports-print-separator" />

                <div className="rapports-print-document">
                    <h2>{rapportSelectionne.label}</h2>
                    <p>Association KÉWÉRÉ • Année {annee}</p>
                </div>
            </div>

            {/* INTRODUCTION */}
            <section className="rapports-intro-card">
                <div className="rapports-intro-icon">
                    <FileText size={30} />
                </div>

                <div className="rapports-intro-text">
                    <span className="rapports-eyebrow">
                        CENTRE DE REPORTING
                    </span>

                    <h2>Rapports et statistiques</h2>

                    <p>
                        Consultez les données et les rapports de gestion
                        de l'association KÉWÉRÉ.
                    </p>
                </div>
            </section>

            {/* FILTRES */}
            <section className="rapports-filters-card">
                <div className="rapports-filters-heading">
                    <div>
                        <h3>Paramètres du rapport</h3>
                        <p>
                            Sélectionnez une année et un type de rapport.
                        </p>
                    </div>

                    <CalendarDays size={22} />
                </div>

                <div className="rapports-filters-grid">

                    <div className="rapports-field">
                        <label htmlFor="rapport-annee">
                            Année
                        </label>

                        <select
                            id="rapport-annee"
                            value={annee}
                            onChange={(e) => setAnnee(Number(e.target.value))}
                        >
                            {anneesDisponibles.map((anneeOption) => (
                                <option
                                    key={anneeOption}
                                    value={anneeOption}
                                >
                                    {anneeOption}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="rapports-field">
                        <label htmlFor="rapport-type">
                            Type de rapport
                        </label>

                        <select
                            id="rapport-type"
                            value={typeRapport}
                            onChange={(e) => setTypeRapport(e.target.value)}
                        >
                            {typesRapports.map((rapport) => (
                                <option
                                    key={rapport.value}
                                    value={rapport.value}
                                >
                                    {rapport.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="rapports-export">
                        <button
                            type="button"
                            className="rapports-export-button"
                            onClick={imprimerRapport}
                        >
                            <Printer size={18} />
                            Imprimer / PDF
                        </button>
                    </div>

                </div>
            </section>
                        {/* =========================================
                RAPPORT DES MEMBRES
            ========================================= */}
            {typeRapport === 'membres' && (
                <>
                    <section className="rapports-stats-grid">

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-green">
                                <Users size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Total des membres</span>
                                <h3>
                                    {chargementMembres
                                        ? '...'
                                        : statistiquesMembres.total}
                                </h3>
                                <p>Membres enregistrés</p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-blue">
                                <UserCheck size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Membres actifs</span>
                                <h3>
                                    {chargementMembres
                                        ? '...'
                                        : statistiquesMembres.actifs}
                                </h3>
                                <p>Statut actif</p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-gold">
                                <Globe size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Pays représentés</span>
                                <h3>
                                    {chargementMembres
                                        ? '...'
                                        : statistiquesMembres.nombrePays}
                                </h3>
                                <p>Répartition géographique</p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-orange">
                                <UserPlus size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Nouvelles adhésions</span>
                                <h3>
                                    {chargementMembres
                                        ? '...'
                                        : statistiquesMembres.nouveaux}
                                </h3>
                                <p>Année {annee}</p>
                            </div>
                        </div>

                    </section>

                    <section className="rapports-content-card">

                        <div className="rapports-content-heading">
                            <div>
                                <h3>Liste des membres</h3>
                                <p>
                                    Ensemble des membres enregistrés dans
                                    l'association KÉWÉRÉ.
                                </p>
                            </div>

                            <span className="rapports-year-badge">
                                {annee}
                            </span>
                        </div>

                        {chargementMembres ? (
                            <div className="rapports-message">
                                Chargement des membres...
                            </div>
                        ) : erreurMembres ? (
                            <div className="rapports-message rapports-error">
                                {erreurMembres}
                            </div>
                        ) : membres.length === 0 ? (
                            <div className="rapports-empty-state">
                                <div className="rapports-empty-icon">
                                    <Users size={38} />
                                </div>

                                <h3>Aucun membre enregistré</h3>
                                <p>
                                    Aucun membre n'est actuellement disponible
                                    dans la base de données.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="rapports-country-section">
                                    <h3>Répartition des membres par pays</h3>

                                    <div className="rapports-country-grid">
                                        {Object.entries(statistiquesMembres.pays)
                                            .sort((a, b) => b[1] - a[1])
                                            .map(([pays, total]) => (
                                                <div
                                                    className="rapports-country-item"
                                                    key={pays}
                                                >
                                                    <span>{pays}</span>

                                                    <strong>
                                                        {total} membre(s)
                                                    </strong>

                                                    <div className="rapports-country-progress">
                                                        <div
                                                            style={{
                                                                width: `${
                                                                    (total / statistiquesMembres.total) * 100
                                                                }%`
                                                            }}
                                                        />
                                                    </div>

                                                    <small>
                                                        {(
                                                            (total / statistiquesMembres.total) * 100
                                                        ).toFixed(1)} %
                                                    </small>
                                                </div>
                                            ))}
                                    </div>
                                </div>

                                <div className="rapports-table-section">
                                    <div className="rapports-table-heading">
                                        <h3>
                                            Membres enregistrés ({membres.length})
                                        </h3>
                                    </div>

                                    <div className="rapports-table-wrapper">
                                        <table className="rapports-members-table">
                                            <thead>
                                                <tr>
                                                    <th>N°</th>
                                                    <th>Matricule</th>
                                                    <th>Nom complet</th>
                                                    <th>Téléphone</th>
                                                    <th>Pays</th>
                                                    <th>Date d'adhésion</th>
                                                    <th>Statut</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {membres.map((membre, index) => {
                                                    const statut = String(
                                                        membre.statut || ''
                                                    ).toLowerCase();

                                                    const estActif =
                                                        statut === 'actif' ||
                                                        statut === 'active';

                                                    return (
                                                        <tr key={membre.id}>
                                                            <td>{index + 1}</td>
                                                            <td>{membre.matricule || '—'}</td>
                                                            <td className="rapport-member-name">
                                                                {membre.nom_complet || '—'}
                                                            </td>
                                                            <td>{membre.telephone || '—'}</td>
                                                            <td>{membre.pays || '—'}</td>
                                                            <td>
                                                                {formaterDate(membre.date_adhesion)}
                                                            </td>
                                                            <td>
                                                                <span className={`rapport-status ${
                                                                    estActif
                                                                        ? 'rapport-status-active'
                                                                        : 'rapport-status-other'
                                                                }`}>
                                                                    {membre.statut || 'Non renseigné'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </>
                        )}

                    </section>
                </>
            )}

            {/* =========================================
                RAPPORT DES COTISATIONS - DESIGN MIS À JOUR
            ========================================= */}
            {typeRapport === 'cotisations' && (
                <section className="rapports-content-card cotisations-report">

                    {/* EN-TÊTE */}
                    <div className="rapports-content-heading">
                        <div>
                            <h3>Situation des cotisations</h3>
                            <p>
                                Détail des cotisations enregistrées pour
                                l'année sélectionnée.
                            </p>
                        </div>

                        <span className="rapports-year-badge">
                            {annee}
                        </span>
                    </div>

                    {chargementCotisations ? (
                        <div className="rapports-message">
                            Chargement des cotisations...
                        </div>
                    ) : erreurCotisations ? (
                        <div className="rapports-message rapports-error">
                            {erreurCotisations}
                        </div>
                    ) : (
                        <>
                            {/* CARTES DES STATUTS */}
                            <div className="cotisations-status-grid">

                                <div className="cotisations-status-card status-paid">
                                    <div className="cotisations-status-icon">
                                        <CheckCircle size={23} />
                                    </div>

                                    <div>
                                        <span>Cotisations payées</span>
                                        <h3>
                                            {statistiquesCotisations.payees}
                                        </h3>
                                        <p>Entièrement réglées</p>
                                    </div>
                                </div>

                                <div className="cotisations-status-card status-partial">
                                    <div className="cotisations-status-icon">
                                        <Clock size={23} />
                                    </div>

                                    <div>
                                        <span>Partiellement payées</span>
                                        <h3>
                                            {statistiquesCotisations.partielles}
                                        </h3>
                                        <p>Paiements incomplets</p>
                                    </div>
                                </div>

                                <div className="cotisations-status-card status-unpaid">
                                    <div className="cotisations-status-icon">
                                        <AlertCircle size={23} />
                                    </div>

                                    <div>
                                        <span>Cotisations non payées</span>
                                        <h3>
                                            {statistiquesCotisations.nonPayees}
                                        </h3>
                                        <p>En attente de paiement</p>
                                    </div>
                                </div>

                            </div>

                            {/* LISTE DES COTISATIONS */}
                            <div className="cotisations-list-section">

                                <div className="cotisations-list-heading">
                                    <div>
                                        <h3>Liste des cotisations</h3>
                                        <p>
                                            {cotisationsAnnee.length} cotisation(s)
                                            enregistrée(s) en {annee}.
                                        </p>
                                    </div>
                                </div>

                                {cotisationsAnnee.length === 0 ? (
                                    <div className="rapports-empty-state">
                                        <div className="rapports-empty-icon">
                                            <Wallet size={38} />
                                        </div>

                                        <h3>
                                            Aucune cotisation pour {annee}
                                        </h3>

                                        <p>
                                            Aucune cotisation n'a été enregistrée
                                            pour cette année.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="rapports-table-wrapper">
                                        <table className="rapports-members-table cotisations-table">

                                            <thead>
                                                <tr>
                                                    <th>N°</th>
                                                    <th>Matricule</th>
                                                    <th>Nom du membre</th>
                                                    <th>Mois</th>
                                                    <th>Montant attendu</th>
                                                    <th>Montant payé</th>
                                                    <th>Reste à payer</th>
                                                    <th>Statut</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {cotisationsAnnee.map(
                                                    (cotisation, index) => (
                                                        <tr key={cotisation.id}>
                                                            <td>{index + 1}</td>

                                                            <td>
                                                                {cotisation.matricule || '—'}
                                                            </td>

                                                            <td className="rapport-member-name">
                                                                {cotisation.nom_complet || '—'}
                                                            </td>

                                                            <td>
                                                                {cotisation.mois || '—'}
                                                            </td>

                                                            <td>
                                                                {formaterMontant(
                                                                    cotisation.montant_attendu
                                                                )}
                                                            </td>

                                                            <td className="cotisation-paid-amount">
                                                                {formaterMontant(
                                                                    cotisation.montant_paye
                                                                )}
                                                            </td>

                                                            <td>
                                                                {formaterMontant(
                                                                    cotisation.reste_a_payer
                                                                )}
                                                            </td>

                                                            <td>
                                                                <span
                                                                    className={`rapport-status ${
                                                                        cotisation.statut === 'paye'
                                                                            ? 'rapport-status-active'
                                                                            : 'rapport-status-other'
                                                                    }`}
                                                                >
                                                                    {obtenirStatut(cotisation.statut)}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>

                                        </table>
                                    </div>
                                )}

                            </div>
                        </>
                    )}

                </section>
            )}
                        {/* =========================================
                RAPPORT DES PAIEMENTS
            ========================================= */}
            {typeRapport === 'paiements' && (
                <>
                    {/* STATISTIQUES DES PAIEMENTS */}
                    <section className="rapports-stats-grid">

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-green">
                                <CreditCard size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Nombre de paiements</span>
                                <h3>
                                    {chargementPaiements
                                        ? '...'
                                        : statistiquesPaiements.nombre}
                                </h3>
                                <p>Transactions enregistrées</p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-blue">
                                <Wallet size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Total encaissé</span>
                                <h3>
                                    {chargementPaiements
                                        ? '...'
                                        : formaterMontant(statistiquesPaiements.total)}
                                </h3>
                                <p>Année {annee}</p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-gold">
                                <CircleDollarSign size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Paiements en espèces</span>
                                <h3>
                                    {chargementPaiements
                                        ? '...'
                                        : formaterMontant(
                                            statistiquesPaiements.modes.especes.montant
                                        )}
                                </h3>
                                <p>
                                    {statistiquesPaiements.modes.especes.nombre}
                                    {' '}paiement(s)
                                </p>
                            </div>
                        </div>

                        <div className="rapports-stat-card">
                            <div className="rapports-stat-icon rapports-stat-orange">
                                <TrendingUp size={22} />
                            </div>

                            <div className="rapports-stat-content">
                                <span>Paiements mobiles</span>
                                <h3>
                                    {chargementPaiements
                                        ? '...'
                                        : formaterMontant(
                                            statistiquesPaiements.modes.wave.montant +
                                            statistiquesPaiements.modes.orange_money.montant
                                        )}
                                </h3>
                                <p>
                                    Wave et Orange Money
                                </p>
                            </div>
                        </div>

                    </section>

                    {/* HISTORIQUE DES PAIEMENTS */}
                    <section className="rapports-content-card">

                        <div className="rapports-content-heading">
                            <div>
                                <h3>Historique des paiements</h3>
                                <p>
                                    Détail des paiements enregistrés pour
                                    l'année {annee}.
                                </p>
                            </div>

                            <span className="rapports-year-badge">
                                {annee}
                            </span>
                        </div>

                        {chargementPaiements ? (
                            <div className="rapports-message">
                                Chargement des paiements...
                            </div>
                        ) : erreurPaiements ? (
                            <div className="rapports-message rapports-error">
                                {erreurPaiements}
                            </div>
                        ) : (
                            <>
                                {/* RÉPARTITION PAR MODE DE PAIEMENT */}
                                <div className="rapports-country-section">
                                    <h3>Répartition par mode de paiement</h3>

                                    <div className="rapports-country-grid">
                                        {Object.entries(statistiquesPaiements.modes)
                                            .map(([mode, donnees]) => (
                                                <div
                                                    className="rapports-country-item"
                                                    key={mode}
                                                >
                                                    <span>
                                                        {obtenirModePaiement(mode)}
                                                    </span>

                                                    <strong>
                                                        {formaterMontant(donnees.montant)}
                                                    </strong>

                                                    <div className="rapports-country-progress">
                                                        <div
                                                            style={{
                                                                width: `${
                                                                    statistiquesPaiements.total > 0
                                                                        ? (donnees.montant /
                                                                            statistiquesPaiements.total) * 100
                                                                        : 0
                                                                }%`
                                                            }}
                                                        />
                                                    </div>

                                                    <small>
                                                        {donnees.nombre} paiement(s)
                                                    </small>
                                                </div>
                                            ))}
                                    </div>
                                </div>

                                {/* TABLEAU DES PAIEMENTS */}
                                <div className="rapports-table-section">

                                    <div className="rapports-table-heading">
                                        <h3>
                                            Liste des paiements ({paiementsAnnee.length})
                                        </h3>
                                    </div>

                                    {paiementsAnnee.length === 0 ? (
                                        <div className="rapports-empty-state">
                                            <div className="rapports-empty-icon">
                                                <CreditCard size={38} />
                                            </div>

                                            <h3>
                                                Aucun paiement pour {annee}
                                            </h3>

                                            <p>
                                                Aucun paiement n'a été enregistré
                                                pour cette année.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="rapports-table-wrapper">
                                            <table className="rapports-members-table">

                                                <thead>
                                                    <tr>
                                                        <th>N°</th>
                                                        <th>Date</th>
                                                        <th>Matricule</th>
                                                        <th>Nom du membre</th>
                                                        <th>Période</th>
                                                        <th>Montant</th>
                                                        <th>Mode de paiement</th>
                                                        <th>Référence</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {paiementsAnnee.map(
                                                        (paiement, index) => (
                                                            <tr key={paiement.id}>
                                                                <td>{index + 1}</td>

                                                                <td>
                                                                    {formaterDate(
                                                                        paiement.date_paiement
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    {paiement.matricule || '—'}
                                                                </td>

                                                                <td className="rapport-member-name">
                                                                    {paiement.nom_complet || '—'}
                                                                </td>

                                                                <td>
                                                                    {paiement.mois || '—'}
                                                                    {' / '}
                                                                    {paiement.annee || '—'}
                                                                </td>

                                                                <td>
                                                                    {formaterMontant(
                                                                        paiement.montant
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    {obtenirModePaiement(
                                                                        paiement.mode_paiement
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    {paiement.reference || '—'}
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>

                                            </table>
                                        </div>
                                    )}

                                </div>
                            </>
                        )}

                    </section>
                </>
            )}

        </div>
    );
}

export default Rapports;