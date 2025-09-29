import socketio
import time
import threading
import socket
from adb_manager import ADBManager
from api_client import APIClient
from command_executor import CommandExecutor
from config import WS_URL, CLIENT_ID, CLIENT_NAME

class WebSocketClient:
    def __init__(self):
        self.sio = socketio.Client()
        self.adb = ADBManager()
        self.api = APIClient()
        self.executor = CommandExecutor(self.adb)
        self.running = False
        self.setup_handlers()
        
    def setup_handlers(self):
        """Configurar manejadores de eventos WebSocket"""
        
        @self.sio.event
        def connect():
            print("Conectado al servidor WebSocket")
            self.on_connect()
        
        @self.sio.event
        def disconnect():
            print("Desconectado del servidor WebSocket")
        
        @self.sio.event
        def execute_command(data):
            print(f"Comando recibido: {data}")
            self.handle_command(data)
        
        @self.sio.event
        def connect_error(data):
            print(f"Error de conexión WebSocket: {data}")
    
    def get_local_ip(self) -> str:
        """Obtener IP local"""
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            s.close()
            return ip
        except:
            return "127.0.0.1"
    
    def on_connect(self):
        """Maneja la conexión inicial"""
        try:
            # Obtener dispositivos
            devices = self.adb.get_devices()
            
            # Enviar datos de conexión
            self.sio.emit('client_connect', {
                'clientId': CLIENT_ID,
                'name': CLIENT_NAME,
                'devices': devices,
                'ip': self.get_local_ip()
            })
            
            # Actualizar dispositivos en la API
            self.api.update_devices(CLIENT_ID, devices)
            
            print(f"Cliente conectado: {CLIENT_NAME} con {len(devices)} dispositivos")
            
        except Exception as e:
            print(f"Error en conexión inicial: {e}")
    
    def handle_command(self, command_data):
        """Manejar comando recibido"""
        try:
            # Ejecutar comando
            result = self.executor.execute_command(command_data)
            
            # Determinar estado
            status = "completed" if result.get("success") else "failed"
            
            # Enviar resultado via WebSocket
            self.sio.emit('command_result', {
                'commandId': command_data.get('id'),
                'clientId': CLIENT_ID,
                'deviceId': command_data.get('deviceId'),
                'status': status,
                'result': result,
                'timestamp': time.time()
            })
            
            # Enviar resultado via API REST
            if command_data.get('id'):
                self.api.send_command_result(
                    command_data.get('id'),
                    status,
                    result
                )
            
        except Exception as e:
            print(f"Error manejando comando: {e}")
    
    def start(self):
        """Iniciar cliente"""
        try:
            # Login en la API
            if not self.api.login():
                print("Error en login, no se puede continuar")
                return False
            
            # Registrar cliente
            self.api.register_client(
                CLIENT_ID, 
                CLIENT_NAME, 
                self.get_local_ip()
            )
            
            # Conectar WebSocket
            self.sio.connect(WS_URL, auth={'token': self.api.token})
            
            self.running = True
            
            # Hilo para actualizar dispositivos periódicamente
            update_thread = threading.Thread(target=self.periodic_update)
            update_thread.daemon = True
            update_thread.start()
            
            return True
            
        except Exception as e:
            print(f"Error iniciando cliente: {e}")
            return False
    
    def periodic_update(self):
        """Actualizar dispositivos cada 30 segundos"""
        while self.running:
            try:
                time.sleep(30)
                devices = self.adb.get_devices()
                self.api.update_devices(CLIENT_ID, devices)
                print(f"Dispositivos actualizados: {len(devices)}")
            except Exception as e:
                print(f"Error en actualización periódica: {e}")
    
    def stop(self):
        """Detener cliente"""
        self.running = False
        if self.sio.connected:
            self.sio.disconnect()
        print("Cliente detenido")