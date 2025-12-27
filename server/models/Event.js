// server/models/Event.js
// Model pentru evenimente (zile de naștere, aniversări, etc.)

const { query, queryOne } = require('../config/database');

class Event {
    // Găsește eveniment după ID
    static async findById(id) {
        return await queryOne(
            `SELECT e.*, c.name as contact_name, c.email as contact_email,
                    et.name as event_type_name, et.icon, et.color
             FROM events e
             JOIN contacts c ON e.contact_id = c.id
             JOIN event_types et ON e.event_type_id = et.id
             WHERE e.id = ?`,
            [id]
        );
    }

    // Găsește eveniment după ID și user_id (pentru securitate)
    static async findByIdAndUser(id, userId) {
        return await queryOne(
            `SELECT e.*, c.name as contact_name, c.email as contact_email,
                    et.name as event_type_name, et.icon, et.color
             FROM events e
             JOIN contacts c ON e.contact_id = c.id
             JOIN event_types et ON e.event_type_id = et.id
             WHERE e.id = ? AND e.user_id = ?`,
            [id, userId]
        );
    }

    // Obține toate evenimentele unui utilizator
    static async findByUserId(userId, options = {}) {
        const { page = 1, limit = 20, search = '', eventTypeId = null } = options;
        const offset = (page - 1) * limit;
        
        let whereClause = 'WHERE e.user_id = ?';
        const params = [userId];
        
        if (search) {
            whereClause += ' AND (e.title LIKE ? OR c.name LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm);
        }
        
        if (eventTypeId) {
            whereClause += ' AND e.event_type_id = ?';
            params.push(eventTypeId);
        }
        
        const events = await query(
            `SELECT e.*, c.name as contact_name, c.email as contact_email,
                    et.name as event_type_name, et.icon, et.color
             FROM events e
             JOIN contacts c ON e.contact_id = c.id
             JOIN event_types et ON e.event_type_id = et.id
             ${whereClause}
             ORDER BY DATE_FORMAT(e.event_date, '%m-%d') ASC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );
        
        const countResult = await queryOne(
            `SELECT COUNT(*) as total FROM events e ${whereClause}`,
            params
        );
        
        return {
            events,
            total: countResult.total,
            page,
            totalPages: Math.ceil(countResult.total / limit)
        };
    }

    // Obține evenimente apropiate (pentru dashboard și notificări)
    static async getUpcoming(userId, days = 30) {
        const today = new Date();
        const futureDate = new Date();
        futureDate.setDate(today.getDate() + days);
        
        return await query(
            `SELECT e.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone,
                    et.name as event_type_name, et.icon, et.color,
                    DATEDIFF(
                        DATE_FORMAT(CONCAT(YEAR(CURDATE()), '-', DATE_FORMAT(e.event_date, '%m-%d')), '%Y-%m-%d'),
                        CURDATE()
                    ) as days_until
             FROM events e
             JOIN contacts c ON e.contact_id = c.id
             JOIN event_types et ON e.event_type_id = et.id
             WHERE e.user_id = ? AND e.is_active = TRUE
             HAVING days_until >= 0 AND days_until <= ?
             ORDER BY days_until ASC`,
            [userId, days]
        );
    }

    // Obține evenimentele de azi
    static async getToday(userId = null) {
        let whereClause = `WHERE DATE_FORMAT(e.event_date, '%m-%d') = DATE_FORMAT(CURDATE(), '%m-%d') 
                           AND e.is_active = TRUE`;
        const params = [];
        
        if (userId) {
            whereClause += ' AND e.user_id = ?';
            params.push(userId);
        }
        
        return await query(
            `SELECT e.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone,
                    et.name as event_type_name, et.icon, et.color, u.email as user_email,
                    u.first_name as user_first_name
             FROM events e
             JOIN contacts c ON e.contact_id = c.id
             JOIN event_types et ON e.event_type_id = et.id
             JOIN users u ON e.user_id = u.id
             ${whereClause}`,
            params
        );
    }

    // Creează eveniment nou
    static async create(eventData) {
        const { 
            user_id, contact_id, event_type_id, title, 
            event_date, is_recurring, remind_days_before, custom_message 
        } = eventData;
        
        const result = await query(
            `INSERT INTO events (user_id, contact_id, event_type_id, title, event_date, 
                                is_recurring, remind_days_before, custom_message) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                user_id, contact_id, event_type_id, title, event_date,
                is_recurring !== undefined ? is_recurring : true,
                remind_days_before || 7,
                custom_message || null
            ]
        );
        
        return await this.findById(result.insertId);
    }

    // Actualizează eveniment
    static async update(id, userId, eventData) {
        const fields = [];
        const values = [];
        
        const allowedFields = [
            'contact_id', 'event_type_id', 'title', 'event_date',
            'is_recurring', 'remind_days_before', 'custom_message', 'is_active'
        ];
        
        for (const field of allowedFields) {
            if (eventData[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(eventData[field]);
            }
        }
        
        if (fields.length === 0) return await this.findByIdAndUser(id, userId);
        
        values.push(id, userId);
        
        await query(
            `UPDATE events SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
            values
        );
        
        return await this.findByIdAndUser(id, userId);
    }

    // Șterge eveniment
    static async delete(id, userId) {
        const result = await query(
            'DELETE FROM events WHERE id = ? AND user_id = ?',
            [id, userId]
        );
        
        return result.affectedRows > 0;
    }

    // Numără evenimentele unui utilizator
    static async countByUser(userId) {
        const result = await queryOne(
            'SELECT COUNT(*) as count FROM events WHERE user_id = ?',
            [userId]
        );
        return result.count;
    }

    // Obține tipurile de evenimente
    static async getEventTypes() {
        return await query(
            'SELECT * FROM event_types WHERE is_active = TRUE ORDER BY id ASC'
        );
    }

    // Adaugă tip de eveniment nou (admin)
    static async createEventType(typeData) {
        const { name, slug, icon, color } = typeData;
        
        const result = await query(
            'INSERT INTO event_types (name, slug, icon, color) VALUES (?, ?, ?, ?)',
            [name, slug, icon || '⭐', color || '#4D96FF']
        );
        
        return await queryOne('SELECT * FROM event_types WHERE id = ?', [result.insertId]);
    }
}

module.exports = Event;
