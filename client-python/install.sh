#!/bin/bash
# Script de instalación del cliente Python

echo "=========================================="
echo "INSTALANDO CLIENTE PYTHON"
echo "=========================================="

# Verificar Python
if ! command -v python3 &> /dev/null; then
    echo "Error: Python3 no está instalado"
    exit 1
fi

# Verificar pip
if ! command -v pip3 &> /dev/null; then
    echo "Instalando pip..."
    sudo apt update
    sudo apt install -y python3-pip
fi

# Instalar dependencias del sistema
echo "Instalando dependencias del sistema..."
sudo apt update
sudo apt install -y android-tools-adb python3-opencv

# Instalar dependencias Python
echo "Instalando dependencias Python..."
pip3 install -r requirements.txt

# Hacer ejecutable el script principal
chmod +x main.py

# Crear directorio templates si no existe
mkdir -p templates

echo "=========================================="
echo "INSTALACIÓN COMPLETADA"
echo "=========================================="
echo "Para ejecutar el cliente:"
echo "  python3 main.py"
echo ""
echo "Asegúrate de:"
echo "1. Tener dispositivos Android conectados por USB"
echo "2. Habilitar depuración USB en los dispositivos"
echo "3. Copiar play_ref.png a la carpeta templates/"
echo "=========================================="