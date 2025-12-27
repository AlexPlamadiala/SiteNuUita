// server/routes/userRoutes.js
// Rutele pentru utilizatori

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Toate rutele necesită autentificare
router.use(isAuthenticated);

// Validare pentru actualizare profil
const updateProfileValidation = [
    body('first_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Prenumele nu poate fi gol.')
        .isLength({ max: 100 })
        .withMessage('Prenumele este prea lung.'),
    body('last_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Numele nu poate fi gol.')
        .isLength({ max: 100 })
        .withMessage('Numele este prea lung.'),
    body('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Numărul de telefon nu este valid.')
];

// Rute
router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidation, userController.updateProfile);
router.get('/dashboard', userController.getDashboard);
router.get('/limits', userController.checkLimits);
router.delete('/account', userController.deleteAccount);

module.exports = router;
