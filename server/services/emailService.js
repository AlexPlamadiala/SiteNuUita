// server/services/emailService.js
// Serviciu pentru trimitere email-uri

const nodemailer = require('nodemailer');
const config = require('../config/app.config');

// Creează transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: config.email.host,
        port: config.email.port,
        secure: config.email.port === 465,
        auth: {
            user: config.email.user,
            pass: config.email.password
        }
    });
};

// Template-uri email
const templates = {
    // Email de bun venit
    welcome: (user) => ({
        subject: `Bine ai venit la ${config.appName}! 🎉`,
        html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #FF6B6B, #FFE66D); padding: 30px; border-radius: 15px 15px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">🎂 ${config.appName}</h1>
                    <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">Nu uita niciodată zilele importante!</p>
                </div>
                <div style="background: #FFF9F0; padding: 30px; border-radius: 0 0 15px 15px;">
                    <h2 style="color: #2C3E50; margin-top: 0;">Salut, ${user.first_name}! 👋</h2>
                    <p style="color: #555; line-height: 1.6;">
                        Îți mulțumim că te-ai alăturat comunității ${config.appName}!
                    </p>
                    <p style="color: #555; line-height: 1.6;">
                        Acum poți să adaugi persoanele dragi și să nu mai uiți niciodată de zilele lor importante.
                    </p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${config.appUrl}/dashboard.html" style="background: #FF6B6B; color: white; padding: 15px 30px; border-radius: 25px; text-decoration: none; font-weight: bold; display: inline-block;">
                            Începe acum →
                        </a>
                    </div>
                    <p style="color: #888; font-size: 14px; text-align: center;">
                        Cu drag,<br>Echipa ${config.appName}
                    </p>
                </div>
            </div>
        `
    }),

    // Reminder eveniment
    eventReminder: (data) => ({
        subject: `🎂 Reminder: ${data.eventTitle} - ${data.contactName}`,
        html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #FF6B6B, #FFE66D); padding: 30px; border-radius: 15px 15px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">${data.icon} ${config.appName}</h1>
                </div>
                <div style="background: #FFF9F0; padding: 30px; border-radius: 0 0 15px 15px;">
                    <h2 style="color: #2C3E50; margin-top: 0;">Salut, ${data.userName}! 👋</h2>
                    <p style="color: #555; line-height: 1.6;">
                        Nu uita! <strong>${data.contactName}</strong> ${data.daysUntil === 0 ? 'are azi' : `are în ${data.daysUntil} zile`}:
                    </p>
                    <div style="background: white; padding: 20px; border-radius: 10px; border-left: 4px solid ${data.color}; margin: 20px 0;">
                        <h3 style="color: #2C3E50; margin: 0 0 10px 0;">${data.icon} ${data.eventTitle}</h3>
                        <p style="color: #888; margin: 0;">📅 ${data.eventDate}</p>
                    </div>
                    ${data.customMessage ? `
                        <div style="background: #f0f0f0; padding: 15px; border-radius: 10px; margin: 20px 0;">
                            <p style="color: #555; margin: 0; font-style: italic;">"${data.customMessage}"</p>
                        </div>
                    ` : ''}
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${config.appUrl}/events.html" style="background: #FF6B6B; color: white; padding: 15px 30px; border-radius: 25px; text-decoration: none; font-weight: bold; display: inline-block;">
                            Trimite o felicitare →
                        </a>
                    </div>
                    <p style="color: #888; font-size: 14px; text-align: center;">
                        Cu drag,<br>Echipa ${config.appName}
                    </p>
                </div>
            </div>
        `
    }),

    // Felicitare
    greeting: (data) => ({
        subject: `🎉 ${data.title}`,
        html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, ${data.color || '#FF6B6B'}, #FFE66D); padding: 40px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 60px; margin-bottom: 20px;">${data.icon || '🎂'}</div>
                    <h1 style="color: white; margin: 0; font-size: 32px;">${data.title}</h1>
                </div>
                <div style="background: #FFF9F0; padding: 30px; border-radius: 0 0 15px 15px; text-align: center;">
                    <p style="color: #555; line-height: 1.8; font-size: 18px;">
                        ${data.message}
                    </p>
                    <p style="color: #888; margin-top: 30px;">
                        De la ${data.senderName}
                    </p>
                    <p style="color: #ccc; font-size: 12px; margin-top: 20px;">
                        Trimis prin ${config.appName}
                    </p>
                </div>
            </div>
        `
    })
};

// Funcție pentru trimitere email
const sendEmail = async (to, template, data) => {
    try {
        // Verifică dacă email-ul este configurat
        if (!config.email.user || !config.email.password) {
            console.log('📧 Email service not configured. Skipping email to:', to);
            console.log('Template:', template);
            console.log('Data:', data);
            return { success: true, simulated: true };
        }

        const transporter = createTransporter();
        const emailContent = templates[template](data);

        const info = await transporter.sendMail({
            from: `"${config.appName}" <${config.email.user}>`,
            to,
            subject: emailContent.subject,
            html: emailContent.html
        });

        console.log('📧 Email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Email error:', error);
        return { success: false, error: error.message };
    }
};

// Funcție pentru trimitere email de bun venit
const sendWelcomeEmail = async (user) => {
    return await sendEmail(user.email, 'welcome', user);
};

// Funcție pentru trimitere reminder
const sendReminderEmail = async (user, event, contact) => {
    const eventDate = new Date(event.event_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Calculează zilele până la eveniment
    const thisYearEvent = new Date(today.getFullYear(), eventDate.getMonth(), eventDate.getDate());
    if (thisYearEvent < today) {
        thisYearEvent.setFullYear(today.getFullYear() + 1);
    }
    const daysUntil = Math.ceil((thisYearEvent - today) / (1000 * 60 * 60 * 24));

    return await sendEmail(user.email, 'eventReminder', {
        userName: user.first_name,
        contactName: contact.name,
        eventTitle: event.title,
        eventDate: eventDate.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }),
        daysUntil,
        icon: event.icon || '🎂',
        color: event.color || '#FF6B6B',
        customMessage: event.custom_message
    });
};

// Funcție pentru trimitere felicitare
const sendGreetingEmail = async (to, data) => {
    return await sendEmail(to, 'greeting', data);
};

module.exports = {
    sendEmail,
    sendWelcomeEmail,
    sendReminderEmail,
    sendGreetingEmail
};
