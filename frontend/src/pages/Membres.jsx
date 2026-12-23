import { obtenirUtilisateur } from '../services/authService';
import { useEffect, useMemo, useState } from 'react';
import {
    getMembres,
    ajouterMembre,
    modifierMembre
} from '../services/membresService';
import { getPays } from '../services/paysService';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import {
    Search,
    Users,
    UserCheck,
    UserX,
    ChevronLeft,
    ChevronRight,
    Plus,
    X,
    UserPlus,
    Pencil,
    FileDown
} from 'lucide-react';

import './Membres.css';

function Membres() {
    const utilisateur = obtenirUtilisateur();
    const estAdmin = utilisateur?.role === 'admin';
    const [membres, setMembres] = useState([]);
    const [pays, setPays] = useState([]);

    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    const [recherche, setRecherche] = useState('');
    const [statutFiltre, setStatutFiltre] = useState('tous');
    const [pageActuelle, setPageActuelle] = useState(1);

    const [formulaireOuvert, setFormulaireOuvert] = useState(false);
    const [enregistrement, setEnregistrement] = useState(false);
    const [membreEnModification, setMembreEnModification] = useState(null);

    const [nouveauMembre, setNouveauMembre] = useState({
        nom_complet: '',
        telephone: '',
        adresse: '',
        pays_id: ''
    });

    const membresParPage = 10;

    async function chargerDonnees() {
        try {
            const [donneesMembres, donneesPays] = await Promise.all([
                getMembres(),
                getPays()
            ]);

            setMembres(donneesMembres);
            setPays(donneesPays);
        } catch (error) {
            setErreur(error.message);
        } finally {
            setChargement(false);
        }
    }

    useEffect(() => {
        chargerDonnees();
    }, []);

    const membresActifs = membres.filter(
        membre => membre.statut?.toLowerCase() === 'actif'
    ).length;

    const membresInactifs = membres.filter(
        membre => membre.statut?.toLowerCase() !== 'actif'
    ).length;

    const membresFiltres = useMemo(() => {
        return membres.filter(membre => {
            const terme = recherche.toLowerCase().trim();

            const correspondRecherche =
                membre.nom_complet?.toLowerCase().includes(terme) ||
                membre.matricule?.toLowerCase().includes(terme);

            const correspondStatut =
                statutFiltre === 'tous' ||
                membre.statut?.toLowerCase() === statutFiltre;

            return correspondRecherche && correspondStatut;
        });
    }, [membres, recherche, statutFiltre]);

    const totalPages = Math.ceil(
        membresFiltres.length / membresParPage
    );

    const membresAffiches = membresFiltres.slice(
        (pageActuelle - 1) * membresParPage,
        pageActuelle * membresParPage
    );

    useEffect(() => {
        setPageActuelle(1);
    }, [recherche, statutFiltre]);

    function gererChangement(e) {
        const { name, value } = e.target;

        setNouveauMembre({
            ...nouveauMembre,
            [name]: value
        });
    }

    function ouvrirFormulaireAjout() {
        setMembreEnModification(null);

        setNouveauMembre({
            nom_complet: '',
            telephone: '',
            adresse: '',
            pays_id: ''
        });

        setErreur('');
        setMessage('');
        setFormulaireOuvert(true);
    }

    function ouvrirFormulaireModification(membre) {
        setMembreEnModification(membre);

        setNouveauMembre({
            nom_complet: membre.nom_complet || '',
            telephone: membre.telephone || '',
            adresse: membre.adresse || '',
            pays_id: membre.pays_id ? String(membre.pays_id) : ''
        });

        setErreur('');
        setMessage('');
        setFormulaireOuvert(true);
    }

    function fermerFormulaire() {
        if (enregistrement) return;

        setFormulaireOuvert(false);
        setMembreEnModification(null);
    }

    async function enregistrerMembre(e) {
        e.preventDefault();

        if (!nouveauMembre.nom_complet.trim()) {
            setErreur('Veuillez saisir le nom complet du membre.');
            return;
        }

        try {
            setEnregistrement(true);
            setErreur('');
            setMessage('');

            let resultat;

            if (membreEnModification) {
                resultat = await modifierMembre(
                    membreEnModification.id,
                    nouveauMembre
                );

                setMessage('Membre modifié avec succès.');
            } else {
                resultat = await ajouterMembre(nouveauMembre);

                setMessage(
                    `Membre ajouté avec succès. Matricule : ${resultat.membre.matricule}`
                );
            }

            setNouveauMembre({
                nom_complet: '',
                telephone: '',
                adresse: '',
                pays_id: ''
            });

            setFormulaireOuvert(false);
            setMembreEnModification(null);

            await chargerDonnees();
            setPageActuelle(1);

        } catch (error) {
            setErreur(error.message);
        } finally {
            setEnregistrement(false);
        }
    }

    // EXPORTATION DE LA LISTE COMPLETE EN PDF
    function exporterPDF() {
        if (membres.length === 0) {
            setErreur('Aucun membre à exporter.');
            return;
        }

        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const dateExport = new Date().toLocaleDateString('fr-FR');

        // En-tête vert
        doc.setFillColor(18, 60, 46);
        doc.rect(0, 0, 297, 35, 'F');

        // Nom de l'association
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(21);
        doc.text('KEWERE', 14, 15);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.text('Gestion des membres', 14, 23);

        doc.setFontSize(9);
        doc.text(`Date d'exportation : ${dateExport}`, 14, 30);

        // Informations générales
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text(
            `Liste complète des membres : ${membres.length}`,
            14,
            44
        );

        // Tableau des membres
        autoTable(doc, {
            startY: 50,

            head: [[
                'Matricule',
                'Nom complet',
                'Téléphone',
                'Pays',
                'Statut'
            ]],

            body: membres.map(membre => [
                membre.matricule || '-',
                membre.nom_complet || '-',
                membre.telephone || '-',
                membre.pays || '-',
                membre.statut || '-'
            ]),

            theme: 'grid',

            headStyles: {
                fillColor: [18, 60, 46],
                textColor: [255, 255, 255],
                fontStyle: 'bold',
                halign: 'left'
            },

            alternateRowStyles: {
                fillColor: [245, 248, 245]
            },

            styles: {
                font: 'helvetica',
                fontSize: 9,
                cellPadding: 3,
                textColor: [38, 59, 49],
                lineColor: [225, 232, 226],
                lineWidth: 0.2
            },

            margin: {
                top: 50,
                left: 14,
                right: 14,
                bottom: 15
            },

            didDrawPage: function (data) {
                const largeur = doc.internal.pageSize.getWidth();
                const hauteur = doc.internal.pageSize.getHeight();

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8);
                doc.setTextColor(120, 130, 124);

                doc.text(
                    'KÉWÉRÉ - Gestion des membres',
                    14,
                    hauteur - 7
                );

                doc.text(
                    `Page ${data.pageNumber}`,
                    largeur - 14,
                    hauteur - 7,
                    { align: 'right' }
                );
            }
        });

        doc.save('liste-membres-kewere.pdf');
    }

    if (chargement) {
        return (
            <div className="membres-message">
                Chargement des membres...
            </div>
        );
    }

    return (
        <div className="membres-page">

            <div className="membres-heading">
                <div>
                    <h2>Gestion des membres</h2>
                    <p>
                        Consultez, recherchez et gérez les membres de KÉWÉRÉ.
                    </p>
                </div>

                <div className="membres-heading-actions">

                    <button
                        type="button"
                        className="btn-exporter-membres"
                        onClick={exporterPDF}
                        disabled={membres.length === 0}
                    >
                        <FileDown size={18} />
                        Exporter PDF
                    </button>

                    {estAdmin && (
                    <button
                        type="button"
                        className="btn-ajouter-membre"
                        onClick={ouvrirFormulaireAjout}
                    >
                        <Plus size={18} />
                        Ajouter un membre
                    </button>
                )}

                </div>
            </div>

            {message && (
                <div className="membres-success">{message}</div>
            )}

            {erreur && (
                <div className="membres-error">{erreur}</div>
            )}

            {estAdmin && formulaireOuvert && (
                <section className="membre-form-section">

                    <div className="membre-form-heading">
                        <div>
                            <h3>
                                {membreEnModification ? (
                                    <Pencil size={20} />
                                ) : (
                                    <UserPlus size={20} />
                                )}

                                {membreEnModification
                                    ? 'Modifier un membre'
                                    : 'Nouveau membre'}
                            </h3>

                            <p>
                                {membreEnModification
                                    ? 'Modifiez les informations de ce membre.'
                                    : 'Renseignez les informations du nouveau membre.'}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="btn-fermer-form"
                            onClick={fermerFormulaire}
                            disabled={enregistrement}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={enregistrerMembre}>
                        <div className="membre-form-grid">

                            <div className="membre-form-group">
                                <label>Nom complet *</label>

                                <input
                                    type="text"
                                    name="nom_complet"
                                    placeholder="Ex : Amadou Diallo"
                                    value={nouveauMembre.nom_complet}
                                    onChange={gererChangement}
                                    required
                                />
                            </div>

                            <div className="membre-form-group">
                                <label>Téléphone</label>

                                <input
                                    type="text"
                                    name="telephone"
                                    placeholder="Ex : 77 000 00 00"
                                    value={nouveauMembre.telephone}
                                    onChange={gererChangement}
                                />
                            </div>

                            <div className="membre-form-group">
                                <label>Adresse</label>

                                <input
                                    type="text"
                                    name="adresse"
                                    placeholder="Adresse du membre"
                                    value={nouveauMembre.adresse}
                                    onChange={gererChangement}
                                />
                            </div>

                            <div className="membre-form-group">
                                <label>Pays</label>

                                <select
                                    name="pays_id"
                                    value={nouveauMembre.pays_id}
                                    onChange={gererChangement}
                                >
                                    <option value="">
                                        Sélectionner un pays
                                    </option>

                                    {pays.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>

                        {!membreEnModification && (
                            <div className="matricule-information">
                                Le matricule sera généré automatiquement après l'enregistrement.
                            </div>
                        )}

                        {membreEnModification && (
                            <div className="matricule-information">
                                Matricule : {membreEnModification.matricule}
                                {' '} — Il ne peut pas être modifié.
                            </div>
                        )}

                        <div className="membre-form-actions">

                            <button
                                type="button"
                                className="btn-annuler-membre"
                                onClick={fermerFormulaire}
                                disabled={enregistrement}
                            >
                                Annuler
                            </button>

                            <button
                                type="submit"
                                className="btn-enregistrer-membre"
                                disabled={enregistrement}
                            >
                                {enregistrement
                                    ? 'Enregistrement...'
                                    : membreEnModification
                                        ? 'Enregistrer les modifications'
                                        : 'Enregistrer le membre'}
                            </button>

                        </div>
                    </form>
                </section>
            )}

            <section className="membres-stats">

                <div className="membre-stat-card">
                    <div className="membre-stat-icon total">
                        <Users size={22} />
                    </div>
                    <div>
                        <span>Total des membres</span>
                        <h3>{membres.length}</h3>
                    </div>
                </div>

                <div className="membre-stat-card">
                    <div className="membre-stat-icon actif">
                        <UserCheck size={22} />
                    </div>
                    <div>
                        <span>Membres actifs</span>
                        <h3>{membresActifs}</h3>
                    </div>
                </div>

                <div className="membre-stat-card">
                    <div className="membre-stat-icon inactif">
                        <UserX size={22} />
                    </div>
                    <div>
                        <span>Membres inactifs</span>
                        <h3>{membresInactifs}</h3>
                    </div>
                </div>

            </section>

            <section className="membres-table-section">

                <div className="membres-toolbar">
                    <div>
                        <h3>Liste des membres</h3>
                        <p>{membresFiltres.length} résultat(s) trouvé(s)</p>
                    </div>

                    <div className="membres-filtres">

                        <div className="membres-search">
                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Rechercher un nom ou matricule..."
                                value={recherche}
                                onChange={e => setRecherche(e.target.value)}
                            />
                        </div>

                        <select
                            value={statutFiltre}
                            onChange={e => setStatutFiltre(e.target.value)}
                        >
                            <option value="tous">Tous les statuts</option>
                            <option value="actif">Actifs</option>
                            <option value="inactif">Inactifs</option>
                        </select>

                    </div>
                </div>

                <div className="membres-table-container">

                    <table className="membres-table">

                        <thead>
                            <tr>
                                <th>Matricule</th>
                                <th>Nom complet</th>
                                <th>Téléphone</th>
                                <th>Pays</th>
                                <th>Statut</th>
                                {estAdmin && <th>Actions</th>}
                            </tr>
                        </thead>

                        <tbody>
                            {membresAffiches.length > 0 ? (
                                membresAffiches.map(membre => (
                                    <tr key={membre.id}>

                                        <td>
                                            <span className="matricule">
                                                {membre.matricule}
                                            </span>
                                        </td>

                                        <td className="nom-membre">
                                            {membre.nom_complet}
                                        </td>

                                        <td>
                                            {membre.telephone || '-'}
                                        </td>

                                        <td>
                                            {membre.pays || '-'}
                                        </td>

                                        <td>
                                            <span
                                                className={`statut-badge ${
                                                    membre.statut?.toLowerCase() === 'actif'
                                                        ? 'badge-actif'
                                                        : 'badge-inactif'
                                                }`}
                                            >
                                                <span className="statut-point"></span>
                                                {membre.statut}
                                            </span>
                                        </td>

                                        <td>
                                            {estAdmin && (
                                        <td>
                                            <button
                                                type="button"
                                                className="btn-modifier-membre"
                                                title="Modifier ce membre"
                                                onClick={() =>
                                                    ouvrirFormulaireModification(membre)
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>
                                        </td>
                                    )}
                                        </td>

                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={estAdmin ? 6 : 5} className="aucun-resultat">
                                    </td>
                                </tr>
                            )}
                        </tbody>

                    </table>
                </div>

                <div className="membres-pagination">

                    <span>
                        Affichage de{' '}
                        {membresFiltres.length === 0
                            ? 0
                            : (pageActuelle - 1) * membresParPage + 1}
                        {' '}à{' '}
                        {Math.min(
                            pageActuelle * membresParPage,
                            membresFiltres.length
                        )}
                        {' '}sur {membresFiltres.length} membres
                    </span>

                    <div className="pagination-actions">

                        <button
                            disabled={pageActuelle <= 1}
                            onClick={() => setPageActuelle(pageActuelle - 1)}
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <span>
                            {pageActuelle} / {Math.max(totalPages, 1)}
                        </span>

                        <button
                            disabled={
                                pageActuelle >= totalPages || totalPages === 0
                            }
                            onClick={() => setPageActuelle(pageActuelle + 1)}
                        >
                            <ChevronRight size={18} />
                        </button>

                    </div>
                </div>

            </section>
        </div>
    );
}

export default Membres;
