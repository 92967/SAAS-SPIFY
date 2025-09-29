const express = require('express');
const { db } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ruta para comandos pendientes
router.get('/pending', authenticateToken, async (req, res) => {
  try {
    const pendingCommands = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM commands WHERE user_id = ? AND status = "pending" ORDER BY created_at DESC',
        [req.user.userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
    res.json(pendingCommands);
  } catch (error) {
    console.error('Error obteniendo comandos pendientes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener historial de comandos del usuario
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const commands = await new Promise((resolve, reject) => {
      db.all(
        `SELECT c.*, d.name as device_name, d.model as device_model
         FROM commands c 
         LEFT JOIN devices d ON c.device_id = d.id 
         WHERE c.user_id = ? 
         ORDER BY c.created_at DESC 
         LIMIT ? OFFSET ?`,
        [req.user.userId, parseInt(limit), parseInt(offset)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json(commands);
  } catch (error) {
    console.error('Error obteniendo comandos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Enviar comando a dispositivo específico
router.post('/send', authenticateToken, async (req, res) => {
  try {
    console.log('Recibida petición POST /send con body:', req.body);
    
    const { deviceId, commandType, commandData } = req.body;

    if (!deviceId || !commandType) {
      return res.status(400).json({ error: 'deviceId y commandType son requeridos' });
    }

    // Verificar que el dispositivo pertenece al usuario (SIN FILTRAR POR STATUS)
    const device = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM devices WHERE id = ? AND user_id = ?',
        [deviceId, req.user.userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!device) {
      // DEBUG: Listar todos los dispositivos del usuario para debug
      const allDevices = await new Promise((resolve, reject) => {
        db.all(
          'SELECT id, name, status FROM devices WHERE user_id = ?',
          [req.user.userId],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
          }
        );
      });
      
      console.log(`Dispositivos disponibles para usuario ${req.user.userId}:`, allDevices);
      console.log(`Dispositivo buscado: ${deviceId}`);
      
      return res.status(404).json({ error: 'Dispositivo no encontrado' });
    }

    console.log(`Dispositivo encontrado: ${device.name} (${device.status})`);

    // Insertar comando en la base de datos - AGREGADO client_id
    const commandId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO commands (user_id, device_id, command_type, command_data, status, client_id) VALUES (?, ?, ?, ?, ?, ?)',
        [req.user.userId, deviceId, commandType, JSON.stringify(commandData || {}), 'pending', req.user.userId],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    console.log(`Comando guardado en BD con ID: ${commandId}`);

    // Preparar comando para WebSocket
    const command = {
      id: commandId,
      deviceId,
      commandType,
      commandData: commandData || {},
      timestamp: new Date().toISOString()
    };

    // Enviar comando via WebSocket SIEMPRE (no importa si está connected u offline)
    console.log(`Enviando comando ${commandType} a dispositivo ${deviceId} del usuario ${req.user.userId}`);
    
    const io = req.app.get('io');
    
    if (io) {
      io.to(`user_${req.user.userId}`).emit('execute_command', command);
      console.log(`Comando enviado via WebSocket a sala user_${req.user.userId}`);
    } else {
      console.error('No se pudo obtener la instancia de io');
    }

    res.status(201).json({
      message: 'Comando enviado exitosamente',
      commandId,
      command
    });

  } catch (error) {
    console.error('Error enviando comando:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar resultado de comando
router.put('/:commandId/result', authenticateToken, async (req, res) => {
  try {
    const { commandId } = req.params;
    const { status, result } = req.body;

    // Verificar que el comando pertenece al usuario
    const command = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM commands WHERE id = ? AND user_id = ?',
        [commandId, req.user.userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!command) {
      return res.status(404).json({ error: 'Comando no encontrado' });
    }

    // Actualizar comando
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE commands SET status = ?, result = ?, executed_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, JSON.stringify(result), commandId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: 'Resultado actualizado exitosamente' });
  } catch (error) {
    console.error('Error actualizando resultado:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Comandos predefinidos para Spotify
router.get('/spotify-templates', authenticateToken, (req, res) => {
  const templates = [
    {
      id: 'spotify_play',
      name: 'Iniciar Reproducción',
      description: 'Inicia la reproducción de Spotify con playlist',
      commandType: 'spotify_play',
      requiredParams: ['playlistUrl']
    },
    {
      id: 'spotify_stop',
      name: 'Detener Reproducción',
      description: 'Detiene toda la reproducción y cierra apps',
      commandType: 'spotify_stop',
      requiredParams: []
    },
    {
      id: 'spotify_next',
      name: 'Siguiente Canción',
      description: 'Cambia a la siguiente canción',
      commandType: 'spotify_next',
      requiredParams: []
    },
    {
      id: 'take_screenshot',
      name: 'Captura de Pantalla',
      description: 'Toma una captura de pantalla de todos los dispositivos',
      commandType: 'screenshot',
      requiredParams: []
    },
    {
      id: 'device_info',
      name: 'Información de Dispositivos',
      description: 'Obtiene información actualizada de los dispositivos',
      commandType: 'device_info',
      requiredParams: []
    }
  ];

  res.json(templates);
});

module.exports = router;