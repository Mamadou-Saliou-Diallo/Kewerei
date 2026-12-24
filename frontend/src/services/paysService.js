
import { obtenirHeaders } from './authService';

const API_URL = 'https://kewereb.onrender.com/api/pays';

// Récupérer la liste des pays
export const getPays = async () => {
    const response = await fetch(API_URL, {
        method: 'GET',
        headers: obtenirHeaders()
    });

    if (!response.ok) {
        throw new Error('Erreur lors de la récupération des pays.');
    }

    return response.json();
};

// Ajouter un pays
export const ajouterPays = async (nom) => {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: obtenirHeaders(),
        body: JSON.stringify({ nom })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de l’ajout du pays.');
    }

    return data;
};

// Modifier un pays
export const modifierPays = async (id, nom) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: obtenirHeaders(),
        body: JSON.stringify({ nom })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Erreur lors de la modification du pays.'
        );
    }

    return data;
};

// Supprimer un pays
export const supprimerPays = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: obtenirHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Erreur lors de la suppression du pays.'
        );
    }

    return data;
};
