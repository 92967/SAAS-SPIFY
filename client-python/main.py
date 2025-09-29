#!/usr/bin/env python3
import os
import sys
import time
import signal
from websocket_client import WebSocketClient

def signal_handler(sig, frame):
    """Manejar Ctrl+C para cerrar gracefully"""
    print("\nDeteniendo cliente...")
    if 'client' in globals():
        client.stop()
    sys.exit(0)

def check_dependencies():
    """Verificar que ADB esté disponible"""
    try:
        import subprocess
        result = subprocess.run(["adb", "version"], capture_output=True, text=True)
        if result.returncode == 0:
            print(f"ADB disponible: {result.stdout.split()[0]}")
            return True
        else:
            print("Error: ADB no encontrado")
            return False
    except FileNotFoundError:
        print("Error: ADB no está instalado o no está en PATH")
        return False

def main():
    print("=" * 50)
    print("CLIENTE PYTHON - SPOTIFY DEVICE CONTROL")
    print("=" * 50)
    
    # Verificar dependencias
    if not check_dependencies():
        print("Instala ADB y asegúrate de que esté en PATH")
        return
    
    # Configurar manejador de señales
    signal.signal(signal.SIGINT, signal_handler)
    
    # Crear e iniciar cliente
    client = WebSocketClient()
    
    print("Iniciando cliente...")
    if client.start():
        print("Cliente iniciado correctamente")
        print("Presiona Ctrl+C para detener")
        
        try:
            # Mantener cliente corriendo
            while client.running:
                time.sleep(1)
        except KeyboardInterrupt:
            pass
    else:
        print("Error iniciando cliente")
    
    # Cleanup
    client.stop()
    print("Cliente detenido")

if __name__ == "__main__":
    main()