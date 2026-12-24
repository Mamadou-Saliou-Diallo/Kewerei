
import { obtenirHeaders } from './authService';

const API_URL = 'https://kewereb.onrender.com/api/membres';

// Récupérer tous les membres
export async function getMembres() {
    const response = await fetch(API_URL, {
        headers: obtenirHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Impossible de récupérer les membres.'
        );
    }

    return data;
}

// Ajouter un membre
export async function ajouterMembre(membre) {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: obtenirHeaders(),
        body: JSON.stringify({
            nom_complet: membre.nom_complet,
            telephone: membre.telephone,
            adresse: membre.adresse,
            pays_id: membre.pays_id || null
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Impossible d’ajouter le membre.'
        );
    }

    return data;
}

// Modifier un membre
export async function modifierMembre(id, membre) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: obtenirHeaders(),
        body: JSON.stringify({
            nom_complet: membre.nom_complet,
            telephone: membre.telephone,
            adresse: membre.adresse,
            pays_id: membre.pays_id || null
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Impossible de modifier le membre.'
        );
    }

    return data;
}
