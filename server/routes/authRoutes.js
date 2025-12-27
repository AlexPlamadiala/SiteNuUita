// server/routes/authRoutes.js
// Rutele pentru autentificare

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Validare pentru înregistrare
const registerValidation = [
    body('email')
        .isEmail()
        .withMessage('Adresa de email nu este validă.')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Parola trebuie să aibă cel puțin 6 caractere.'),
    body('first_name')
        .trim()
        .notEmpty()
        .withMessage('Prenumele este obligatoriu.')
        .isLength({ max: 100 })
        .withMessage('Prenumele este prea lung.'),
    body('last_name')
        .trim()
        .notEmpty()
        .withMessage('Numele este obligatoriu.')
        .isLength({ max: 100 })
        .withMessage('Numele este prea lung.'),
    body('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Numărul de telefon nu este valid.')
];

// Validare pentru login
const loginValidation = [
    body('email')
        .isEmail()
        .withMessage('Adresa de email nu este validă.')
        .normalizeEmail(),
    body('password')
        .notEmpty()
        .withMessage('Parola este obligatorie.')
];

// Validare pentru schimbare parolă
const changePasswordValidation = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Parola curentă este obligatorie.'),
    body('newPassword')
        .isLength({ min: 6 })
        .withMessage('Noua parolă trebuie să aibă cel puțin 6 caractere.')
];

// Rute publice
router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.post('/logout', authController.logout);

// Rute protejate
router.get('/me', isAuthenticated, authController.me);
router.get('/verify', isAuthenticated, authController.verifyToken);
router.post('/change-password', isAuthenticated, changePasswordValidation, authController.changePassword);

module.exports = router;
