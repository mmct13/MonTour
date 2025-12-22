-- Création de la base de données
CREATE DATABASE IF NOT EXISTS qserve;
USE qserve;

-- Table des agents
CREATE TABLE IF NOT EXISTS agents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL, -- Sera stocké sous forme de hash bcrypt
    status ENUM('available', 'busy', 'unavailable', 'offline') DEFAULT 'offline',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table de la file d'attente
CREATE TABLE IF NOT EXISTS queue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_number INT NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    status ENUM('waiting', 'in_service', 'done') DEFAULT 'waiting',
    assigned_agent VARCHAR(255) DEFAULT NULL, -- Nom de l'agent
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Données initiales (Seed)
-- IMPORTANT : Le mot de passe ici est en clair ("password123"). 
-- Vous DEVEZ lancer le script 'npm run hash-passwords' (ou via ts-node) pour le crypter avant la première connexion.
INSERT INTO agents (name, password, status) VALUES 
('Agent1', 'password123', 'offline'),
('Agent2', 'password123', 'offline'),
('Admin', 'admin123', 'offline');

-- Exemples de tickets (optionnel, pour tester l'affichage)
INSERT INTO queue (ticket_number, customer_name, status, created_at) VALUES 
(100, 'Jean Dupont', 'waiting', NOW()),
(101, 'Marie Martin', 'waiting', NOW() + INTERVAL 1 MINUTE);
