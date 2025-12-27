// server/routes/eventRoutes.js
// Rutele pentru evenimente

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const eventController = require('../controllers/eventController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Toate rutele necesită autentificare
router.use(isAuthenticated);

// Validare pentru creare/actualizare eveniment
const eventValidation = [
    body('contact_id')
        .notEmpty()
        .withMessage('Contactul este obligatoriu.')
        .isInt()
        .withMessage('ID-ul contactului trebuie să fie un număr.'),
    body('event_type_id')
        .notEmpty()
        .withMessage('Tipul evenimentului este obligatoriu.')
        .isInt()
        .withMessage('ID-ul tipului trebuie să fie un număr.'),
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Titlul este obligatoriu.')
        .isLength({ max: 255 })
        .withMessage('Titlul este prea lung.'),
    body('event_date')
        .notEmpty()
        .withMessage('Data evenimentului este obligatorie.')
        .isDate()
        .withMessage('Data nu este validă.'),
    body('is_recurring')
        .optional()
        .isBoolean()
        .withMessage('Valoare invalidă pentru recurență.'),
    body('remind_days_before')
        .optional()
        .isInt({ min: 0, max: 365 })
        .withMessage('Zilele de reminder trebuie să fie între 0 și 365.'),
    body('custom_message')
        .optional()
        .isLength({ max: 1000 })
        .withMessage('Mesajul personalizat este prea lung.')
];

// Rute publice (tipuri evenimente)
router.get('/types', eventController.getEventTypes);

// Rute pentru evenimente
router.get('/', eventController.getAll);
router.get('/upcoming', eventController.getUpcoming);
router.get('/today', eventController.getToday);
router.get('/:id', eventController.getOne);
router.post('/', eventValidation, eventController.create);
router.put('/:id', eventValidation, eventController.update);
router.delete('/:id', eventController.delete);

module.exports = router;
