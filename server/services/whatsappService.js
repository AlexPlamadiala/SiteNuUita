// server/services/whatsappService.js
// Serviciu pentru trimitere mesaje WhatsApp (placeholder pentru integrare viitoare)

const config = require('../config/app.config');

// Placeholder - va fi implementat cu WhatsApp Business API sau Twilio
const sendWhatsApp = async (to, message) => {
    console.log('💬 WhatsApp Service (placeholder)');
    console.log('To:', to);
    console.log('Message:', message);
    
    // TODO: Implementează cu WhatsApp Business API
    // sau Twilio WhatsApp
    
    return { success: true, simulated: true };
};

// Trimite reminder prin WhatsApp
const sendReminderWhatsApp = async (phone, data) => {
    const message = `🎂 *${config.appName}*\n\nNu uita! *${data.contactName}* are *${data.eventTitle}* ${data.daysUntil === 0 ? 'azi' : `în ${data.daysUntil} zile`}!\n\n${data.customMessage || ''}`;
    return await sendWhatsApp(phone, message);
};

// Trimite felicitare prin WhatsApp
const sendGreetingWhatsApp = async (phone, data) => {
    const message = `${data.icon || '🎂'} *${data.title}*\n\n${data.message}\n\n_De la ${data.senderName}_\n\n---\n_Trimis prin ${config.appName}_`;
    return await sendWhatsApp(phone, message);
};

module.exports = {
    sendWhatsApp,
    sendReminderWhatsApp,
    sendGreetingWhatsApp
};
