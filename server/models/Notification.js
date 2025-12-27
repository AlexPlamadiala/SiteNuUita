// server/models/Notification.js
// Model pentru notificări

const { query, queryOne } = require('../config/database');

class Notification {
    // Găsește notificare după ID
    static async findById(id) {
        return await queryOne(
            `SELECT n.*, e.title as event_title, c.name as contact_name, u.email as user_email
             FROM notifications n
             JOIN events e ON n.event_id = e.id
             JOIN contacts c ON e.contact_id = c.id
             JOIN users u ON n.user_id = u.id
             WHERE n.id = ?`,
            [id]
        );
    }

    // Obține notificările unui utilizator
    static async findByUserId(userId, options = {}) {
        const { page = 1, limit = 20, status = '' } = options;
        const offset = (page - 1) * limit;
        
        let whereClause = 'WHERE n.user_id = ?';
        const params = [userId];
        
        if (status) {
            whereClause += ' AND n.status = ?';
            params.push(status);
        }
        
        const notifications = await query(
            `SELECT n.*, e.title as event_title, c.name as contact_name
             FROM notifications n
             JOIN events e ON n.event_id = e.id
             JOIN contacts c ON e.contact_id = c.id
             ${whereClause}
             ORDER BY n.scheduled_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );
        
        const countResult = await queryOne(
            `SELECT COUNT(*) as total FROM notifications n ${whereClause}`,
            params
        );
        
        return {
            notifications,
            total: countResult.total,
            page,
            totalPages: Math.ceil(countResult.total / limit)
        };
    }

    // Obține notificările programate (pentru cron job)
    static async getPending() {
        return await query(
            `SELECT n.*, e.title as event_title, e.custom_message,
                    c.name as contact_name, c.email as contact_email, c.phone as contact_phone,
                    u.email as user_email, u.first_name as user_first_name, u.phone as user_phone
             FROM notifications n
             JOIN events e ON n.event_id = e.id
             JOIN contacts c ON e.contact_id = c.id
             JOIN users u ON n.user_id = u.id
             WHERE n.status = 'pending' AND n.scheduled_at <= NOW()
             ORDER BY n.scheduled_at ASC
             LIMIT 100`
        );
    }

    // Creează notificare
    static async create(notificationData) {
        const { user_id, event_id, type, scheduled_at } = notificationData;
        
        const result = await query(
            `INSERT INTO notifications (user_id, event_id, type, scheduled_at) 
             VALUES (?, ?, ?, ?)`,
            [user_id, event_id, type, scheduled_at]
        );
        
        return await this.findById(result.insertId);
    }

    // Creează notificări pentru un eveniment
    static async createForEvent(event, notificationTypes = ['email']) {
        const notifications = [];
        const eventDate = new Date(event.event_date);
        const currentYear = new Date().getFullYear();
        
        // Setează anul curent pentru eveniment
        eventDate.setFullYear(currentYear);
        
        // Dacă data a trecut deja anul acesta, setează anul viitor
        if (eventDate < new Date()) {
            eventDate.setFullYear(currentYear + 1);
        }
        
        // Calculează data notificării (cu X zile înainte)
        const notifyDate = new Date(eventDate);
        notifyDate.setDate(notifyDate.getDate() - (event.remind_days_before || 7));
        
        for (const type of notificationTypes) {
            const notification = await this.create({
                user_id: event.user_id,
                event_id: event.id,
                type,
                scheduled_at: notifyDate
            });
            notifications.push(notification);
        }
        
        return notifications;
    }

    // Actualizează status notificare
    static async updateStatus(id, status, errorMessage = null) {
        const updates = { status };
        
        if (status === 'sent') {
            updates.sent_at = new Date();
        }
        
        if (errorMessage) {
            updates.error_message = errorMessage;
        }
        
        await query(
            `UPDATE notifications SET status = ?, sent_at = ?, error_message = ? WHERE id = ?`,
            [status, updates.sent_at || null, errorMessage, id]
        );
        
        return await this.findById(id);
    }

    // Marchează ca trimisă
    static async markAsSent(id) {
        return await this.updateStatus(id, 'sent');
    }

    // Marchează ca eșuată
    static async markAsFailed(id, errorMessage) {
        return await this.updateStatus(id, 'failed', errorMessage);
    }

    // Șterge notificările unui eveniment
    static async deleteByEvent(eventId) {
        await query('DELETE FROM notifications WHERE event_id = ?', [eventId]);
        return true;
    }

    // Statistici notificări (pentru admin)
    static async getStats() {
        const stats = await query(
            `SELECT 
                status,
                type,
                COUNT(*) as count
             FROM notifications
             GROUP BY status, type`
        );
        
        return stats;
    }
}

module.exports = Notification;
