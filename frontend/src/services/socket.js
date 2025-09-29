import { io } from 'socket.io-client';

const WS_URL = process.env.REACT_APP_WS_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(token) {
    if (this.socket) {
      this.disconnect();
    }

    this.socket = io(WS_URL, {
      auth: {
        token: token
      }
    });

    this.socket.on('connect', () => {
      console.log('WebSocket conectado');
      this.isConnected = true;
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket desconectado');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Error de conexión WebSocket:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Enviar comando a cliente
  sendCommand(data) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send_command', data);
    }
  }

  // Conectar cliente local
  connectClient(clientData) {
    if (this.socket && this.isConnected) {
      this.socket.emit('client_connect', clientData);
    }
  }

  // Escuchar eventos
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

// Singleton
const socketService = new SocketService();
export default socketService;