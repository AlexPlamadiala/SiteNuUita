// database/setup.js
// Script pentru setup inițial al bazei de date și crearea adminului

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
    console.log('🚀 Începem setup-ul bazei de date NuUita.ro...\n');

    // Conectare fără a specifica baza de date (pentru a o crea)
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        multipleStatements: true
    });

    try {
        // Citește schema SQL
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        console.log('📦 Creez baza de date și tabelele...');
        await connection.query(schema);
        console.log('✅ Baza de date și tabelele au fost create cu succes!\n');

        // Creează admin-ul default
        console.log('👤 Creez contul de administrator...');
        
        const adminEmail = 'admin@nuuita.ro';
        const adminPassword = 'admin123'; // Schimbă această parolă!
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        await connection.query(`USE nuuita_db`);
        
        // Verifică dacă admin-ul există deja
        const [existingAdmin] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [adminEmail]
        );

        if (existingAdmin.length === 0) {
            await connection.query(
                `INSERT INTO users (email, password, first_name, last_name, role, subscription_type, email_verified) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [adminEmail, hashedPassword, 'Admin', 'NuUita', 'admin', 'premium', true]
            );
            console.log('✅ Contul de administrator a fost creat!\n');
            console.log('📧 Email: admin@nuuita.ro');
            console.log('🔑 Parolă: admin123');
            console.log('⚠️  IMPORTANT: Schimbă parola după prima autentificare!\n');
        } else {
            console.log('ℹ️  Contul de administrator există deja.\n');
        }

        console.log('🎉 Setup-ul a fost finalizat cu succes!');
        console.log('👉 Rulează "npm run dev" pentru a porni serverul.\n');

    } catch (error) {
        console.error('❌ Eroare la setup:', error.message);
        
        if (error.code === 'ER_DUP_ENTRY') {
            console.log('ℹ️  Unele date există deja în baza de date.');
        }
    } finally {
        await connection.end();
    }
}

setupDatabase();
