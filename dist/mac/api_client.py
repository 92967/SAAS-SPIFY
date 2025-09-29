import requests
import json
from typing import Optional, Dict
from config import SERVER_URL, EMAIL, PASSWORD

class APIClient:
    def __init__(self):
        self.token = None
        self.session = requests.Session()
        
    def login(self) -> bool:
        """Autenticarse con el servidor"""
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
    
    def register_client(self, client_id: str, name: str, ip: str) -> bool:
        """Registrar este cliente en el servidor"""
        try:
            response = self.session.post(
                f"{SERVER_URL}/api/devices/clients",
                json={
                    "clientId": client_id,
                    "name": name,
                    "ipAddress": ip
                }
            )
            
            if response.status_code == 201:
                print(f"Cliente registrado: {name}")
                return True
            else:
                print(f"Error registrando cliente: {response.text}")
                return False
                
        except Exception as e:
            print(f"Error registrando cliente: {e}")
            return False
    
    def update_devices(self, client_id: str, devices: list) -> bool:
        """Actualizar lista de dispositivos del cliente"""
        try:
            response = self.session.put(
                f"{SERVER_URL}/api/devices/clients/{client_id}/devices",
                json={"devices": devices}
            )
            
            if response.status_code == 200:
                print(f"Dispositivos actualizados: {len(devices)} dispositivos")
                return True
            else:
                print(f"Error actualizando dispositivos: {response.text}")
                return False
                
        except Exception as e:
            print(f"Error actualizando dispositivos: {e}")
            return False
    
    def send_command_result(self, command_id: str, status: str, result: dict) -> bool:
        """Enviar resultado de comando ejecutado"""
        try:
            response = self.session.put(
                f"{SERVER_URL}/api/commands/{command_id}/result",
                json={"status": status, "result": result}
            )
            
            if response.status_code == 200:
                print(f"Resultado enviado para comando {command_id}")
                return True
            else:
                print(f"Error enviando resultado: {response.text}")
                return False
                
        except Exception as e:
            print(f"Error enviando resultado: {e}")
            return False