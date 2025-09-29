const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const deviceRoutes = require('./routes/devices');
const commandRoutes = require('./routes/commands');
const { initDatabase } = require('./database/init');
const { authenticateSocket } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middlewares de seguridad
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: "*",
  credentials: true
}));

// Rate limiting específico por tipo de operación
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // Solo 10 intentos de login por IP cada 15 minutos
  message: { error: 'Demasiados intentos de autenticación. Intenta de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const operationLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 1000, // 1000 operaciones por minuto (suficiente para cliente Python)
  message: { error: 'Demasiadas operaciones. Intenta de nuevo en un minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rutas API con rate limiting específico
app.use('/api/auth', authLimiter, authRoutes);           // Protección estricta para auth
app.use('/api/devices', operationLimiter, deviceRoutes); // Protección relajada para devices
app.use('/api/commands', operationLimiter, commandRoutes); // Protección relajada para commands

// Hacer io accesible desde las rutas
app.set('io', io);

// Manejo de WebSocket para comunicación en tiempo real
io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log(`Cliente conectado: ${socket.userId}`);
  
  // Unir al usuario a su sala personal
  socket.join(`user_${socket.userId}`);
  
  // Manejar conexión de dispositivos cliente Python
  socket.on('client_connect', (data) => {
    console.log(`Cliente Python conectado:`, data);
    socket.clientId = data.clientId;
    socket.isPythonClient = true;
    
    // También unir a la sala del usuario para recibir comandos
    socket.join(`user_${socket.userId}`);
    
    // Notificar al dashboard web que hay un cliente conectado
    socket.to(`user_${socket.userId}`).emit('client_status', {
      clientId: data.clientId,
      status: 'connected',
      devices: data.devices
    });
  });
  
  // Manejar comandos desde el dashboard web
  socket.on('send_command', (data) => {
    console.log(`Comando enviado desde web:`, data);
    // Enviar comando a todos los clientes Python del usuario
    io.to(`user_${socket.userId}`).emit('execute_command', data);
  });
  
  // Respuesta del cliente Python después de ejecutar comando
  socket.on('command_result', (data) => {
    console.log(`Resultado del comando:`, data);
    // Enviar resultado al dashboard del usuario
    io.to(`user_${socket.userId}`).emit('command_response', data);
  });
  
  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.userId}`);
    if (socket.clientId && socket.isPythonClient) {
      socket.to(`user_${socket.userId}`).emit('client_status', {
        clientId: socket.clientId,
        status: 'disconnected'
      });
    }
  });
});

// Ruta de health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Algo salió mal!' });
});

// Inicializar base de datos y servidor
const PORT = process.env.PORT || 5000;

initDatabase().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Error inicializando la base de datos:', err);
  process.exit(1);
});

module.exports = { app, io };