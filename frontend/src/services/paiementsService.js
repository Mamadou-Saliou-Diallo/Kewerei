
import { obtenirHeaders } from './authService';

const API_URL = 'https://kewereb.onrender.com/api/paiements';

// Traiter la réponse du serveur
async function traiterReponse(response) {
    const texte = await response.text();

    let resultat;

    try {
        resultat = texte ? JSON.parse(texte) : {};
    } catch {
        throw new Error('Le serveur a retourné une réponse invalide.');
    }

    if (!response.ok) {
        throw new Error(
            resultat.message || `Erreur serveur (${response.status}).`
        );
    }

    return resultat;
}

// Récupérer tous les paiements
export async function getPaiements() {
    try {
        const response = await fetch(API_URL, {
            method: 'GET',
            headers: obtenirHeaders()
        });

        const donnees = await traiterReponse(response);

        if (!Array.isArray(donnees)) {
            throw new Error(
                'Le format des données reçues pour les paiements est invalide.'
            );
        }

        return donnees;
    } catch (error) {
        console.error(
            'Erreur lors de la récupération des paiements :',
            error
        );

        throw error;
    }
}
