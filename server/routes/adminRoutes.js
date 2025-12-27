// server/routes/adminRoutes.js
// Rutele pentru administrare

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const { logAdminAction, adminRateLimit } = require('../middleware/adminMiddleware');

// Toate rutele necesită autentificare și rol de admin
router.use(isAuthenticated);
router.use((req, res, next) => {
    // Verifică rolul de admin
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Acces interzis. Doar administratorii pot accesa această resursă.'
        });
    }
    next();
});
router.use(adminRateLimit);

// ==================== DASHBOARD ====================
router.get('/dashboard', logAdminAction('view_dashboard'), adminController.getDashboard);

// ==================== UTILIZATORI ====================
router.get('/users', logAdminAction('list_users'), adminController.getUsers);
router.get('/users/:id', logAdminAction('view_user'), adminController.getUser);
router.put('/users/:id', logAdminAction('update_user'), adminController.updateUser);
router.delete('/users/:id', logAdminAction('delete_user'), adminController.deleteUser);

// ==================== SETĂRI ====================
router.get('/settings', logAdminAction('view_settings'), adminController.getSettings);
router.put('/settings', logAdminAction('update_settings'), adminController.updateSettings);
router.get('/settings/theme', adminController.getThemeSettings);

// ==================== TIPURI EVENIMENTE ====================
router.get('/event-types', adminController.getEventTypes);
router.post('/event-types', [
    body('name').trim().notEmpty().withMessage('Numele este obligatoriu.'),
    body('slug').trim().notEmpty().withMessage('Slug-ul este obligatoriu.'),
    body('icon').optional(),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Culoarea trebuie să fie în format HEX.')
], logAdminAction('create_event_type'), adminController.createEventType);
router.put('/event-types/:id', logAdminAction('update_event_type'), adminController.updateEventType);

// ==================== TEMPLATE-URI FELICITĂRI ====================
router.get('/templates', adminController.getGreetingTemplates);
router.post('/templates', [
    body('event_type_id').isInt().withMessage('Tipul evenimentului este obligatoriu.'),
    body('name').trim().notEmpty().withMessage('Numele este obligatoriu.'),
    body('content').trim().notEmpty().withMessage('Conținutul este obligatoriu.')
], logAdminAction('create_template'), adminController.createGreetingTemplate);
router.put('/templates/:id', logAdminAction('update_template'), adminController.updateGreetingTemplate);
router.delete('/templates/:id', logAdminAction('delete_template'), adminController.deleteGreetingTemplate);

module.exports = router;
