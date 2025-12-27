// server/server.js
// Serverul principal NuUita.ro

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const config = require('./config/app.config');
const { testConnection } = require('./config/database');
const { checkMaintenance } = require('./middleware/adminMiddleware');

// Import rute
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const contactRoutes = require('./routes/contactRoutes');
const eventRoutes = require('./routes/eventRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Inițializare Express
const app = express();

// Middleware
app.use(cors({
    origin: config.appUrl,
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Servire fișiere statice din client
app.use(express.static(path.join(__dirname, '../client')));
app.use('/css', express.static(path.join(__dirname, '../client/src/css')));
app.use('/js', express.static(path.join(__dirname, '../client/src/js')));
app.use('/images', express.static(path.join(__dirname, '../client/public/images')));

// Verificare mentenanță pentru rutele API
app.use('/api', checkMaintenance);

// Rute API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);

// Rută pentru setările publice (tema)
const Settings = require('./models/Settings');
app.get('/api/settings/theme', async (req, res) => {
    try {
        const theme = await Settings.getThemeSettings();
        res.json({ success: true, theme });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Eroare la obținerea temei.' });
    }
});

// Rută pentru tipurile de evenimente (publică)
const Event = require('./models/Event');
app.get('/api/public/event-types', async (req, res) => {
    try {
        const eventTypes = await Event.getEventTypes();
        res.json({ success: true, eventTypes });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Eroare la obținerea tipurilor.' });
    }
});

// Servire pagini HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Rute pentru toate paginile HTML
const pages = ['login', 'register', 'dashboard', 'contacts', 'events', 'profile', 'pricing'];
pages.forEach(page => {
    app.get(`/${page}`, (req, res) => {
        res.sendFile(path.join(__dirname, `../client/src/pages/${page}.html`));
    });
    app.get(`/${page}.html`, (req, res) => {
        res.sendFile(path.join(__dirname, `../client/src/pages/${page}.html`));
    });
});

// Rute pentru admin
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/src/pages/admin/index.html'));
});
app.get('/admin/:page', (req, res) => {
    let page = req.params.page || 'index';
    // Elimină extensia .html dacă există
    page = page.replace('.html', '');
    const filePath = path.join(__dirname, `../client/src/pages/admin/${page}.html`);
    res.sendFile(filePath, (err) => {
        if (err) {
            res.status(404).sendFile(path.join(__dirname, '../client/src/pages/404.html'));
        }
    });
});

// 404 handler
app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        res.status(404).json({
            success: false,
            message: 'Ruta API nu a fost găsită.'
        });
    } else {
        res.status(404).sendFile(path.join(__dirname, '../client/src/pages/404.html'));
    }
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    
    if (req.path.startsWith('/api/')) {
        res.status(500).json({
            success: false,
            message: config.nodeEnv === 'development' ? err.message : 'Eroare internă de server.'
        });
    } else {
        res.status(500).send('Eroare internă de server.');
    }
});

// Pornire server
const startServer = async () => {
    // Testează conexiunea la baza de date
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
        console.error('❌ Nu s-a putut conecta la baza de date. Verifică dacă XAMPP/MySQL rulează.');
        console.log('💡 Pornește XAMPP și asigură-te că MySQL este pornit.');
        process.exit(1);
    }
    
    app.listen(config.port, () => {
        console.log('');
        console.log('🎂 ═══════════════════════════════════════════');
        console.log(`🎂  ${config.appName} - Server pornit!`);
        console.log('🎂 ═══════════════════════════════════════════');
        console.log(`🌐  URL: ${config.appUrl}`);
        console.log(`📦  Mediu: ${config.nodeEnv}`);
        console.log(`🗄️   Baza de date: Conectată`);
        console.log('🎂 ═══════════════════════════════════════════');
        console.log('');
    });
};

startServer();
