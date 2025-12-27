-- NuUita.ro Database Schema
-- Creat pentru MySQL (XAMPP)
-- Versiune actualizată - previne erori de duplicare

-- Creează baza de date
CREATE DATABASE IF NOT EXISTS nuuita_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE nuuita_db;

-- ============================================
-- Tabel: users (Utilizatori)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    avatar VARCHAR(500) DEFAULT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    subscription_type ENUM('free', 'premium') DEFAULT 'free',
    subscription_expires_at DATETIME DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- Tabel: event_types (Tipuri de evenimente)
-- ============================================
CREATE TABLE IF NOT EXISTS event_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    icon VARCHAR(50) DEFAULT '🎂',
    color VARCHAR(7) DEFAULT '#FF6B6B',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inserează tipurile de evenimente default (INSERT IGNORE ignoră duplicatele)
INSERT IGNORE INTO event_types (name, slug, icon, color) VALUES
('Zi de naștere', 'zi-nastere', '🎂', '#FF6B6B'),
('Aniversare relație', 'aniversare-relatie', '💕', '#FF85A2'),
('Aniversare căsătorie', 'aniversare-casatorie', '💒', '#FFD93D'),
('Onomastică', 'onomastica', '🎉', '#6BCB77'),
('Alt eveniment', 'alt-eveniment', '⭐', '#4D96FF');

-- ============================================
-- Tabel: contacts (Persoanele importante)
-- ============================================
CREATE TABLE IF NOT EXISTS contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(255) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    relationship VARCHAR(100) DEFAULT NULL,
    notes TEXT DEFAULT NULL,
    avatar VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- Tabel: events (Evenimentele)
-- ============================================
CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    contact_id INT NOT NULL,
    event_type_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    event_date DATE NOT NULL,
    is_recurring BOOLEAN DEFAULT TRUE,
    remind_days_before INT DEFAULT 7,
    custom_message TEXT DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
    FOREIGN KEY (event_type_id) REFERENCES event_types(id)
);

-- ============================================
-- Tabel: notifications (Notificări)
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    event_id INT NOT NULL,
    type ENUM('email', 'sms', 'whatsapp', 'push') NOT NULL,
    status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
    scheduled_at DATETIME NOT NULL,
    sent_at DATETIME DEFAULT NULL,
    error_message TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- ============================================
-- Tabel: greeting_templates (Template-uri felicitări)
-- ============================================
CREATE TABLE IF NOT EXISTS greeting_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_type_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    is_premium BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_type_id) REFERENCES event_types(id),
    UNIQUE KEY unique_template (event_type_id, name)
);

-- Inserează template-uri default (INSERT IGNORE ignoră duplicatele)
INSERT IGNORE INTO greeting_templates (event_type_id, name, content, is_premium) VALUES
(1, 'Clasic', 'La mulți ani, {name}! Îți doresc o zi minunată plină de bucurii!', FALSE),
(1, 'Prietenos', 'Hey {name}! 🎉 La mulți ani! Să ai parte de tot ce-ți dorești!', FALSE),
(1, 'Elegant', 'Cu ocazia zilei tale de naștere, îți urez un sincer La Mulți Ani, {name}! Fie ca anul acesta să-ți aducă numai bucurii.', TRUE),
(2, 'Romantic', 'La aniversarea noastră, {name}, vreau să știi că ești cea mai importantă persoană din viața mea. Te iubesc! 💕', FALSE),
(3, 'Festiv', 'La mulți ani fericiți împreună, {name}! Să ne bucurăm de încă mulți ani de dragoste și înțelegere! 💒', FALSE);

-- ============================================
-- Tabel: app_settings (Setări aplicație - Admin)
-- ============================================
CREATE TABLE IF NOT EXISTS app_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    setting_type ENUM('string', 'number', 'boolean', 'json', 'color') DEFAULT 'string',
    category VARCHAR(50) DEFAULT 'general',
    description VARCHAR(255) DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Inserează setările default (INSERT IGNORE ignoră duplicatele)
INSERT IGNORE INTO app_settings (setting_key, setting_value, setting_type, category, description) VALUES
-- Culori
('primary_color', '#FF6B6B', 'color', 'theme', 'Culoarea principală'),
('secondary_color', '#FFE66D', 'color', 'theme', 'Culoarea secundară'),
('accent_color', '#4ECDC4', 'color', 'theme', 'Culoarea de accent'),
('background_color', '#FFF9F0', 'color', 'theme', 'Culoarea de fundal'),
('text_color', '#2C3E50', 'color', 'theme', 'Culoarea textului'),

-- Limite Free vs Premium
('free_max_contacts', '5', 'number', 'limits', 'Număr maxim contacte pentru cont gratuit'),
('free_max_events', '10', 'number', 'limits', 'Număr maxim evenimente pentru cont gratuit'),
('premium_price', '19.99', 'number', 'pricing', 'Preț abonament premium (RON/lună)'),

-- General
('app_name', 'NuUita.ro', 'string', 'general', 'Numele aplicației'),
('app_tagline', 'Nu uita niciodată zilele importante', 'string', 'general', 'Sloganul aplicației'),
('maintenance_mode', 'false', 'boolean', 'general', 'Mod mentenanță activat');

-- ============================================
-- Tabel: user_sessions (Sesiuni utilizatori)
-- ============================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- Mesaj de succes
-- ============================================
SELECT 'Baza de date NuUita.ro a fost creată/actualizată cu succes!' AS Status;
