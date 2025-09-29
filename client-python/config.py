# 1. config.py
cat > config.py << 'EOF'
import os
import uuid

SERVER_URL = "http://217.160.204.113"
WS_URL = "http://217.160.204.113"
CLIENT_ID = str(uuid.uuid4())
CLIENT_NAME = f"Cliente-{os.getenv('USER', 'local')}"
EMAIL = "test@ejemplo.com"
PASSWORD = "123456"

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SCREENSHOTS_DIR = os.path.join(SCRIPT_DIR, "screenshots")
TEMPLATES_DIR = os.path.join(SCRIPT_DIR, "templates")

os.makedirs(SCREENSHOTS_DIR, exist_ok=True)
os.makedirs(TEMPLATES_DIR, exist_ok=True)

COORDINATES = {
    "tap_play_x": 624,
    "tap_play_y": 738,
    "tap_bottom_x": 360,
    "tap_bottom_y": 1415,
    "tap_loop_x": 660,
    "tap_loop_y": 1270
}

DEFAULT_PLAYLIST = "https://open.spotify.com/playlist/6QFDpjsvNyK1MTqNZUuB1f?si=UwykKLsMSC-8SlfIw8zigg&pi=uu_O_C55RYi2C"
EOF

# 2. requirements.txt
cat > requirements.txt << 'EOF'
websocket-client==1.6.1
requests==2.31.0
opencv-python==4.8.0.74
python-socketio==5.8.0
EOF

# 3. api_client.py
cat > api_client.py << 'EOF'
import requests
import json
from config import SERVER_URL, EMAIL, PASSWORD

class APIClient:
    def __init__(self):
        self.token = None
        self.session = requests.Session()
        
    def login(self):
        try:
            response = self.session.post(
                f"{SERVER_URL}/api/auth/login",
                json={"email": EMAIL, "password": PASSWORD}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.token = data["token"]
                self.session.headers.update({
                    "Authorization": f"Bearer {self.token}"
                })
                print(f"Login exitoso: {data['user']['name']}")
                return True
            else:
                print(f"Error login: {response.json()}")
                return False
        except Exception as e:
            print(f"Error conectando al servidor: {e}")
            return False
    
    def register_client(self, client_id, name, ip):
        try:
            response = self.session.post(
                f"{SERVER_URL}/api/devices/clients",
                json={"name": name, "ipAddress": ip}
            )
            return response.status_code == 201
        except Exception as e:
            print(f"Error registrando cliente: {e}")
            return False
    
    def update_devices(self, client_id, devices):
        try:
            response = self.session.put(
                f"{SERVER_URL}/api/devices/clients/{client_id}/devices",
                json={"devices": devices}
            )
            return response.status_code == 200
        except Exception as e:
            print(f"Error actualizando dispositivos: {e}")
            return False
EOF

# 4. main.py simple
cat > main.py << 'EOF'
#!/usr/bin/env python3
import time
import sys
from api_client import APIClient
from config import CLIENT_NAME, SERVER_URL

def main():
    print("=" * 50)
    print("CLIENTE PYTHON - SPOTIFY DEVICE CONTROL")
    print("=" * 50)
    print(f"Cliente: {CLIENT_NAME}")
    print(f"Servidor: {SERVER_URL}")
    
    # Crear cliente API
    api = APIClient()
    
    print("Conectando al servidor...")
    if api.login():
        print("Cliente conectado correctamente")
        print("Presiona Ctrl+C para detener")
        
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\nCliente detenido")
    else:
        print("Error conectando al servidor")

if __name__ == "__main__":
    main()
EOF

chmod +x main.py