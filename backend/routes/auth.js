
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');

const {
    authentifier,
    autoriserAdmin
} = require('../middleware/auth');

const router = express.Router();


// =====================================================
// CONNEXION ADMINISTRATEUR OU MEMBRE
// POST /api/auth/login
// =====================================================

router.post('/login', async (req, res) => {
    try {
        const { email, mot_de_passe } = req.body;

        if (!email || !mot_de_passe) {
            return res.status(400).json({
                message: 'Veuillez renseigner votre email et votre mot de passe.'
            });
        }

        const result = await pool.query(
            `SELECT
                id,
                membre_id,
                nom_complet,
                email,
                mot_de_passe,
                role,
                actif
             FROM utilisateurs
             WHERE LOWER(email) = LOWER($1)`,
            [email.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'Email ou mot de passe incorrect.'
            });
        }

        const utilisateur = result.rows[0];

        if (!utilisateur.actif) {
            return res.status(403).json({
                message: 'Votre compte est désactivé.'
            });
        }

        const motDePasseValide = await bcrypt.compare(
            mot_de_passe,
            utilisateur.mot_de_passe
        );

        if (!motDePasseValide) {
            return res.status(401).json({
                message: 'Email ou mot de passe incorrect.'
            });
        }

        const token = jwt.sign(
            {
                id: utilisateur.id,
                membre_id: utilisateur.membre_id,
                role: utilisateur.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '8h'
            }
        );

        res.json({
            message: 'Connexion réussie.',
            token,
            utilisateur: {
                id: utilisateur.id,
                membre_id: utilisateur.membre_id,
                nom_complet: utilisateur.nom_complet,
                email: utilisateur.email,
                role: utilisateur.role
            }
        });

    } catch (error) {
        console.error('Erreur de connexion :', error.message);

        res.status(500).json({
            message: 'Erreur serveur lors de la connexion.'
        });
    }
});


// =====================================================
// CONSULTER TOUS LES COMPTES
// GET /api/auth/utilisateurs
// ADMIN UNIQUEMENT
// =====================================================

