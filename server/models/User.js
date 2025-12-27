// server/models/User.js
// Model pentru utilizatori

const { query, queryOne } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
    // Găsește utilizator după ID
    static async findById(id) {
        return await queryOne(
            `SELECT id, email, first_name, last_name, phone, avatar, role, 
                    subscription_type, subscription_expires_at, is_active, 
                    email_verified, created_at, updated_at 
             FROM users WHERE id = ?`,
            [id]
        );
    }

    // Găsește utilizator după email
    static async findByEmail(email) {
        return await queryOne(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
    }

    // Creează utilizator nou
    static async create(userData) {
        const { email, password, first_name, last_name, phone } = userData;
        
        // Hash parola
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const result = await query(
            `INSERT INTO users (email, password, first_name, last_name, phone) 
             VALUES (?, ?, ?, ?, ?)`,
            [email, hashedPassword, first_name, last_name, phone || null]
        );
        
        return await this.findById(result.insertId);
    }

    // Actualizează utilizator
    static async update(id, userData) {
        const fields = [];
        const values = [];
        
        const allowedFields = ['first_name', 'last_name', 'phone', 'avatar'];
        
        for (const field of allowedFields) {
            if (userData[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(userData[field]);
            }
        }
        
        if (fields.length === 0) return await this.findById(id);
        
        values.push(id);
        
        await query(
            `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
            values
        );
        
        return await this.findById(id);
    }

    // Schimbă parola
    static async updatePassword(id, newPassword) {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        await query(
            'UPDATE users SET password = ? WHERE id = ?',
            [hashedPassword, id]
        );
        
        return true;
    }

    // Verifică parola
    static async verifyPassword(plainPassword, hashedPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }

    // Actualizează subscription
    static async updateSubscription(id, subscriptionType, expiresAt = null) {
        await query(
            'UPDATE users SET subscription_type = ?, subscription_expires_at = ? WHERE id = ?',
            [subscriptionType, expiresAt, id]
        );
        
        return await this.findById(id);
    }

    // Obține toți utilizatorii (pentru admin)
    static async findAll(options = {}) {
        const { page = 1, limit = 20, search = '', role = '' } = options;
        const offset = (page - 1) * limit;
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (search) {
            whereClause += ' AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        if (role) {
            whereClause += ' AND role = ?';
            params.push(role);
        }
        
        const users = await query(
            `SELECT id, email, first_name, last_name, phone, avatar, role, 
                    subscription_type, is_active, email_verified, created_at 
             FROM users ${whereClause} 
             ORDER BY created_at DESC 
             LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), parseInt(offset)]
        );
        
        const countResult = await query(
            `SELECT COUNT(*) as total FROM users ${whereClause}`,
            params
        );
        
        const total = countResult[0]?.total || 0;
        
        return {
            users,
            total,
            page,
            totalPages: Math.ceil(total / limit)
        };
    }

    // Dezactivează/activează utilizator
    static async toggleActive(id, isActive) {
        await query(
            'UPDATE users SET is_active = ? WHERE id = ?',
            [isActive, id]
        );
        
        return await this.findById(id);
    }

    // Șterge utilizator
    static async delete(id) {
        await query('DELETE FROM users WHERE id = ?', [id]);
        return true;
    }

    // Numără utilizatorii
    static async count() {
        const result = await queryOne('SELECT COUNT(*) as count FROM users');
        return result.count;
    }
}

module.exports = User;
