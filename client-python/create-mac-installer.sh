#!/bin/bash
# Crear instalador .pkg para macOS

echo "Creando instalador macOS..."

# Crear estructura de paquete
mkdir -p mac-installer/payload/Applications/SpotifyDeviceControl
mkdir -p mac-installer/scripts

# Copiar archivos del cliente
cp *.py mac-installer/payload/Applications/SpotifyDeviceControl/
cp requirements.txt mac-installer/payload/Applications/SpotifyDeviceControl/
mkdir -p mac-installer/payload/Applications/SpotifyDeviceControl/templates
mkdir -p mac-installer/payload/Applications/SpotifyDeviceControl/screenshots

# Crear script de instalación
cat > mac-installer/scripts/postinstall << 'SCRIPT_EOF'
#!/bin/bash
cd /Applications/SpotifyDeviceControl

# Instalar Homebrew si no existe
if ! command -v brew &> /dev/null; then
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# Instalar dependencias
brew install python3 android-platform-tools
pip3 install -r requirements.txt

# Crear launcher
cat > /Applications/SpotifyDeviceControl/launch.command << 'LAUNCHER_EOF'
#!/bin/bash
cd "$(dirname "$0")"
python3 main.py
LAUNCHER_EOF

chmod +x /Applications/SpotifyDeviceControl/launch.command

echo "Instalación completada"
SCRIPT_EOF

chmod +x mac-installer/scripts/postinstall

# Crear el paquete
pkgbuild --root mac-installer/payload \
         --scripts mac-installer/scripts \
         --identifier com.spotify.devicecontrol \
         --version 1.0 \
         SpotifyDeviceControl-Mac.pkg

echo "Instalador creado: SpotifyDeviceControl-Mac.pkg"
