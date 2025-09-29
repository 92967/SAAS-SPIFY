import subprocess
import time
import os
import cv2
import numpy as np
from typing import List, Dict, Optional
from config import SCREENSHOTS_DIR, TEMPLATES_DIR, COORDINATES

class ADBManager:
    def __init__(self):
        self.devices = []
        self.restart_adb()
        
    def restart_adb(self):
        """Reiniciar servidor ADB"""
        try:
            subprocess.run(["adb", "kill-server"], capture_output=True)
            time.sleep(3)
            subprocess.run(["adb", "start-server"], capture_output=True)
            print("ADB reiniciado correctamente")
        except Exception as e:
            print(f"Error reiniciando ADB: {e}")
    
    def get_devices(self) -> List[Dict]:
        """Obtener lista de dispositivos conectados"""
        try:
            result = subprocess.run(
                ["adb", "devices"], 
                capture_output=True, 
                text=True
            )
            
            devices = []
            lines = result.stdout.strip().split('\n')[1:]  # Saltar header
            
            for line in lines:
                if '\tdevice' in line:
                    device_id = line.split('\t')[0]
                    device_info = self.get_device_info(device_id)
                    devices.append({
                        'id': device_id,
                        'name': device_info.get('name', device_id),
                        'model': device_info.get('model', 'Unknown'),
                        'androidVersion': device_info.get('android_version', 'Unknown'),
                        'status': 'connected'
                    })
            
            self.devices = devices
            return devices
            
        except Exception as e:
            print(f"Error obteniendo dispositivos: {e}")
            return []
    
    def get_device_info(self, device_id: str) -> Dict:
        """Obtener información de un dispositivo específico"""
        try:
            # Obtener modelo
            model_result = subprocess.run(
                ["adb", "-s", device_id, "shell", "getprop", "ro.product.model"],
                capture_output=True, text=True
            )
            model = model_result.stdout.strip()
            
            # Obtener versión Android
            version_result = subprocess.run(
                ["adb", "-s", device_id, "shell", "getprop", "ro.build.version.release"],
                capture_output=True, text=True
            )
            version = version_result.stdout.strip()
            
            return {
                'name': model,
                'model': model,
                'android_version': version
            }
            
        except Exception as e:
            print(f"Error obteniendo info del dispositivo {device_id}: {e}")
            return {}
    
    def take_screenshot(self, device_id: str) -> Optional[str]:
        """Tomar captura de pantalla"""
        try:
            filename = f"screenshot_{device_id}_{int(time.time())}.png"
            filepath = os.path.join(SCREENSHOTS_DIR, filename)
            
            with open(filepath, "wb") as f:
                subprocess.run(
                    ["adb", "-s", device_id, "exec-out", "screencap", "-p"],
                    stdout=f
                )
            
            return filepath
            
        except Exception as e:
            print(f"Error tomando captura en {device_id}: {e}")
            return None
    
    def tap(self, device_id: str, x: int, y: int):
        """Hacer tap en coordenadas específicas"""
        try:
            subprocess.run([
                "adb", "-s", device_id, "shell", "input", "tap", str(x), str(y)
            ])
            print(f"Tap en {device_id}: ({x}, {y})")
        except Exception as e:
            print(f"Error haciendo tap en {device_id}: {e}")
    
    def open_spotify_playlist(self, device_id: str, playlist_url: str):
        """Abrir playlist de Spotify"""
        try:
            subprocess.run([
                "adb", "-s", device_id, "shell", "am", "start",
                "-a", "android.intent.action.VIEW",
                "-d", playlist_url
            ])
            print(f"Abriendo playlist en {device_id}")
            time.sleep(7)  # Esperar a que cargue
        except Exception as e:
            print(f"Error abriendo Spotify en {device_id}: {e}")
    
    def close_apps(self, device_id: str):
        """Cerrar aplicaciones (multitarea)"""
        try:
            # Abrir multitarea
            subprocess.run([
                "adb", "-s", device_id, "shell", "input", "keyevent", "KEYCODE_APP_SWITCH"
            ])
            time.sleep(1)
            
            # Swipe para cerrar apps
            subprocess.run([
                "adb", "-s", device_id, "shell", "input", "swipe", "500", "1000", "500", "300"
            ])
            time.sleep(1)
            
            # Volver al home
            subprocess.run([
                "adb", "-s", device_id, "shell", "input", "keyevent", "KEYCODE_HOME"
            ])
            print(f"Apps cerradas en {device_id}")
            
        except Exception as e:
            print(f"Error cerrando apps en {device_id}: {e}")
    
    def media_next(self, device_id: str):
        """Siguiente canción"""
        try:
            subprocess.run([
                "adb", "-s", device_id, "shell", "input", "keyevent", "KEYCODE_MEDIA_NEXT"
            ])
            print(f"Siguiente canción en {device_id}")
        except Exception as e:
            print(f"Error cambiando canción en {device_id}: {e}")
    
    def detect_and_tap_play(self, device_id: str) -> bool:
        """Detectar y pulsar botón play usando OpenCV"""
        try:
            # Tomar captura
            screenshot_path = self.take_screenshot(device_id)
            if not screenshot_path:
                return False
            
            # Cargar imagen y template
            img = cv2.imread(screenshot_path)
            template_path = os.path.join(TEMPLATES_DIR, "play_ref.png")
            
            if not os.path.exists(template_path):
                print(f"Template play_ref.png no encontrado en {TEMPLATES_DIR}")
                return False
            
            template = cv2.imread(template_path)
            
            # Buscar coincidencia
            result = cv2.matchTemplate(img, template, cv2.TM_CCOEFF_NORMED)
            _, max_val, _, max_loc = cv2.minMaxLoc(result)
            
            threshold = 0.8
            if max_val >= threshold:
                x, y = max_loc
                w, h = template.shape[1], template.shape[0]
                center_x = x + w // 2
                center_y = y + h // 2
                
                self.tap(device_id, center_x, center_y)
                print(f"Botón Play detectado y pulsado en {device_id}: ({center_x}, {center_y})")
                
                # Limpiar captura temporal
                os.remove(screenshot_path)
                return True
            else:
                print(f"Botón Play no encontrado en {device_id}")
                os.remove(screenshot_path)
                return False
                
        except Exception as e:
            print(f"Error detectando play en {device_id}: {e}")
            return False