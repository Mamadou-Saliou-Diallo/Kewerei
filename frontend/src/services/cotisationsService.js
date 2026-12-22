
const API_URL = 'http://localhost:5000/api/cotisations';

// Traiter les réponses du serveur
async function traiterReponse(response) {
    const texte = await response.text();

    let resultat = {};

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

// Récupérer toutes les cotisations
export async function getCotisations() {
    try {
        const response = await fetch(API_URL);
        const donnees = await traiterReponse(response);

        if (!Array.isArray(donnees)) {
            throw new Error('Le format des cotisations reçu est invalide.');
        }

        return donnees;
    } catch (error) {
        console.error('Erreur récupération cotisations :', error);
        throw error;
    }
}

// Créer une cotisation
export async function creerCotisation(donnees) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(donnees)
        });

        return await traiterReponse(response);
    } catch (error) {
        console.error('Erreur création cotisation :', error);
        throw error;
    }
}

// Modifier une cotisation
export async function modifierCotisation(id, donnees) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(donnees)
        });

        return await traiterReponse(response);
    } catch (error) {
        console.error('Erreur modification cotisation :', error);
        throw error;
    }
}

// Supprimer une cotisation
export async function supprimerCotisation(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        return await traiterReponse(response);
    } catch (error) {
        console.error('Erreur suppression cotisation :', error);
        throw error;
    }
}
