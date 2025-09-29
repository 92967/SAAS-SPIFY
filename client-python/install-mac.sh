#!/bin/bash
set -e

echo "=================================================="
echo "SPOTIFY DEVICE CONTROL - INSTALADOR MACOS"
echo "=================================================="

# Verificar macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "ERROR: Este instalador es solo para macOS"
    exit 1
fi

# Crear directorio de instalación
INSTALL_DIR="$HOME/SpotifyDeviceControl"
echo "Creando directorio: $INSTALL_DIR"
mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"

# Verificar/instalar Homebrew
if ! command -v brew &> /dev/null; then
    echo "Instalando Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# Verificar/instalar Python3
if ! command -v python3 &> /dev/null; then
    echo "Instalando Python3..."
    brew install python3
fi

# Verificar/instalar ADB
if ! command -v adb &> /dev/null; then
    echo "Instalando Android Platform Tools..."
    brew install android-platform-tools
fi

# Instalar dependencias Python
echo "Instalando dependencias Python..."
pip3 install websocket-client requests opencv-python python-socketio

# Crear directorios
mkdir -p templates screenshots

# Crear script de lanzamiento
cat > run.sh << 'INNER_EOF'
#!/bin/bash
cd "$(dirname "$0")"
echo "Iniciando Spotify Device Control..."
python3 main.py
INNER_EOF

chmod +x run.sh

echo ""
echo "=================================================="
echo "INSTALACIÓN COMPLETADA"
echo "=================================================="
echo ""
echo "Para ejecutar el cliente:"
echo "  1. Conecta dispositivos Android por USB"
echo "  2. Ejecuta: ./run.sh"
echo ""
echo "Asegúrate de habilitar depuración USB en tus dispositivos"
echo ""
