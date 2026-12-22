
const API_URL = 'http://localhost:5000/api/pays';

// Récupérer la liste des pays
export const getPays = async () => {
    const response = await fetch(API_URL);

    if (!response.ok) {
        throw new Error('Erreur lors de la récupération des pays.');
    }

    return response.json();
};

// Ajouter un pays
export const ajouterPays = async (nom) => {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nom }),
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
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nom }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de la modification du pays.');
    }

    return data;
};

// Supprimer un pays
export const supprimerPays = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de la suppression du pays.');
    }

    return data;
};
