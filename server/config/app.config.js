// server/config/app.config.js
// Configurări generale pentru aplicație

require('dotenv').config();

const config = {
    // Server
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // App
    appName: process.env.APP_NAME || 'NuUita.ro',
    appUrl: process.env.APP_URL || 'http://localhost:3000',
    
    // JWT
    jwtSecret: process.env.JWT_SECRET || 'default-secret-change-me',
    jwtExpiresIn: '7d', // Token-ul expiră în 7 zile
    
    // Email
    email: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        user: process.env.EMAIL_USER || '',
        password: process.env.EMAIL_PASSWORD || '',
        from: process.env.EMAIL_FROM || 'noreply@nuuita.ro'
    },
    
    // Limite pentru utilizatori
    limits: {
        free: {
            maxContacts: 5,
            maxEvents: 10,
            notificationTypes: ['email']
        },
        premium: {
            maxContacts: -1, // Nelimitat
            maxEvents: -1,   // Nelimitat
            notificationTypes: ['email', 'sms', 'whatsapp']
        }
    },
    
    // Cookie settings
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 zile
    }
};

module.exports = config;
