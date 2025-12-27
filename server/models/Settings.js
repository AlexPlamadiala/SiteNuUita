// server/models/Settings.js
// Model pentru setările aplicației (admin)

const { query, queryOne } = require('../config/database');

class Settings {
    // Obține o setare după cheie
    static async get(key) {
        const setting = await queryOne(
            'SELECT * FROM app_settings WHERE setting_key = ?',
            [key]
        );
        
        if (!setting) return null;
        
        return this.parseValue(setting);
    }

    // Obține valoarea unei setări
    static async getValue(key, defaultValue = null) {
        const setting = await this.get(key);
        return setting ? setting.value : defaultValue;
    }

    // Obține toate setările
    static async getAll() {
        const settings = await query('SELECT * FROM app_settings ORDER BY category, setting_key');
        return settings.map(s => this.parseValue(s));
    }

    // Obține setările pe categorii
    static async getByCategory(category) {
        const settings = await query(
            'SELECT * FROM app_settings WHERE category = ? ORDER BY setting_key',
            [category]
        );
        return settings.map(s => this.parseValue(s));
    }

    // Obține setările grupate pe categorii
    static async getAllGrouped() {
        const settings = await this.getAll();
        const grouped = {};
        
        for (const setting of settings) {
            if (!grouped[setting.category]) {
                grouped[setting.category] = [];
            }
            grouped[setting.category].push(setting);
        }
        
        return grouped;
    }

    // Obține setările pentru tema (culori)
    static async getThemeSettings() {
        const settings = await this.getByCategory('theme');
        const theme = {};
        
        for (const setting of settings) {
            // Convertește key în format CSS (cu liniuțe)
            const cssKey = setting.key.replace(/_/g, '-');
            theme[cssKey] = setting.value;
        }
        
        return theme;
    }

    // Actualizează o setare
    static async set(key, value) {
        const existing = await this.get(key);
        
        if (existing) {
            await query(
                'UPDATE app_settings SET setting_value = ? WHERE setting_key = ?',
                [String(value), key]
            );
        }
        
        return await this.get(key);
    }

    // Actualizează mai multe setări
    static async setMultiple(settings) {
        for (const [key, value] of Object.entries(settings)) {
            await this.set(key, value);
        }
        
        return await this.getAll();
    }

    // Creează o setare nouă
    static async create(settingData) {
        const { setting_key, setting_value, setting_type, category, description } = settingData;
        
        await query(
            `INSERT INTO app_settings (setting_key, setting_value, setting_type, category, description) 
             VALUES (?, ?, ?, ?, ?)`,
            [setting_key, String(setting_value), setting_type || 'string', category || 'general', description || null]
        );
        
        return await this.get(setting_key);
    }

    // Șterge o setare
    static async delete(key) {
        await query('DELETE FROM app_settings WHERE setting_key = ?', [key]);
        return true;
    }

    // Helper: parsează valoarea în funcție de tip
    static parseValue(setting) {
        let value = setting.setting_value;
        
        switch (setting.setting_type) {
            case 'number':
                value = parseFloat(value);
                break;
            case 'boolean':
                value = value === 'true' || value === '1';
                break;
            case 'json':
                try {
                    value = JSON.parse(value);
                } catch (e) {
                    value = {};
                }
                break;
        }
        
        return {
            key: setting.setting_key,
            value,
            type: setting.setting_type,
            category: setting.category,
            description: setting.description
        };
    }

    // Verifică dacă aplicația e în modul mentenanță
    static async isMaintenanceMode() {
        return await this.getValue('maintenance_mode', false);
    }

    // Obține limitele pentru planul gratuit
    static async getFreeLimits() {
        const maxContacts = await this.getValue('free_max_contacts', 5);
        const maxEvents = await this.getValue('free_max_events', 10);
        
        return {
            maxContacts: parseInt(maxContacts),
            maxEvents: parseInt(maxEvents)
        };
    }
}

module.exports = Settings;
