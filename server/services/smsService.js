// server/services/smsService.js
// Serviciu pentru trimitere SMS (placeholder pentru integrare viitoare)

const config = require('../config/app.config');

// Placeholder - va fi implementat cu Twilio sau alt provider
const sendSMS = async (to, message) => {
    console.log('📱 SMS Service (placeholder)');
    console.log('To:', to);
    console.log('Message:', message);
    
    // TODO: Implementează cu Twilio
    // const client = require('twilio')(accountSid, authToken);
    // await client.messages.create({ body: message, from: twilioNumber, to });
    
    return { success: true, simulated: true };
};

// Trimite reminder prin SMS
const sendReminderSMS = async (phone, data) => {
    const message = `🎂 ${config.appName}: Nu uita! ${data.contactName} are ${data.eventTitle} ${data.daysUntil === 0 ? 'azi' : `în ${data.daysUntil} zile`}!`;
    return await sendSMS(phone, message);
};

module.exports = {
    sendSMS,
    sendReminderSMS
};
