require('dotenv').config();

const bcrypt = require('bcryptjs');
const readline = require('readline');
const pool = require('../config/db');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function demander(question) {
    return new Promise(resolve => rl.question(question, resolve));
}

async function main() {
    try {
        const email = 'kewere097@gmail.com';
        const nom = 'Mamadou Saliou DIALLO';

        const motDePasse = await demander(
            'Choisis le mot de passe administrateur : '
        );

        if (motDePasse.length < 12) {
            throw new Error('Le mot de passe doit contenir au moins 12 caractères.');
        }

        const hash = await bcrypt.hash(motDePasse, 12);

        await pool.query(
            `INSERT INTO utilisateurs
                (membre_id, nom_complet, email, mot_de_passe, role, actif)
             VALUES (NULL, $1, $2, $3, 'admin', TRUE)
             ON CONFLICT (email)
             DO UPDATE SET
                nom_complet = EXCLUDED.nom_complet,
                mot_de_passe = EXCLUDED.mot_de_passe,
                role = 'admin',
                actif = TRUE`,
            [nom, email, hash]
        );

        console.log('Compte administrateur créé ou mis à jour avec succès.');
    } catch (error) {
        console.error('Erreur :', error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await pool.end();
    }
}

main();