router.get(
    '/utilisateurs',
    authentifier,
    autoriserAdmin,
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT
                    u.id,
                    u.membre_id,
                    COALESCE(m.nom_complet, u.nom_complet) AS nom_complet,
                    u.email,
                    u.role,
                    u.actif,
                    u.created_at,
                    u.updated_at
                FROM utilisateurs u
                LEFT JOIN membres m ON m.id = u.membre_id
                ORDER BY u.id ASC
            `);

            res.json(result.rows);

        } catch (error) {
            console.error('Erreur liste utilisateurs :', error.message);

            res.status(500).json({
                message: 'Impossible de récupérer les utilisateurs.'
            });
        }
    }
);


// =====================================================
// CRÉER UN COMPTE MEMBRE
// POST /api/auth/utilisateurs
// ADMIN UNIQUEMENT
// =====================================================

router.post(
    '/utilisateurs',
    authentifier,
    autoriserAdmin,
    async (req, res) => {
        try {
            const { membre_id, email } = req.body;

            if (!membre_id || !email) {
                return res.status(400).json({
                    message: 'Veuillez sélectionner un membre et renseigner son email.'
                });
            }

            const membreId = Number(membre_id);
            const adresseEmail = String(email).trim().toLowerCase();

            if (!Number.isInteger(membreId) || membreId <= 0) {
                return res.status(400).json({
                    message: 'Identifiant du membre invalide.'
                });
            }

            const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresseEmail);

            if (!emailValide) {
                return res.status(400).json({
                    message: 'Adresse email invalide.'
                });
            }

            // Vérifier que le membre existe
            const membre = await pool.query(
                `SELECT id, nom_complet
                 FROM membres
                 WHERE id = $1`,
                [membreId]
            );

            if (membre.rows.length === 0) {
                return res.status(404).json({
                    message: 'Membre introuvable.'
                });
            }

            // Vérifier si le membre possède déjà un compte
            const compteExistant = await pool.query(
                `SELECT id
                 FROM utilisateurs
                 WHERE membre_id = $1`,
                [membreId]
            );

            if (compteExistant.rows.length > 0) {
                return res.status(409).json({
                    message: 'Ce membre possède déjà un compte utilisateur.'
                });
            }

            // Vérifier si l'email existe déjà
            const emailExistant = await pool.query(
                `SELECT id
                 FROM utilisateurs
                 WHERE LOWER(email) = LOWER($1)`,
                [adresseEmail]
            );

            if (emailExistant.rows.length > 0) {
                return res.status(409).json({
                    message: 'Cette adresse email est déjà utilisée.'
                });
            }

            // Générer un mot de passe temporaire sécurisé
            const motDePasseTemporaire =
                crypto.randomBytes(12).toString('base64url');

            const hash = await bcrypt.hash(
                motDePasseTemporaire,
                12
            );

            const nouveauCompte = await pool.query(
                `INSERT INTO utilisateurs (
                    membre_id,
                    nom_complet,
                    email,
                    mot_de_passe,
                    role,
                    actif
                )
                VALUES ($1, $2, $3, $4, 'membre', TRUE)
                RETURNING id, membre_id, nom_complet, email, role, actif`,
                [
                    membreId,
                    membre.rows[0].nom_complet,
                    adresseEmail,
                    hash
                ]
            );

            res.status(201).json({
                message: 'Compte membre créé avec succès.',
                utilisateur: nouveauCompte.rows[0],
                mot_de_passe_temporaire: motDePasseTemporaire
            });

        } catch (error) {
            console.error('Erreur création compte :', error.message);

            if (error.code === '23505') {
                return res.status(409).json({
                    message: 'Un compte existe déjà avec ce membre ou cet email.'
                });
            }

            res.status(500).json({
                message: 'Erreur lors de la création du compte.'
            });
        }
    }
);


// =====================================================
// ACTIVER OU DÉSACTIVER UN COMPTE
// PATCH /api/auth/utilisateurs/:id/actif
// ADMIN UNIQUEMENT
// =====================================================

router.patch(
    '/utilisateurs/:id/actif',
    authentifier,
    autoriserAdmin,
    async (req, res) => {
        try {
            const utilisateurId = Number(req.params.id);
            const { actif } = req.body;

            if (!Number.isInteger(utilisateurId) || utilisateurId <= 0) {
                return res.status(400).json({
                    message: 'Identifiant utilisateur invalide.'
                });
            }

            if (typeof actif !== 'boolean') {
                return res.status(400).json({
                    message: 'Le statut actif doit être vrai ou faux.'
                });
            }

            // Empêcher l'administrateur de désactiver son propre compte
            if (
                utilisateurId === Number(req.utilisateur.id) &&
                actif === false
            ) {
                return res.status(403).json({
                    message: 'Vous ne pouvez pas désactiver votre propre compte.'
                });
            }

            const compte = await pool.query(
                `SELECT id, role, actif
                 FROM utilisateurs
                 WHERE id = $1`,
                [utilisateurId]
            );

            if (compte.rows.length === 0) {
                return res.status(404).json({
                    message: 'Utilisateur introuvable.'
                });
            }

            // Ne pas désactiver le dernier administrateur actif
            if (compte.rows[0].role === 'admin' && actif === false) {
                const adminsActifs = await pool.query(`
                    SELECT COUNT(*) AS total
                    FROM utilisateurs
                    WHERE role = 'admin'
                      AND actif = TRUE
                `);

                if (Number(adminsActifs.rows[0].total) <= 1) {
                    return res.status(403).json({
                        message: 'Impossible de désactiver le dernier administrateur actif.'
                    });
                }
            }

            await pool.query(
                `UPDATE utilisateurs
                 SET actif = $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [actif, utilisateurId]
            );

            res.json({
                message: actif
                    ? 'Compte activé avec succès.'
                    : 'Compte désactivé avec succès.'
            });

        } catch (error) {
            console.error('Erreur modification statut :', error.message);

            res.status(500).json({
                message: 'Impossible de modifier le statut du compte.'
            });
        }
    }
);


// =====================================================
// RÉINITIALISER LE MOT DE PASSE
// POST /api/auth/utilisateurs/:id/reinitialiser-mot-de-passe
// ADMIN UNIQUEMENT
// =====================================================

router.post(
    '/utilisateurs/:id/reinitialiser-mot-de-passe',
    authentifier,
    autoriserAdmin,
    async (req, res) => {
        try {
            const utilisateurId = Number(req.params.id);

            if (!Number.isInteger(utilisateurId) || utilisateurId <= 0) {
                return res.status(400).json({
                    message: 'Identifiant utilisateur invalide.'
                });
            }

            const compte = await pool.query(
                `SELECT id
                 FROM utilisateurs
                 WHERE id = $1`,
                [utilisateurId]
            );

            if (compte.rows.length === 0) {
                return res.status(404).json({
                    message: 'Utilisateur introuvable.'
                });
            }

            const nouveauMotDePasse =
                crypto.randomBytes(12).toString('base64url');

            const hash = await bcrypt.hash(
                nouveauMotDePasse,
                12
            );

            await pool.query(
                `UPDATE utilisateurs
                 SET mot_de_passe = $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [hash, utilisateurId]
            );

            res.json({
                message: 'Mot de passe réinitialisé avec succès.',
                mot_de_passe_temporaire: nouveauMotDePasse
            });

        } catch (error) {
            console.error('Erreur réinitialisation :', error.message);

            res.status(500).json({
                message: 'Impossible de réinitialiser le mot de passe.'
            });
        }
    }
);


module.exports = router;
