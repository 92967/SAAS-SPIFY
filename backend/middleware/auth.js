const jwt = require('jsonwebtoken');
const { db } = require('../database/init');

// Middleware para autenticar requests HTTP
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    
    req.user = decoded;
    next();
  });
};

// Middleware para autenticar conexiones WebSocket
const authenticateSocket = (socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Token de acceso requerido'));
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return next(new Error('Token inválido'));
    }
    
    socket.userId = decoded.userId;
    socket.userEmail = decoded.email;
    next();
  });
};

// Middleware para verificar permisos de cliente
const verifyClientAccess = async (req, res, next) => {
  try {
    const { clientId } = req.params;
    const userId = req.user.userId;

    const client = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM clients WHERE id = ? AND user_id = ?',
        [clientId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!client) {
      return res.status(404).json({ error: 'Cliente no encontrado o no tienes acceso' });
    }

    req.client = client;
    next();
  } catch (error) {
    console.error('Error verificando acceso al cliente:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = {
  authenticateToken,
  authenticateSocket,
  verifyClientAccess
};