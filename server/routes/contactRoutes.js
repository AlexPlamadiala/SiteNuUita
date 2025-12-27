// server/routes/contactRoutes.js
// Rutele pentru contacte

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const contactController = require('../controllers/contactController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Toate rutele necesită autentificare
router.use(isAuthenticated);

// Validare pentru creare/actualizare contact
const contactValidation = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Numele este obligatoriu.')
        .isLength({ max: 200 })
        .withMessage('Numele este prea lung.'),
    body('email')
        .optional({ nullable: true, checkFalsy: true })
        .isEmail()
        .withMessage('Adresa de email nu este validă.')
        .normalizeEmail(),
    body('phone')
        .optional({ nullable: true, checkFalsy: true })
        .isLength({ max: 20 })
        .withMessage('Numărul de telefon este prea lung.'),
    body('relationship')
        .optional()
        .isLength({ max: 100 })
        .withMessage('Relația este prea lungă.'),
    body('notes')
        .optional()
        .isLength({ max: 1000 })
        .withMessage('Notele sunt prea lungi.')
];

// Rute
router.get('/', contactController.getAll);
router.get('/upcoming', contactController.getWithUpcomingEvents);
router.get('/:id', contactController.getOne);
router.post('/', contactValidation, contactController.create);
router.put('/:id', contactValidation, contactController.update);
router.delete('/:id', contactController.delete);

module.exports = router;
