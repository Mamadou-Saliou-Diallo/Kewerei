import { obtenirUtilisateur } from '../services/authService';
import './Cotisations.css';
import { useEffect, useMemo, useState } from 'react';

import {
    getCotisations,
    creerCotisation,
    modifierCotisation,
    supprimerCotisation
} from '../services/cotisationsService';

import { getMembres } from '../services/membresService';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import {
    Plus,
    Search,
    RefreshCw,
    FileDown,
    X,
    Pencil,
    Trash2,
    Save
} from 'lucide-react';

function creerFormulaireInitial() {
    return {
        membre_id: '',
        mois: new Date().getMonth() + 1,
        annee: new Date().getFullYear(),
        montant_attendu: '',
        montant_paye: '0'
    };
}

function Cotisations() {
    const utilisateur = obtenirUtilisateur();
    const estAdmin = utilisateur?.role === 'admin';
    const [cotisations, setCotisations] = useState([]);
    const [membres, setMembres] = useState([]);

    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const [recherche, setRecherche] = useState('');

    const [afficherFormulaire, setAfficherFormulaire] = useState(false);
    const [enregistrement, setEnregistrement] = useState(false);
    const [afficherConfirmation, setAfficherConfirmation] = useState(false);

    const [cotisationEnEdition, setCotisationEnEdition] = useState(null);

    const [formulaire, setFormulaire] = useState(creerFormulaireInitial);

    // Charger les données
    async function chargerDonnees() {
        try {
            setChargement(true);
            setErreur('');

            const [listeCotisations, listeMembres] = await Promise.all([
                getCotisations(),
                getMembres()
            ]);

            setCotisations(listeCotisations);
            setMembres(listeMembres);

        } catch (error) {
            setErreur(error.message);
        } finally {
            setChargement(false);
        }
    }

    useEffect(() => {
        chargerDonnees();
    }, []);

    // Recherche
    const cotisationsFiltrees = useMemo(() => {
        const terme = recherche.toLowerCase().trim();

        return cotisations.filter(cotisation =>
            cotisation.nom_complet?.toLowerCase().includes(terme) ||
            cotisation.matricule?.toLowerCase().includes(terme)
        );
    }, [cotisations, recherche]);

    // Statistiques
    const totalAttendu = cotisations.reduce(
        (total, c) => total + Number(c.montant_attendu || 0), 0
    );

    const totalPaye = cotisations.reduce(
        (total, c) => total + Number(c.montant_paye || 0), 0
    );

    const totalRestant = cotisations.reduce(
        (total, c) => total + Number(c.reste_a_payer || 0), 0
    );

    // Calcul du formulaire
    const montantAttenduForm = Number(formulaire.montant_attendu || 0);
    const montantPayeForm = Number(formulaire.montant_paye || 0);
    const resteForm = montantAttenduForm - montantPayeForm;

    let statutForm = 'Non payé';

    if (montantAttenduForm > 0 && resteForm === 0) {
        statutForm = 'Payé';
    } else if (montantPayeForm > 0 && resteForm > 0) {
        statutForm = 'Partiel';
    }

    function modifierChamp(e) {
        setFormulaire({
            ...formulaire,
            [e.target.name]: e.target.value
        });
    }

    // Ouvrir le formulaire de création
    function ouvrirCreation() {
        setCotisationEnEdition(null);
        setFormulaire(creerFormulaireInitial());
        setErreur('');
        setAfficherFormulaire(true);
    }

    // Ouvrir le formulaire de modification
    function ouvrirModification(cotisation) {
        setCotisationEnEdition(cotisation);

        setFormulaire({
            membre_id: String(cotisation.membre_id),
            mois: cotisation.mois,
            annee: cotisation.annee,
            montant_attendu: String(cotisation.montant_attendu),
            montant_paye: String(cotisation.montant_paye || 0)
        });

        setErreur('');
        setAfficherFormulaire(true);
    }

    // Fermer le formulaire
    function fermerFormulaire() {
        setAfficherFormulaire(false);
        setCotisationEnEdition(null);
        setFormulaire(creerFormulaireInitial());
    }

    // Vérifier le formulaire puis demander une confirmation avant l'enregistrement
    function demanderConfirmation(e) {
        e.preventDefault();
        setErreur('');

        if (!formulaire.membre_id) {
            setErreur('Veuillez sélectionner un membre.');
            return;
        }

        if (montantAttenduForm <= 0) {
            setErreur('Le montant attendu doit être supérieur à zéro.');
            return;
        }

        if (montantPayeForm > montantAttenduForm) {
            setErreur('Le montant attendu ne peut pas être inférieur au montant déjà payé.');
            return;
        }

        if (montantPayeForm < 0) {
            setErreur('Le montant payé ne peut pas être négatif.');
            return;
        }

        setAfficherConfirmation(true);
    }

    // Exécuter l'enregistrement uniquement après confirmation
    async function confirmerEnregistrement() {
        try {
            setEnregistrement(true);
            setErreur('');

            const donnees = {
                membre_id: Number(formulaire.membre_id),
                mois: Number(formulaire.mois),
                annee: Number(formulaire.annee),
                montant_attendu: montantAttenduForm
            };

            if (cotisationEnEdition) {
                await modifierCotisation(cotisationEnEdition.id, donnees);
            } else {
                await creerCotisation({
                    ...donnees,
                    montant_paye: montantPayeForm
                });
            }

            setAfficherConfirmation(false);
            fermerFormulaire();
            await chargerDonnees();
        } catch (error) {
            setErreur(error.message);
            setAfficherConfirmation(false);
        } finally {
            setEnregistrement(false);
        }
    }

    // Supprimer une cotisation
    async function supprimerUneCotisation(cotisation) {
        if (Number(cotisation.montant_paye) > 0) {
            setErreur(
                'Cette cotisation possède déjà des paiements. Sa suppression est interdite.'
            );
            return;
        }

        const confirmation = window.confirm(
            `Voulez-vous vraiment supprimer la cotisation de ${cotisation.nom_complet} pour ${nomMois(cotisation.mois)} ${cotisation.annee} ?`
        );

        if (!confirmation) return;

        try {
            setErreur('');

            await supprimerCotisation(cotisation.id);

            await chargerDonnees();

        } catch (error) {
            setErreur(error.message);
        }
    }

    // Formatage des montants
    function formaterMontant(montant) {
        return Number(montant || 0).toLocaleString('fr-FR') + ' FCFA';
    }

    function nomMois(numero) {
        return new Date(2000, Number(numero) - 1, 1)
            .toLocaleDateString('fr-FR', { month: 'long' });
    }

    // Préparer les données PDF
    function preparerDonneesPDF(liste) {
        return liste.map(c => [
            c.matricule || '-',
            c.nom_complet || '-',
            `${nomMois(c.mois)} ${c.annee}`,
            formaterMontant(c.montant_attendu),
            formaterMontant(c.montant_paye),
            formaterMontant(c.reste_a_payer),
            c.statut === 'paye'
                ? 'Payé'
                : c.statut === 'partiel'
                    ? 'Partiel'
                    : 'Non payé'
        ]);
    }

    // Export PDF
    function exporterPDF(type) {
        let liste = cotisations;
        let titre = 'Liste complète des cotisations';
        let nomFichier = 'cotisations-completes';

        if (type === 'paye') {
            liste = cotisations.filter(c => c.statut === 'paye');
            titre = 'Liste des cotisations payées';
            nomFichier = 'cotisations-payees';
        }

        if (type === 'non_paye') {
            liste = cotisations.filter(c => c.statut === 'non_paye');
            titre = 'Liste des cotisations non payées';
            nomFichier = 'cotisations-non-payees';
        }

        if (type === 'partiel') {
            liste = cotisations.filter(c => c.statut === 'partiel');
            titre = 'Liste des cotisations partielles';
            nomFichier = 'cotisations-partielles';
        }

        if (liste.length === 0) {
            setErreur('Aucune cotisation à exporter pour cette catégorie.');
            return;
        }

        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const largeur = doc.internal.pageSize.getWidth();

        doc.setFillColor(18, 60, 46);
        doc.rect(0, 0, largeur, 35, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('KÉWÉRÉ', 14, 15);

        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text(titre, 14, 25);

        doc.setTextColor(70, 80, 74);
        doc.setFontSize(9);

        doc.text(
            `Date d'édition : ${new Date().toLocaleDateString('fr-FR')}`,
            14,
            43
        );

        doc.text(`Nombre de cotisations : ${liste.length}`, largeur - 14, 43, {
            align: 'right'
        });

        const totalAttenduPDF = liste.reduce(
            (total, c) => total + Number(c.montant_attendu || 0), 0
        );

        const totalPayePDF = liste.reduce(
            (total, c) => total + Number(c.montant_paye || 0), 0
        );

        const totalRestePDF = liste.reduce(
            (total, c) => total + Number(c.reste_a_payer || 0), 0
        );

        autoTable(doc, {
            startY: 50,
            head: [[
                'Matricule',
                'Membre',
                'Période',
                'Attendu',
                'Payé',
                'Reste',
                'Statut'
            ]],
            body: preparerDonneesPDF(liste),
            theme: 'grid',
            styles: {
                fontSize: 8,
                cellPadding: 4,
                textColor: [50, 65, 55]
            },
            headStyles: {
                fillColor: [18, 60, 46],
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [244, 248, 244]
            },
            margin: {
                left: 14,
                right: 14
            }
        });

        const positionY = doc.lastAutoTable.finalY + 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(23, 62, 46);

        doc.text(
            `Total attendu : ${formaterMontant(totalAttenduPDF)}`,
            14,
            positionY
        );

        doc.text(
            `Total payé : ${formaterMontant(totalPayePDF)}`,
            110,
            positionY
        );

        doc.text(
            `Reste à encaisser : ${formaterMontant(totalRestePDF)}`,
            205,
            positionY
        );

        doc.save(`${nomFichier}.pdf`);
    }

    return (
        <div className="cotisations-page">
            <div className="cotisations-main-block">

            <div className="cotisations-heading">
                <div>
                    <h2>Gestion des cotisations</h2>
                    <p>Suivez les cotisations et les règlements des membres.</p>
                </div>

                <div className="cotisations-actions">
                    <button onClick={chargerDonnees}>
                        <RefreshCw size={17} />
                        Actualiser
                    </button>

                    {estAdmin && (
                <button onClick={ouvrirCreation}>
                    <Plus size={18} />
                    Nouvelle cotisation
                </button>
            )}
                </div>
            </div>

            {erreur && (
                <div className="cotisations-erreur">
                    {erreur}
                    <button onClick={() => setErreur('')} aria-label="Fermer">
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* STATISTIQUES */}
            <section className="cotisations-stats">
                <div className="cotisation-stat-card">
                    <span>Total attendu</span>
                    <h3>{formaterMontant(totalAttendu)}</h3>
                </div>

                <div className="cotisation-stat-card">
                    <span>Total encaissé</span>
                    <h3>{formaterMontant(totalPaye)}</h3>
                </div>

                <div className="cotisation-stat-card">
                    <span>Reste à encaisser</span>
                    <h3>{formaterMontant(totalRestant)}</h3>
                </div>
            </section>

            {/* FORMULAIRE */}
            {estAdmin && afficherFormulaire && (
                <section className="cotisation-form-section">
                    <h3>
                        {cotisationEnEdition
                            ? 'Modifier une cotisation'
                            : 'Créer une cotisation'}
                    </h3>

                    {cotisationEnEdition &&
                        Number(cotisationEnEdition.montant_paye) > 0 && (
                            <p className="cotisation-info-paiement">
                                Cette cotisation possède déjà des paiements.
                                Ils seront conservés. Le membre ne peut pas être changé.
                            </p>
                        )}

                    <form onSubmit={demanderConfirmation}>
                        <div className="cotisation-form-grid">

                            <div>
                                <label>Membre</label>
                                <select
                                    name="membre_id"
                                    value={formulaire.membre_id}
                                    onChange={modifierChamp}
                                    required
                                    disabled={
                                        cotisationEnEdition &&
                                        Number(cotisationEnEdition.montant_paye) > 0
                                    }
                                >
                                    <option value="">Sélectionner un membre</option>

                                    {membres.map(membre => (
                                        <option key={membre.id} value={membre.id}>
                                            {membre.matricule} - {membre.nom_complet}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label>Mois</label>
                                <select
                                    name="mois"
                                    value={formulaire.mois}
                                    onChange={modifierChamp}
                                    required
                                >
                                    {Array.from({ length: 12 }, (_, i) => (
                                        <option key={i + 1} value={i + 1}>
                                            {nomMois(i + 1)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label>Année</label>
                                <input
                                    type="number"
                                    name="annee"
                                    min="2020"
                                    value={formulaire.annee}
                                    onChange={modifierChamp}
                                    required
                                />
                            </div>

                            <div>
                                <label>Montant attendu (FCFA)</label>
                                <input
                                    type="number"
                                    name="montant_attendu"
                                    min="1"
                                    value={formulaire.montant_attendu}
                                    onChange={modifierChamp}
                                    required
                                />
                            </div>

                            {!cotisationEnEdition && (
                                <div>
                                    <label>Montant payé (FCFA)</label>
                                    <input
                                        type="number"
                                        name="montant_paye"
                                        min="0"
                                        max={formulaire.montant_attendu || undefined}
                                        value={formulaire.montant_paye}
                                        onChange={modifierChamp}
                                        required
                                    />
                                </div>
                            )}

                            <div className="cotisation-calcul">
                                <span>
                                    {cotisationEnEdition
                                        ? 'Reste à payer après modification'
                                        : 'Reste à payer'}
                                </span>

                                <strong>
                                    {formaterMontant(
                                        Math.max(
                                            0,
                                            cotisationEnEdition
                                                ? montantAttenduForm - montantPayeForm
                                                : resteForm
                                        )
                                    )}
                                </strong>

                                <span className={`cotisation-statut ${
                                    statutForm === 'Payé'
                                        ? 'paye'
                                        : statutForm === 'Partiel'
                                            ? 'partiel'
                                            : 'non_paye'
                                }`}>
                                    {statutForm}
                                </span>
                            </div>

                        </div>

                        <div className="cotisation-form-actions">
                            <button
                                type="button"
                                onClick={fermerFormulaire}
                                disabled={enregistrement}
                            >
                                Annuler
                            </button>

                            <button
                                type="submit"
                                disabled={
                                    enregistrement ||
                                    montantAttenduForm <= 0 ||
                                    (
                                        !cotisationEnEdition &&
                                        (
                                            montantPayeForm < 0 ||
                                            montantPayeForm > montantAttenduForm
                                        )
                                    ) ||
                                    (
                                        cotisationEnEdition &&
                                        montantAttenduForm < montantPayeForm
                                    )
                                }
                            >
                                <Save size={16} />

                                {enregistrement
                                    ? 'Enregistrement...'
                                    : cotisationEnEdition
                                        ? 'Enregistrer les modifications'
                                        : 'Enregistrer'}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* EXPORT PDF */}
            <section className="cotisations-export-section">
                <div>
                    <h3>Exporter les cotisations</h3>
                    <p>Téléchargez les listes au format PDF.</p>
                </div>

                <div className="cotisations-export-actions">
                    <button onClick={() => exporterPDF('tous')}>
                        <FileDown size={16} />
                        Liste complète
                    </button>

                    <button onClick={() => exporterPDF('paye')}>
                        <FileDown size={16} />
                        Cotisations payées
                    </button>

                    <button onClick={() => exporterPDF('non_paye')}>
                        <FileDown size={16} />
                        Non payées
                    </button>

                    <button onClick={() => exporterPDF('partiel')}>
                        <FileDown size={16} />
                        Paiements partiels
                    </button>
                </div>
            </section>

            {/* TABLEAU */}
            <section className="cotisations-table-section">

                <div className="cotisations-table-heading">
                    <h3>Liste des cotisations ({cotisationsFiltrees.length})</h3>

                    <div className="cotisations-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Rechercher un membre..."
                            value={recherche}
                            onChange={e => setRecherche(e.target.value)}
                        />
                    </div>
                </div>

                {chargement ? (
                    <p>Chargement des cotisations...</p>
                ) : (
                    <div className="cotisations-table-container">
                        <table className="cotisations-table">
                            <thead>
                                <tr>
                                    <th>Matricule</th>
                                    <th>Membre</th>
                                    <th>Période</th>
                                    <th>Attendu</th>
                                    <th>Payé</th>
                                    <th>Reste</th>
                                    <th>Statut</th>
                                    {estAdmin && <th>Actions</th>}
                                </tr>
                            </thead>

                            <tbody>
                                {cotisationsFiltrees.length > 0 ? (
                                    cotisationsFiltrees.map(c => (
                                        <tr key={c.id}>
                                            <td>{c.matricule}</td>

                                            <td>{c.nom_complet}</td>

                                            <td>
                                                {nomMois(c.mois)} {c.annee}
                                            </td>

                                            <td>
                                                {formaterMontant(c.montant_attendu)}
                                            </td>

                                            <td>
                                                {formaterMontant(c.montant_paye)}
                                            </td>

                                            <td>
                                                {formaterMontant(c.reste_a_payer)}
                                            </td>

                                            <td>
                                                <span className={`cotisation-statut ${c.statut}`}>
                                                    {c.statut === 'paye'
                                                        ? 'Payé'
                                                        : c.statut === 'partiel'
                                                            ? 'Partiel'
                                                            : 'Non payé'}
                                                </span>
                                            </td>

                                            <td>
                                                {estAdmin && (
                                 <td>
                                    <div className="cotisation-actions-table">
                                        <button
                                            type="button"
                                            className="cotisation-btn-modifier"
                                            title="Modifier"
                                            onClick={() => ouvrirModification(c)}
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            className="cotisation-btn-supprimer"
                                            title={
                                                Number(c.montant_paye) > 0
                                                    ? 'Suppression interdite : paiements existants'
                                                    : 'Supprimer'
                                            }
                                            disabled={Number(c.montant_paye) > 0}
                                            onClick={() => supprimerUneCotisation(c)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={estAdmin ? 8 : 7}>
                                            Aucune cotisation trouvée.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

            </section>
            </div>

            {/* CONFIRMATION AVANT ENREGISTREMENT */}
            {estAdmin && afficherConfirmation && (
                <div
                    className="cotisation-confirmation-overlay"
                    role="presentation"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !enregistrement) {
                            setAfficherConfirmation(false);
                        }
                    }}
                >
                    <section
                        className="cotisation-confirmation-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cotisation-confirmation-title"
                    >
                        <div className="cotisation-confirmation-icon">
                            <Save size={23} />
                        </div>

                        <h3 id="cotisation-confirmation-title">
                            {cotisationEnEdition
                                ? 'Confirmer la modification'
                                : 'Confirmer la cotisation'}
                        </h3>
                        <p className="cotisation-confirmation-intro">
                            {cotisationEnEdition
                                ? 'Vérifiez les nouvelles informations avant de confirmer la modification.'
                                : 'Veuillez vérifier les informations ci-dessous avant de valider cette cotisation.'}
                        </p>

                        <div className="cotisation-confirmation-details">
                            <div>
                                <span>Membre</span>
                                <strong>
                                    {membres.find(m => String(m.id) === String(formulaire.membre_id))?.nom_complet || 'Membre sélectionné'}
                                </strong>
                            </div>
                            <div>
                                <span>Matricule</span>
                                <strong>
                                    {membres.find(m => String(m.id) === String(formulaire.membre_id))?.matricule || '—'}
                                </strong>
                            </div>
                            <div>
                                <span>Période</span>
                                <strong>{nomMois(Number(formulaire.mois))} {formulaire.annee}</strong>
                            </div>
                            <div>
                                <span>Montant attendu</span>
                                <strong>{formaterMontant(montantAttenduForm)}</strong>
                            </div>
                            <div>
                                <span>{cotisationEnEdition ? 'Déjà payé' : 'Montant payé'}</span>
                                <strong>{formaterMontant(montantPayeForm)}</strong>
                            </div>
                            <div className="cotisation-confirmation-total">
                                <span>Reste à payer</span>
                                <strong>{formaterMontant(Math.max(0, montantAttenduForm - montantPayeForm))}</strong>
                            </div>
                            <div>
                                <span>Statut calculé</span>
                                <strong>{statutForm}</strong>
                            </div>
                        </div>

                        {cotisationEnEdition && Number(cotisationEnEdition.montant_paye) > 0 && (
                            <p className="cotisation-confirmation-note">
                                Les paiements déjà enregistrés seront conservés. Aucun nouveau paiement ne sera créé par cette modification.
                            </p>
                        )}

                        <div className="cotisation-confirmation-actions">
                            <button
                                type="button"
                                className="cotisation-confirmation-cancel"
                                onClick={() => setAfficherConfirmation(false)}
                                disabled={enregistrement}
                            >
                                Retourner au formulaire
                            </button>
                            <button
                                type="button"
                                className="cotisation-confirmation-submit"
                                onClick={confirmerEnregistrement}
                                disabled={enregistrement}
                            >
                                <Save size={16} />
                                {enregistrement ? 'Validation...' : 'Confirmer et enregistrer'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default Cotisations;

