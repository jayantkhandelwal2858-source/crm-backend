
CREATE DATABASE IF NOT EXISTS crm;
USE crm;


CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'admin',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS leads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    company VARCHAR(255),
    source ENUM('website', 'referral', 'social_media', 'advertisement', 'other') DEFAULT 'website',
    status ENUM('new', 'contacted', 'qualified', 'proposal', 'converted', 'lost') DEFAULT 'new',
    value DECIMAL(10, 2) DEFAULT 0,
    followUpDate DATETIME,
    assignedToId INT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assignedToId) REFERENCES users(id) ON DELETE SET NULL
);


CREATE TABLE IF NOT EXISTS notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    content TEXT NOT NULL,
    leadId INT NOT NULL,
    createdById INT NOT NULL,
    isFollowUp BOOLEAN DEFAULT FALSE,
    followUpDate DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (leadId) REFERENCES leads(id) ON DELETE CASCADE,
    FOREIGN KEY (createdById) REFERENCES users(id) ON DELETE CASCADE
);


CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_leads_source ON leads(source);
CREATE INDEX idx_leads_assignedToId ON leads(assignedToId);
CREATE INDEX idx_notes_leadId ON notes(leadId);
CREATE INDEX idx_notes_createdById ON notes(createdById);
