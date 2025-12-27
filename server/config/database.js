// server/config/database.js
// Configurare conexiune MySQL

const mysql = require('mysql2/promise');
require('dotenv').config();

// Creează pool de conexiuni pentru performanță
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'nuuita_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
});

// Funcție pentru testarea conexiunii
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Conectat la baza de date MySQL');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Eroare la conectarea la MySQL:', error.message);
        return false;
    }
}

// Funcție helper pentru query-uri
async function query(sql, params) {
    const [results] = await pool.execute(sql, params);
    return results;
}

// Funcție helper pentru o singură înregistrare
async function queryOne(sql, params) {
    const results = await query(sql, params);
    return results[0] || null;
}

module.exports = {
    pool,
    query,
    queryOne,
    testConnection
};
