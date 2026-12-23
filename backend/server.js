const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Importation des routes
const authRoutes = require('./routes/auth');
const membresRoutes = require('./routes/membres');
const cotisationsRoutes = require('./routes/cotisations');
const paiementsRoutes = require('./routes/paiements');
const paysRoutes = require('./routes/pays');

// Enregistrement des routes
app.use('/api/auth', authRoutes);
app.use('/api/membres', membresRoutes);
app.use('/api/cotisations', cotisationsRoutes);
app.use('/api/paiements', paiementsRoutes);
app.use('/api/pays', paysRoutes);

// Route principale
app.get('/', (req, res) => {
    res.json({
        message: 'Bienvenue sur le backend KÉWÉRÉ !',
        status: 'Serveur opérationnel'
    });
});

// Test de connexion PostgreSQL
app.get('/api/test-db', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT NOW() AS heure'
        );

        res.json({
            message: 'Connexion PostgreSQL réussie !',
            heure: result.rows[0].heure
        });
    } catch (error) {
        console.error('Erreur base de données :', error.message);

        res.status(500).json({
            message: 'Erreur de connexion à PostgreSQL.'
        });
    }
});

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(
        `Serveur KÉWÉRÉ démarré sur http://localhost:${PORT}`
    );
});
