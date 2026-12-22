
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Connexion PostgreSQL établie
pool.on('connect', () => {
    console.log('Connexion PostgreSQL établie.');
});

// Gestion des erreurs PostgreSQL
pool.on('error', (err) => {
    console.error('Erreur PostgreSQL :', err.message);
});

// Fonction de vérification de la connexion
pool.query('SELECT NOW()')
    .then(() => {
        console.log('Test de connexion PostgreSQL réussi.');
    })
    .catch((err) => {
        console.error('Échec de connexion PostgreSQL :', err.message);
    });

module.exports = pool;
