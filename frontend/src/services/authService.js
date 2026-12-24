
const API_URL = 'https://kewereb.onrender.com/api/auth';


// =====================================================
// CONNEXION ADMINISTRATEUR OU MEMBRE
// =====================================================

export async function connecterUtilisateur(email, mot_de_passe) {
    const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email,
            mot_de_passe
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de la connexion.');
    }

    localStorage.setItem('kewere_token', data.token);
    localStorage.setItem(
        'kewere_utilisateur',
        JSON.stringify(data.utilisateur)
    );

    return data;
}


// =====================================================
// RÉCUPÉRER LE TOKEN
// =====================================================

export function obtenirToken() {
    return localStorage.getItem('kewere_token');
}


// =====================================================
// RÉCUPÉRER L'UTILISATEUR CONNECTÉ
// =====================================================

export function obtenirUtilisateur() {
    const utilisateur = localStorage.getItem('kewere_utilisateur');

    return utilisateur ? JSON.parse(utilisateur) : null;
}


// =====================================================
// DÉCONNEXION
// =====================================================

export function deconnecterUtilisateur() {
    localStorage.removeItem('kewere_token');
    localStorage.removeItem('kewere_utilisateur');
}


// =====================================================
// HEADERS AVEC AUTHENTIFICATION
// =====================================================

export function obtenirHeaders() {
    const token = obtenirToken();

    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
}


// =====================================================
// FONCTION GÉNÉRALE POUR LES REQUÊTES AUTHENTIFIÉES
// =====================================================

async function requeteAuthentifiee(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...obtenirHeaders(),
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || 'Une erreur est survenue.'
        );
    }

    return data;
}


// =====================================================
// RÉCUPÉRER TOUS LES UTILISATEURS
// GET /api/auth/utilisateurs
// =====================================================

export async function obtenirUtilisateurs() {
    return requeteAuthentifiee(`${API_URL}/utilisateurs`);
}


// =====================================================
// CRÉER UN COMPTE MEMBRE
// POST /api/auth/utilisateurs
// =====================================================

export async function creerCompteUtilisateur(membre_id, email) {
    return requeteAuthentifiee(`${API_URL}/utilisateurs`, {
        method: 'POST',
        body: JSON.stringify({
            membre_id,
            email
        })
    });
}


// =====================================================
// ACTIVER OU DÉSACTIVER UN COMPTE
// PATCH /api/auth/utilisateurs/:id/actif
// =====================================================

export async function modifierStatutUtilisateur(id, actif) {
    return requeteAuthentifiee(
        `${API_URL}/utilisateurs/${id}/actif`,
        {
            method: 'PATCH',
            body: JSON.stringify({ actif })
        }
    );
}


// =====================================================
// RÉINITIALISER LE MOT DE PASSE
// POST /api/auth/utilisateurs/:id/reinitialiser-mot-de-passe
// =====================================================

export async function reinitialiserMotDePasse(id) {
    return requeteAuthentifiee(
        `${API_URL}/utilisateurs/${id}/reinitialiser-mot-de-passe`,
        {
            method: 'POST'
        }
    );
}
