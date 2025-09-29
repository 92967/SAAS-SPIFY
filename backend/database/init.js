const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DB_PATH || './database/spotify_saas.db';

// Crear conexión a la base de datos
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error conectando a SQLite:', err.message);
  } else {
    console.log('📦 Conectado a SQLite');
  }
});

// Inicializar tablas
const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Tabla de usuarios
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          plan TEXT DEFAULT 'free',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabla de clientes (conexiones locales de usuarios)
      db.run(`
        CREATE TABLE IF NOT EXISTS clients (
          id TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          ip_address TEXT,
          last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
          status TEXT DEFAULT 'offline',
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // Tabla de dispositivos
      db.run(`
        CREATE TABLE IF NOT EXISTS devices (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL,
          name TEXT,
          model TEXT,
          android_version TEXT,
          status TEXT DEFAULT 'disconnected',
          last_activity DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (client_id) REFERENCES clients (id)
        )
      `);

      // Tabla de comandos ejecutados
      db.run(`
        CREATE TABLE IF NOT EXISTS commands (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          client_id TEXT NOT NULL,
          device_id TEXT,
          command_type TEXT NOT NULL,
          command_data TEXT,
          status TEXT DEFAULT 'pending',
          result TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          executed_at DATETIME,
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (client_id) REFERENCES clients (id)
        )
      `);

      // Tabla de sesiones activas
      db.run(`
        CREATE TABLE IF NOT EXISTS sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          client_id TEXT NOT NULL,
          session_type TEXT NOT NULL,
          status TEXT DEFAULT 'active',
          playlist_url TEXT,
          duration_minutes INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          ended_at DATETIME,
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (client_id) REFERENCES clients (id)
        )
      `);

      console.log('✅ Tablas de base de datos inicializadas');
      resolve();
    });
  });
};

module.exports = { db, initDatabase };