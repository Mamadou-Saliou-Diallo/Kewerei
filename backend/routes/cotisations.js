
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const {
    authentifier,
    autoriserAdmin
} = require('../middleware/auth');


// =========================================================
// GET : récupérer toutes les cotisations
// ADMINISTRATEUR + MEMBRE CONNECTÉ
// =========================================================

router.get('/', authentifier, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                c.id,
                c.membre_id,
                m.matricule,
                m.nom_complet,
                c.mois,
                c.annee,
                c.montant_attendu,
                COALESCE(SUM(p.montant), 0) AS montant_paye,
                c.montant_attendu - COALESCE(SUM(p.montant), 0) AS reste_a_payer,
                c.statut
            FROM public.cotisations c
            JOIN public.membres m ON m.id = c.membre_id
            LEFT JOIN public.paiements p ON p.cotisation_id = c.id
            GROUP BY c.id, m.matricule, m.nom_complet
            ORDER BY c.annee DESC, c.mois DESC, m.nom_complet ASC
        `);

        res.json(result.rows);

    } catch (error) {
        console.error('Erreur récupération cotisations :', error.message);

        res.status(500).json({
            message: 'Erreur lors de la récupération des cotisations.'
        });
    }
});


// =========================================================
// POST : créer une cotisation
// ADMINISTRATEUR UNIQUEMENT
// =========================================================

router.post('/', authentifier, autoriserAdmin, async (req, res) => {
    const {
        membre_id,
        mois,
        annee,
        montant_attendu,
        montant_paye = 0
    } = req.body;

    const membreId = Number(membre_id);
    const numeroMois = Number(mois);
    const anneeCotisation = Number(annee);
    const montantAttendu = Number(montant_attendu);
    const montantPaye = Number(montant_paye);

    if (
        !Number.isInteger(membreId) || membreId <= 0 ||
        !Number.isInteger(numeroMois) || numeroMois < 1 || numeroMois > 12 ||
        !Number.isInteger(anneeCotisation) || anneeCotisation < 2020 ||
        !Number.isFinite(montantAttendu) || montantAttendu <= 0 ||
        !Number.isFinite(montantPaye) || montantPaye < 0
    ) {
        return res.status(400).json({
            message: 'Veuillez vérifier les informations de la cotisation.'
        });
    }

    if (montantPaye > montantAttendu) {
        return res.status(400).json({
            message: 'Le montant payé ne peut pas dépasser le montant attendu.'
        });
    }

    const reste = montantAttendu - montantPaye;

    let statut = 'non_paye';

    if (reste === 0) {
        statut = 'paye';
    } else if (montantPaye > 0) {
        statut = 'partiel';
    }

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        const cotisationResult = await client.query(`
            INSERT INTO public.cotisations (
                membre_id,
                mois,
                annee,
                montant_attendu,
                statut
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [
            membreId,
            numeroMois,
            anneeCotisation,
            montantAttendu,
            statut
        ]);

        const cotisation = cotisationResult.rows[0];

        if (montantPaye > 0) {
            await client.query(`
                INSERT INTO public.paiements (
                    cotisation_id,
                    montant,
                    date_paiement
                )
                VALUES ($1, $2, CURRENT_DATE)
            `, [cotisation.id, montantPaye]);
        }

        await client.query('COMMIT');

        res.status(201).json({
            message: 'Cotisation créée avec succès.',
            cotisation,
            montant_attendu: montantAttendu,
            montant_paye: montantPaye,
            reste_a_payer: reste,
            statut
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');

        console.error('Erreur création cotisation :', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Une cotisation existe déjà pour ce membre et cette période.'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Le membre indiqué n’existe pas.'
            });
        }

        res.status(500).json({
            message: 'Erreur lors de la création de la cotisation.'
        });

    } finally {
        if (client) client.release();
    }
});


// =========================================================
// PUT : modifier une cotisation
// ADMINISTRATEUR UNIQUEMENT
// =========================================================

