// server/models/Contact.js
// Model pentru contacte (persoanele importante)

const { query, queryOne } = require('../config/database');

class Contact {
    // Găsește contact după ID
    static async findById(id) {
        return await queryOne(
            'SELECT * FROM contacts WHERE id = ?',
            [id]
        );
    }

    // Găsește contact după ID și user_id (pentru securitate)
    static async findByIdAndUser(id, userId) {
        return await queryOne(
            'SELECT * FROM contacts WHERE id = ? AND user_id = ?',
            [id, userId]
        );
    }

    // Obține toate contactele unui utilizator
    static async findByUserId(userId, options = {}) {
        const { page = 1, limit = 20, search = '' } = options;
        const offset = (page - 1) * limit;
        
        let whereClause = 'WHERE user_id = ?';
        const params = [userId];
        
        if (search) {
            whereClause += ' AND (name LIKE ? OR email LIKE ? OR relationship LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        const contacts = await query(
            `SELECT * FROM contacts ${whereClause} 
             ORDER BY name ASC 
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );
        
        const countResult = await queryOne(
            `SELECT COUNT(*) as total FROM contacts ${whereClause}`,
            params
        );
        
        return {
            contacts,
            total: countResult.total,
            page,
            totalPages: Math.ceil(countResult.total / limit)
        };
    }

    // Creează contact nou
    static async create(contactData) {
        const { user_id, name, email, phone, relationship, notes, avatar } = contactData;
        
        const result = await query(
            `INSERT INTO contacts (user_id, name, email, phone, relationship, notes, avatar) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [user_id, name, email || null, phone || null, relationship || null, notes || null, avatar || null]
        );
        
        return await this.findById(result.insertId);
    }

    // Actualizează contact
    static async update(id, userId, contactData) {
        const fields = [];
        const values = [];
        
        const allowedFields = ['name', 'email', 'phone', 'relationship', 'notes', 'avatar'];
        
        for (const field of allowedFields) {
            if (contactData[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(contactData[field]);
            }
        }
        
        if (fields.length === 0) return await this.findByIdAndUser(id, userId);
        
        values.push(id, userId);
        
        await query(
            `UPDATE contacts SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
            values
        );
        
        return await this.findByIdAndUser(id, userId);
    }

    // Șterge contact
    static async delete(id, userId) {
        const result = await query(
            'DELETE FROM contacts WHERE id = ? AND user_id = ?',
            [id, userId]
        );
        
        return result.affectedRows > 0;
    }

    // Numără contactele unui utilizator
    static async countByUser(userId) {
        const result = await queryOne(
            'SELECT COUNT(*) as count FROM contacts WHERE user_id = ?',
            [userId]
        );
        return result.count;
    }

    // Obține contactele cu evenimente apropiate
    static async getWithUpcomingEvents(userId, days = 30) {
        return await query(
            `SELECT c.*, e.event_date, e.title as event_title, et.name as event_type_name, et.icon
             FROM contacts c
             JOIN events e ON c.id = e.contact_id
             JOIN event_types et ON e.event_type_id = et.id
             WHERE c.user_id = ? 
             AND e.is_active = TRUE
             AND (
                 DATE_FORMAT(e.event_date, '%m-%d') BETWEEN 
                 DATE_FORMAT(CURDATE(), '%m-%d') AND 
                 DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL ? DAY), '%m-%d')
                 OR
                 (MONTH(CURDATE()) = 12 AND 
                  DATE_FORMAT(e.event_date, '%m-%d') <= DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL ? DAY), '%m-%d'))
             )
             ORDER BY DATE_FORMAT(e.event_date, '%m-%d') ASC`,
            [userId, days, days]
        );
    }
}

module.exports = Contact;
