
const jwt = require('jsonwebtoken');

// Vérifier si l'utilisateur est connecté
function authentifier(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentification requise.'
        });
    }

    const token = header.split(' ')[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.utilisateur = decoded;

        next();
    } catch (error) {
        return res.status(401).json({
            message: 'Session invalide ou expirée.'
        });
    }
}

// Vérifier si l'utilisateur est administrateur
function autoriserAdmin(req, res, next) {
    if (
        !req.utilisateur ||
        req.utilisateur.role !== 'admin'
    ) {
        return res.status(403).json({
            message: 'Accès réservé à l’administrateur.'
        });
    }

    next();
}

module.exports = {
    authentifier,
    autoriserAdmin
};