router.put('/:id', authentifier, autoriserAdmin, async (req, res) => {
    const id = Number(req.params.id);

    const {
        membre_id,
        mois,
        annee,
        montant_attendu
    } = req.body;

    const membreId = Number(membre_id);
    const numeroMois = Number(mois);
    const anneeCotisation = Number(annee);
    const montantAttendu = Number(montant_attendu);

    if (
        !Number.isInteger(id) || id <= 0 ||
        !Number.isInteger(membreId) || membreId <= 0 ||
        !Number.isInteger(numeroMois) || numeroMois < 1 || numeroMois > 12 ||
        !Number.isInteger(anneeCotisation) || anneeCotisation < 2020 ||
        !Number.isFinite(montantAttendu) || montantAttendu <= 0
    ) {
        return res.status(400).json({
            message: 'Veuillez vérifier les informations de la cotisation.'
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        const cotisationResult = await client.query(`
            SELECT *
            FROM public.cotisations
            WHERE id = $1
            FOR UPDATE
        `, [id]);

        if (cotisationResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Cotisation introuvable.'
            });
        }

        const ancienneCotisation = cotisationResult.rows[0];

        const paiementResult = await client.query(`
            SELECT
                COUNT(*) AS nombre_paiements,
                COALESCE(SUM(montant), 0) AS total_paye
            FROM public.paiements
            WHERE cotisation_id = $1
        `, [id]);

        const nombrePaiements = Number(
            paiementResult.rows[0].nombre_paiements
        );

        const totalPaye = Number(
            paiementResult.rows[0].total_paye
        );

        if (
            nombrePaiements > 0 &&
            membreId !== Number(ancienneCotisation.membre_id)
        ) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Le membre ne peut pas être changé car cette cotisation possède déjà des paiements. Vous pouvez toutefois modifier le mois et l’année.'
            });
        }

        if (montantAttendu < totalPaye) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: `Le montant attendu ne peut pas être inférieur au total déjà payé (${totalPaye} FCFA).`
            });
        }

        const reste = montantAttendu - totalPaye;

        let statut = 'non_paye';

        if (reste === 0) {
            statut = 'paye';
        } else if (totalPaye > 0) {
            statut = 'partiel';
        }

        const resultat = await client.query(`
            UPDATE public.cotisations
            SET
                mois = $1,
                annee = $2,
                montant_attendu = $3,
                statut = $4,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $5
            RETURNING *
        `, [
            numeroMois,
            anneeCotisation,
            montantAttendu,
            statut,
            id
        ]);

        await client.query('COMMIT');

        res.json({
            message: 'Cotisation modifiée avec succès.',
            cotisation: resultat.rows[0],
            montant_paye: totalPaye,
            reste_a_payer: reste,
            statut
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');

        console.error('Erreur modification cotisation :', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Une cotisation existe déjà pour ce membre et cette période.'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Le membre indiqué n’existe pas.'
            });
        }

        res.status(500).json({
            message: 'Erreur lors de la modification de la cotisation.'
        });

    } finally {
        if (client) client.release();
    }
});


// =========================================================
// DELETE : supprimer une cotisation sans paiement
// ADMINISTRATEUR UNIQUEMENT
// =========================================================

router.delete('/:id', authentifier, autoriserAdmin, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: 'Identifiant de cotisation invalide.'
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        const cotisationResult = await client.query(`
            SELECT id
            FROM public.cotisations
            WHERE id = $1
            FOR UPDATE
        `, [id]);

        if (cotisationResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Cotisation introuvable.'
            });
        }

        const paiementResult = await client.query(`
            SELECT COUNT(*) AS nombre_paiements
            FROM public.paiements
            WHERE cotisation_id = $1
        `, [id]);

        const nombrePaiements = Number(
            paiementResult.rows[0].nombre_paiements
        );

        if (nombrePaiements > 0) {
            await client.query('ROLLBACK');

            return res.status(403).json({
                message: 'Suppression impossible : cette cotisation possède déjà un ou plusieurs paiements. Vous pouvez uniquement la modifier.'
            });
        }

        await client.query(`
            DELETE FROM public.cotisations
            WHERE id = $1
        `, [id]);

        await client.query('COMMIT');

        res.json({
            message: 'Cotisation supprimée avec succès.'
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');

        console.error('Erreur suppression cotisation :', error.message);

        res.status(500).json({
            message: 'Erreur lors de la suppression de la cotisation.'
        });

    } finally {
        if (client) client.release();
    }
});

module.exports = router;
