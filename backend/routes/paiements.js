const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const {
    authentifier,
    autoriserAdmin
} = require('../middleware/auth');

// =========================================================
// GET : récupérer tous les paiements
// ADMINISTRATEUR + MEMBRE CONNECTÉ
// =========================================================

router.get('/', authentifier, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.id,
                p.cotisation_id,
                m.matricule,
                m.nom_complet,
                c.mois,
                c.annee,
                p.montant,
                p.date_paiement,
                p.mode_paiement,
                p.reference,
                p.observation
            FROM public.paiements p
            JOIN public.cotisations c
                ON c.id = p.cotisation_id
            JOIN public.membres m
                ON m.id = c.membre_id
            ORDER BY
                p.date_paiement DESC,
                p.id DESC
        `);

        res.json(result.rows);

    } catch (error) {
        console.error(
            'Erreur récupération paiements :',
            error.message
        );

        res.status(500).json({
            message: 'Erreur lors de la récupération des paiements.'
        });
    }
});

// =========================================================
// POST : enregistrer un paiement
// ADMINISTRATEUR UNIQUEMENT
// =========================================================

router.post('/', authentifier, autoriserAdmin, async (req, res) => {
    const {
        cotisation_id,
        montant,
        date_paiement,
        mode_paiement,
        reference,
        observation
    } = req.body;

    const montantNouveau = Number(montant);
    const cotisationId = Number(cotisation_id);

    // Vérification des données
    if (
        !Number.isInteger(cotisationId) ||
        cotisationId <= 0 ||
        !Number.isFinite(montantNouveau) ||
        montantNouveau <= 0
    ) {
        return res.status(400).json({
            message: 'La cotisation et un montant positif sont obligatoires.'
        });
    }

    const modesAutorises = [
        'especes',
        'wave',
        'orange_money'
    ];

    if (
        mode_paiement &&
        !modesAutorises.includes(mode_paiement)
    ) {
        return res.status(400).json({
            message: 'Mode de paiement invalide.'
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Vérifier et verrouiller la cotisation
        const cotisationResult = await client.query(`
            SELECT
                id,
                montant_attendu
            FROM public.cotisations
            WHERE id = $1
            FOR UPDATE
        `, [cotisationId]);

        if (cotisationResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Cotisation introuvable.'
            });
        }

        const cotisation = cotisationResult.rows[0];

        const montantAttendu = Number(
            cotisation.montant_attendu
        );

        // 2. Calculer le montant déjà payé
        const paiementTotalResult = await client.query(`
            SELECT
                COALESCE(SUM(montant), 0) AS montant_paye
            FROM public.paiements
            WHERE cotisation_id = $1
        `, [cotisationId]);

        const montantPaye = Number(
            paiementTotalResult.rows[0].montant_paye
        );

        const resteAvantPaiement =
            montantAttendu - montantPaye;

        // 3. Vérifier que le paiement ne dépasse pas le reste
        if (montantNouveau > resteAvantPaiement) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Ce paiement dépasse le reste à payer.',
                reste_a_payer: resteAvantPaiement
            });
        }

        // 4. Enregistrer le paiement
        const paiementResult = await client.query(`
            INSERT INTO public.paiements (
                cotisation_id,
                montant,
                date_paiement,
                mode_paiement,
                reference,
                observation
            )
            VALUES (
                $1,
                $2,
                COALESCE($3::date, CURRENT_DATE),
                $4,
                $5,
                $6
            )
            RETURNING *
        `, [
            cotisationId,
            montantNouveau,
            date_paiement || null,
            mode_paiement || null,
            reference || null,
            observation || null
        ]);

        // 5. Calculer le nouveau total
        const nouveauTotal =
            montantPaye + montantNouveau;

        const nouveauReste =
            montantAttendu - nouveauTotal;

        let statut = 'non_paye';

        if (nouveauReste === 0) {
            statut = 'paye';
        } else if (nouveauTotal > 0) {
            statut = 'partiel';
        }

        // 6. Mettre à jour le statut de la cotisation
        await client.query(`
            UPDATE public.cotisations
            SET
                statut = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `, [statut, cotisationId]);

        // 7. Valider la transaction
        await client.query('COMMIT');

        res.status(201).json({
            message: 'Paiement enregistré avec succès.',
            paiement: paiementResult.rows[0],
            montant_attendu: montantAttendu,
            montant_paye: nouveauTotal,
            reste_a_payer: nouveauReste,
            statut
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error(
            'Erreur enregistrement paiement :',
            error.message
        );

        res.status(500).json({
            message: 'Erreur lors de l’enregistrement du paiement.'
        });

    } finally {
        client.release();
    }
});

module.exports = router;