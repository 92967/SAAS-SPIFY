#!/bin/bash
# Script para crear paquetes de instalación distribibles

cd ~/spotify-saas

echo "Creando paquetes de instalación..."

# Crear directorio de distribución
mkdir -p dist

# Paquete para macOS
echo "Creando paquete macOS..."
mkdir -p dist/mac
cp -r client-python/* dist/mac/
tar -czf dist/spotify-client-mac.tar.gz -C dist mac

# Paquete para Windows  
echo "Creando paquete Windows..."
mkdir -p dist/windows
cp -r client-python/* dist/windows/
zip -r dist/spotify-client-windows.zip dist/windows

# Paquete para Linux
echo "Creando paquete Linux..."
mkdir -p dist/linux
cp -r client-python/* dist/linux/
tar -czf dist/spotify-client-linux.tar.gz -C dist linux

echo "Paquetes creados en ~/spotify-saas/dist/"
ls -la dist/
