const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const {
    authentifier,
    autoriserAdmin
} = require('../middleware/auth');

// =====================================================
// GET : récupérer la liste des membres
// ADMINISTRATEUR + MEMBRE : autorisés
// =====================================================

router.get('/', authentifier, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                m.id,
                m.matricule,
                m.nom_complet,
                m.telephone,
                m.adresse,
                m.pays_id,
                p.nom AS pays,
                m.date_adhesion,
                m.statut
            FROM public.membres m
            LEFT JOIN public.pays p
                ON m.pays_id = p.id
            ORDER BY m.id ASC
        `);

        res.json(result.rows);

    } catch (error) {
        console.error(
            'Erreur récupération membres :',
            error.message
        );

        res.status(500).json({
            message: 'Erreur lors de la récupération des membres.'
        });
    }
});

// =====================================================
// POST : ajouter un membre avec matricule automatique
// ADMINISTRATEUR UNIQUEMENT
// =====================================================

router.post('/', authentifier, autoriserAdmin, async (req, res) => {
    const {
        nom_complet,
        telephone,
        adresse,
        pays_id
    } = req.body;

    if (
        typeof nom_complet !== 'string' ||
        !nom_complet.trim()
    ) {
        return res.status(400).json({
            message: 'Le nom complet du membre est obligatoire.'
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        // Verrouiller la table pour éviter les matricules identiques
        await client.query(`
            LOCK TABLE public.membres IN EXCLUSIVE MODE
        `);

        // Récupérer le plus grand numéro de matricule existant
        const dernierMatricule = await client.query(`
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(matricule FROM 5) AS INTEGER)),
                0
            ) AS dernier_numero
            FROM public.membres
            WHERE matricule ~ '^KWR-[0-9]+$'
        `);

        const prochainNumero =
            Number(
                dernierMatricule.rows[0].dernier_numero
            ) + 1;

        const matricule =
            `KWR-${String(prochainNumero).padStart(3, '0')}`;

        // Enregistrer le nouveau membre
        const result = await client.query(`
            INSERT INTO public.membres (
                matricule,
                nom_complet,
                telephone,
                adresse,
                pays_id,
                date_adhesion,
                statut
            )
            VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, 'actif')
            RETURNING *
        `, [
            matricule,
            nom_complet.trim(),
            telephone || null,
            adresse || null,
            pays_id || null
        ]);

        await client.query('COMMIT');

        res.status(201).json({
            message: 'Membre ajouté avec succès.',
            membre: result.rows[0]
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error(
                    'Erreur ROLLBACK :',
                    rollbackError.message
                );
            }
        }

        console.error(
            'Erreur ajout membre :',
            error.message
        );

        res.status(500).json({
            message: 'Erreur lors de l’ajout du membre.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

// =====================================================
// PUT : modifier les informations d'un membre
// ADMINISTRATEUR UNIQUEMENT
// =====================================================

router.put('/:id', authentifier, autoriserAdmin, async (req, res) => {
    const id = Number(req.params.id);

    const {
        nom_complet,
        telephone,
        adresse,
        pays_id
    } = req.body;

    // Vérifier l'identifiant
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: 'Identifiant du membre invalide.'
        });
    }

    // Vérifier le nom complet
    if (
        typeof nom_complet !== 'string' ||
        !nom_complet.trim()
    ) {
        return res.status(400).json({
            message: 'Le nom complet du membre est obligatoire.'
        });
    }

    try {
        const result = await pool.query(`
            UPDATE public.membres
            SET
                nom_complet = $1,
                telephone = $2,
                adresse = $3,
                pays_id = $4,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $5
            RETURNING *
        `, [
            nom_complet.trim(),
            telephone || null,
            adresse || null,
            pays_id || null,
            id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Membre introuvable.'
            });
        }

        res.json({
            message: 'Membre modifié avec succès.',
            membre: result.rows[0]
        });

    } catch (error) {
        console.error(
            'Erreur modification membre :',
            error.message
        );

        res.status(500).json({
            message: 'Erreur lors de la modification du membre.'
        });
    }
});

module.exports = router;