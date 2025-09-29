const express = require('express');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const { db } = require('../database/init');
const { authenticateToken, verifyClientAccess } = require('../middleware/auth');

const router = express.Router();

// Obtener dispositivos del usuario logueado
router.get('/', authenticateToken, async (req, res) => {
  try {
    const devices = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM devices WHERE user_id = ? ORDER BY last_activity DESC',
        [req.user.userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
    
    // Calcular estadísticas
    const connected = devices.filter(d => d.status === 'connected').length;
    const total = devices.length;
    
    res.json({
      devices,
      stats: {
        total,
        connected,
        offline: total - connected
      }
    });
  } catch (error) {
    console.error('Error obteniendo dispositivos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Ruta para heartbeat
router.get('/heartbeat', authenticateToken, (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Registrar o actualizar dispositivos (conserva histórico)
router.post('/register-or-update', authenticateToken, async (req, res) => {
  try {
    const { devices } = req.body;
    const userId = req.user.userId;

    console.log(`Registrando/actualizando ${devices.length} dispositivos para usuario ${userId}`);

    // Marcar todos los dispositivos del usuario como offline
    await new Promise((resolve, reject) => {
      db.run('UPDATE devices SET status = ?, last_activity = CURRENT_TIMESTAMP WHERE user_id = ?', 
        ['offline', userId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Para cada dispositivo: registrar si es nuevo, o actualizar si existe
    for (const device of devices) {
      await new Promise((resolve, reject) => {
        // Primero intentar actualizar
        db.run(
          `UPDATE devices SET status = 'connected', last_activity = CURRENT_TIMESTAMP, 
           name = ?, model = ?, android_version = ? WHERE id = ? AND user_id = ?`,
          [device.name, device.model, device.androidVersion, device.id, userId],
          function(err) {
            if (err) {
              reject(err);
            } else if (this.changes === 0) {
              // Si no se actualizó ningún registro, insertar nuevo
              db.run(
                `INSERT INTO devices (id, user_id, name, model, android_version, status, last_activity)
                 VALUES (?, ?, ?, ?, ?, 'connected', CURRENT_TIMESTAMP)`,
                [device.id, userId, device.name, device.model, device.androidVersion],
                (err) => {
                  if (err) reject(err);
                  else resolve();
                }
              );
            } else {
              resolve();
            }
          }
        );
      });
    }

    console.log(`Dispositivos procesados exitosamente: ${devices.length}`);

    res.json({ 
      message: 'Dispositivos procesados exitosamente',
      count: devices.length 
    });

  } catch (error) {
    console.error('Error procesando dispositivos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Marcar dispositivos como offline cuando se desconecta el cliente
router.post('/disconnect', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    await new Promise((resolve, reject) => {
      db.run('UPDATE devices SET status = ?, last_activity = CURRENT_TIMESTAMP WHERE user_id = ?', 
        ['offline', userId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ message: 'Dispositivos marcados como offline' });
  } catch (error) {
    console.error('Error marcando dispositivos offline:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener todos los clientes del usuario (compatibilidad frontend)
router.get('/clients', authenticateToken, async (req, res) => {
  try {
    const clients = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM clients WHERE user_id = ? ORDER BY last_seen DESC',
        [req.user.userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
    res.json(clients);
  } catch (error) {
    console.error('Error obteniendo clientes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Registrar nuevo cliente (compatibilidad)
router.post('/clients', authenticateToken, async (req, res) => {
  try {
    const { name, ipAddress } = req.body;
    const clientId = uuidv4();

    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO clients (id, user_id, name, ip_address, status) VALUES (?, ?, ?, ?, ?)',
        [clientId, req.user.userId, name, ipAddress, 'online'],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    res.status(201).json({
      message: 'Cliente registrado exitosamente',
      clientId,
      client: { id: clientId, name, ipAddress, status: 'online' }
    });

  } catch (error) {
    console.error('Error registrando cliente:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener dispositivos de un cliente específico (compatibilidad frontend)
router.get('/clients/:clientId/devices', authenticateToken, verifyClientAccess, async (req, res) => {
  try {
    const devices = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM devices WHERE client_id = ? ORDER BY last_activity DESC',
        [req.params.clientId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
    res.json(devices);
  } catch (error) {
    console.error('Error obteniendo dispositivos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;