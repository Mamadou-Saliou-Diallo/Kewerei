const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const {
    authentifier,
    autoriserAdmin
} = require('../middleware/auth');

// GET : récupérer tous les pays
// Administrateur et membre connecté
router.get('/', authentifier, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, nom, created_at FROM public.pays ORDER BY nom ASC'
        );

        res.json(result.rows);
    } catch (error) {
        console.error('Erreur récupération pays :', error.message);
        res.status(500).json({
            message: 'Erreur lors de la récupération des pays.'
        });
    }
});

// POST : ajouter un pays
// Administrateur uniquement
router.post('/', authentifier, autoriserAdmin, async (req, res) => {
    try {
        const nom = req.body.nom?.trim();

        if (!nom) {
            return res.status(400).json({
                message: 'Le nom du pays est obligatoire.'
            });
        }

        const existe = await pool.query(
            'SELECT id FROM public.pays WHERE LOWER(nom) = LOWER($1)',
            [nom]
        );

        if (existe.rows.length > 0) {
            return res.status(409).json({
                message: 'Ce pays existe déjà.'
            });
        }

        const result = await pool.query(
            'INSERT INTO public.pays (nom) VALUES ($1) RETURNING id, nom, created_at',
            [nom]
        );

        res.status(201).json({
            message: 'Pays ajouté avec succès.',
            pays: result.rows[0]
        });
    } catch (error) {
        console.error('Erreur ajout pays :', error.message);
        res.status(500).json({
            message: 'Erreur lors de l’ajout du pays.'
        });
    }
});

// PUT : modifier un pays
// Administrateur uniquement
router.put('/:id', authentifier, autoriserAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const nom = req.body.nom?.trim();

        if (!nom) {
            return res.status(400).json({
                message: 'Le nom du pays est obligatoire.'
            });
        }

        const existe = await pool.query(
            'SELECT id FROM public.pays WHERE LOWER(nom) = LOWER($1) AND id <> $2',
            [nom, id]
        );

        if (existe.rows.length > 0) {
            return res.status(409).json({
                message: 'Un autre pays porte déjà ce nom.'
            });
        }

        const result = await pool.query(
            'UPDATE public.pays SET nom = $1 WHERE id = $2 RETURNING id, nom, created_at',
            [nom, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Pays introuvable.'
            });
        }

        res.json({
            message: 'Pays modifié avec succès.',
            pays: result.rows[0]
        });
    } catch (error) {
        console.error('Erreur modification pays :', error.message);
        res.status(500).json({
            message: 'Erreur lors de la modification du pays.'
        });
    }
});

// DELETE : supprimer un pays
// Administrateur uniquement
router.delete('/:id', authentifier, autoriserAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM public.pays WHERE id = $1 RETURNING id, nom',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Pays introuvable.'
            });
        }

        res.json({
            message: 'Pays supprimé avec succès.',
            pays: result.rows[0]
        });
    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                message: 'Impossible de supprimer ce pays : il est associé à des membres.'
            });
        }

        console.error('Erreur suppression pays :', error.message);
        res.status(500).json({
            message: 'Erreur lors de la suppression du pays.'
        });
    }
});

module.exports = router;