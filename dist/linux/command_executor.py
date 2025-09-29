import time
import os
from typing import Dict, List
from adb_manager import ADBManager
from config import DEFAULT_PLAYLIST, COORDINATES

class CommandExecutor:
    def __init__(self, adb_manager: ADBManager):
        self.adb = adb_manager
        
    def execute_command(self, command: Dict) -> Dict:
        """Ejecutar comando recibido del servidor"""
        command_type = command.get("commandType")
        device_id = command.get("deviceId")
        command_data = command.get("commandData", {})
        
        print(f"Ejecutando comando {command_type} en dispositivo {device_id}")
        
        try:
            if command_type == "spotify_play":
                return self.spotify_play(device_id, command_data)
            elif command_type == "spotify_stop":
                return self.spotify_stop(device_id)
            elif command_type == "spotify_next":
                return self.spotify_next(device_id)
            elif command_type == "screenshot":
                return self.take_screenshot(device_id)
            elif command_type == "device_info":
                return self.get_device_info(device_id)
            else:
                return {
                    "success": False,
                    "message": f"Comando no reconocido: {command_type}"
                }
                
        except Exception as e:
            return {
                "success": False,
                "message": f"Error ejecutando comando: {str(e)}"
            }
    
    def spotify_play(self, device_id: str, command_data: Dict) -> Dict:
        """Iniciar reproducción de Spotify"""
        try:
            playlist_url = command_data.get("playlistUrl", DEFAULT_PLAYLIST)
            
            # Cerrar apps
            self.adb.close_apps(device_id)
            time.sleep(2)
            
            # Abrir Spotify con playlist
            self.adb.open_spotify_playlist(device_id, playlist_url)
            time.sleep(5)
            
            # Detectar y pulsar play
            play_found = self.adb.detect_and_tap_play(device_id)
            
            if not play_found:
                # Fallback: usar coordenadas fijas
                self.adb.tap(device_id, COORDINATES["tap_play_x"], COORDINATES["tap_play_y"])
            
            time.sleep(2)
            
            # Tap en parte inferior para abrir canción
            self.adb.tap(device_id, COORDINATES["tap_bottom_x"], COORDINATES["tap_bottom_y"])
            time.sleep(2)
            
            return {
                "success": True,
                "message": f"Spotify iniciado en {device_id}",
                "playlist": playlist_url,
                "play_detected": play_found
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Error iniciando Spotify: {str(e)}"
            }
    
    def spotify_stop(self, device_id: str) -> Dict:
        """Detener reproducción y cerrar apps"""
        try:
            self.adb.close_apps(device_id)
            
            return {
                "success": True,
                "message": f"Spotify detenido en {device_id}"
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Error deteniendo Spotify: {str(e)}"
            }
    
    def spotify_next(self, device_id: str) -> Dict:
        """Siguiente canción"""
        try:
            self.adb.media_next(device_id)
            
            return {
                "success": True,
                "message": f"Siguiente canción en {device_id}"
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Error cambiando canción: {str(e)}"
            }
    
    def take_screenshot(self, device_id: str) -> Dict:
        """Tomar captura de pantalla"""
        try:
            screenshot_path = self.adb.take_screenshot(device_id)
            
            if screenshot_path:
                return {
                    "success": True,
                    "message": f"Captura tomada en {device_id}",
                    "screenshot_path": screenshot_path
                }
            else:
                return {
                    "success": False,
                    "message": f"Error tomando captura en {device_id}"
                }
                
        except Exception as e:
            return {
                "success": False,
                "message": f"Error en captura: {str(e)}"
            }
    
    def get_device_info(self, device_id: str) -> Dict:
        """Obtener información del dispositivo"""
        try:
            devices = self.adb.get_devices()
            device_info = next((d for d in devices if d['id'] == device_id), None)
            
            if device_info:
                return {
                    "success": True,
                    "message": "Información obtenida",
                    "device_info": device_info
                }
            else:
                return {
                    "success": False,
                    "message": f"Dispositivo {device_id} no encontrado"
                }
                
        except Exception as e:
            return {
                "success": False,
                "message": f"Error obteniendo info: {str(e)}"
            }