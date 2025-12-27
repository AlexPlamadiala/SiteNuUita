// server/controllers/eventController.js
// Controller pentru evenimente

const { validationResult } = require('express-validator');
const Event = require('../models/Event');
const Contact = require('../models/Contact');
const Notification = require('../models/Notification');
const Settings = require('../models/Settings');

// Obține toate evenimentele utilizatorului
exports.getAll = async (req, res) => {
    try {
        const { page = 1, limit = 20, search = '', eventTypeId = '' } = req.query;
        
        const result = await Event.findByUserId(req.userId, {
            page: parseInt(page),
            limit: parseInt(limit),
            search,
            eventTypeId: eventTypeId ? parseInt(eventTypeId) : null
        });
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Get events error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea evenimentelor.'
        });
    }
};

// Obține un eveniment
exports.getOne = async (req, res) => {
    try {
        const event = await Event.findByIdAndUser(req.params.id, req.userId);
        
        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Evenimentul nu a fost găsit.'
            });
        }
        
        res.json({
            success: true,
            event
        });
    } catch (error) {
        console.error('Get event error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea evenimentului.'
        });
    }
};

// Obține evenimentele apropiate
exports.getUpcoming = async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const events = await Event.getUpcoming(req.userId, days);
        
        res.json({
            success: true,
            events
        });
    } catch (error) {
        console.error('Get upcoming events error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea evenimentelor.'
        });
    }
};

// Obține evenimentele de azi
exports.getToday = async (req, res) => {
    try {
        const events = await Event.getToday(req.userId);
        
        res.json({
            success: true,
            events
        });
    } catch (error) {
        console.error('Get today events error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea evenimentelor.'
        });
    }
};

// Creează eveniment nou
exports.create = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        // Verifică limitele pentru utilizatori free
        if (req.user.subscription_type === 'free') {
            const eventsCount = await Event.countByUser(req.userId);
            const limits = await Settings.getFreeLimits();
            
            if (eventsCount >= limits.maxEvents) {
                return res.status(403).json({
                    success: false,
                    message: `Ai atins limita de ${limits.maxEvents} evenimente pentru contul gratuit. Upgradează la Premium pentru evenimente nelimitate!`,
                    upgradeRequired: true
                });
            }
        }
        
        const { contact_id, event_type_id, title, event_date, is_recurring, remind_days_before, custom_message } = req.body;
        
        // Verifică dacă contactul aparține utilizatorului
        const contact = await Contact.findByIdAndUser(contact_id, req.userId);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contactul nu a fost găsit.'
            });
        }
        
        const event = await Event.create({
            user_id: req.userId,
            contact_id,
            event_type_id,
            title,
            event_date,
            is_recurring,
            remind_days_before,
            custom_message
        });
        
        // Creează notificările pentru eveniment
        const notificationTypes = req.user.subscription_type === 'premium' 
            ? ['email'] // Poți adăuga 'sms', 'whatsapp' când sunt configurate
            : ['email'];
        
        await Notification.createForEvent(event, notificationTypes);
        
        res.status(201).json({
            success: true,
            message: 'Evenimentul a fost adăugat cu succes!',
            event
        });
    } catch (error) {
        console.error('Create event error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la adăugarea evenimentului.'
        });
    }
};

// Actualizează eveniment
exports.update = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        
        // Verifică dacă evenimentul există
        const existing = await Event.findByIdAndUser(req.params.id, req.userId);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Evenimentul nu a fost găsit.'
            });
        }
        
        const { contact_id, event_type_id, title, event_date, is_recurring, remind_days_before, custom_message, is_active } = req.body;
        
        // Dacă se schimbă contactul, verifică dacă aparține utilizatorului
        if (contact_id && contact_id !== existing.contact_id) {
            const contact = await Contact.findByIdAndUser(contact_id, req.userId);
            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: 'Contactul nu a fost găsit.'
                });
            }
        }
        
        const event = await Event.update(req.params.id, req.userId, {
            contact_id,
            event_type_id,
            title,
            event_date,
            is_recurring,
            remind_days_before,
            custom_message,
            is_active
        });
        
        // Dacă s-a schimbat data sau zilele de reminder, actualizează notificările
        if (event_date !== existing.event_date || remind_days_before !== existing.remind_days_before) {
            await Notification.deleteByEvent(req.params.id);
            await Notification.createForEvent(event, ['email']);
        }
        
        res.json({
            success: true,
            message: 'Evenimentul a fost actualizat cu succes!',
            event
        });
    } catch (error) {
        console.error('Update event error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la actualizarea evenimentului.'
        });
    }
};

// Șterge eveniment
exports.delete = async (req, res) => {
    try {
        // Șterge notificările asociate
        await Notification.deleteByEvent(req.params.id);
        
        const deleted = await Event.delete(req.params.id, req.userId);
        
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Evenimentul nu a fost găsit.'
            });
        }
        
        res.json({
            success: true,
            message: 'Evenimentul a fost șters cu succes!'
        });
    } catch (error) {
        console.error('Delete event error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la ștergerea evenimentului.'
        });
    }
};

// Obține tipurile de evenimente
exports.getEventTypes = async (req, res) => {
    try {
        const eventTypes = await Event.getEventTypes();
        
        res.json({
            success: true,
            eventTypes
        });
    } catch (error) {
        console.error('Get event types error:', error);
        res.status(500).json({
            success: false,
            message: 'Eroare la obținerea tipurilor de evenimente.'
        });
    }
};
