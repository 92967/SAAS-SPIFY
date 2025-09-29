import React, { useState, useEffect } from 'react';
import { commands } from '../../services/api';

const DevicePanel = ({ selectedDevices, allDevices, onRefresh }) => {
  const [commandTemplates, setCommandTemplates] = useState([]);
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCommandTemplates();
  }, []);

  const loadCommandTemplates = async () => {
    try {
      const response = await commands.getTemplates();
      setCommandTemplates(response.data);
    } catch (error) {
      console.error('Error cargando plantillas:', error);
    }
  };

  const sendCommand = async (commandType, commandData = {}) => {
    if (selectedDevices.length === 0) {
      alert('Selecciona al menos un dispositivo');
      return;
    }

    const connectedDevices = selectedDevices.filter(deviceId => {
      const device = allDevices.find(d => d.id === deviceId);
      return device && device.status === 'connected';
    });

    if (connectedDevices.length === 0) {
      alert('No hay dispositivos conectados seleccionados');
      return;
    }

    setLoading(true);
    
    try {
      const promises = connectedDevices.map(deviceId => 
        commands.send(deviceId, commandType, commandData)
      );
      
      await Promise.all(promises);
      
      // Notificación moderna
      showNotification(`Comando "${commandType}" enviado a ${connectedDevices.length} dispositivo(s)`, 'success');
      
      if (onRefresh) {
        setTimeout(onRefresh, 1000);
      }
    } catch (error) {
      console.error('Error enviando comando:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Error desconocido';
      showNotification(`Error: ${errorMessage}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type) => {
    // Crear notificación temporal
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 15px 20px;
      border-radius: 8px;
      color: white;
      font-weight: 500;
      z-index: 1000;
      animation: slideIn 0.3s ease;
      background: ${type === 'success' ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' : 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)'};
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
    `;
    notification.textContent = message;
    
    // Agregar estilos de animación
    if (!document.querySelector('#notification-styles')) {
      const styles = document.createElement('style');
      styles.id = 'notification-styles';
      styles.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
      document.head.appendChild(styles);
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
  };

  const getSelectedDevicesInfo = () => {
    const devices = selectedDevices.map(id => allDevices.find(d => d.id === id)).filter(Boolean);
    const connected = devices.filter(d => d.status === 'connected').length;
    return { total: devices.length, connected };
  };

  const getCommandIcon = (commandType) => {
    const icons = {
      spotify_play: '▶️',
      spotify_stop: '⏹️',
      spotify_next: '⏭️',
      screenshot: '📸',
      device_info: '📋'
    };
    return icons[commandType] || '🎵';
  };

  const getCommandGradient = (commandType) => {
    const gradients = {
      spotify_play: 'linear-gradient(135deg, #1db954 0%, #1ed760 100%)',
      spotify_stop: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
      spotify_next: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      screenshot: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      device_info: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
    };
    return gradients[commandType] || 'linear-gradient(135deg, #6c757d 0%, #495057 100%)';
  };

  const deviceInfo = getSelectedDevicesInfo();

  return (
    <div style={{ 
      background: 'white', 
      padding: '30px', 
      borderRadius: '16px', 
      boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
      border: '1px solid rgba(0,0,0,0.05)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Fondo decorativo */}
      <div style={{
        position: 'absolute',
        top: '-50%',
        right: '-20%',
        width: '200px',
        height: '200px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '50%',
        opacity: 0.05,
        transform: 'rotate(45deg)'
      }}></div>
      
      <h3 style={{ 
        margin: '0 0 25px 0',
        color: '#333',
        fontSize: '22px',
        fontWeight: '700',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        🎛️ Panel de Control
      </h3>
      
      {/* Info de dispositivos seleccionados */}
      <div style={{ 
        marginBottom: '25px', 
        padding: '20px', 
        background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
        borderRadius: '12px',
        border: '1px solid rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '16px' }}>📱</span>
            <strong style={{ color: '#333' }}>Dispositivos seleccionados:</strong> 
            <span style={{ 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              {deviceInfo.total}
            </span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '16px' }}>🟢</span>
            <span style={{ color: '#666' }}>Conectados:</span>
            <span style={{ 
              background: deviceInfo.connected > 0 
                ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
                : 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              {deviceInfo.connected}
            </span>
          </div>
        </div>
      </div>

      {/* URL de playlist */}
      <div style={{ marginBottom: '25px' }}>
        <label style={{ 
          display: 'block', 
          marginBottom: '8px', 
          fontWeight: '600',
          color: '#333',
          fontSize: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          🎵 URL de Playlist de Spotify:
        </label>
        <div style={{ position: 'relative' }}>
          <input
            type="url"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            placeholder="https://open.spotify.com/playlist/..."
            style={{ 
              width: '100%', 
              padding: '12px 45px 12px 15px', 
              border: '2px solid #e9ecef', 
              borderRadius: '12px',
              fontSize: '14px',
              transition: 'all 0.3s ease',
              background: '#f8f9fa',
              outline: 'none'
            }}
            onFocus={(e) => {
              e.target.style.border = '2px solid #667eea';
              e.target.style.background = 'white';
              e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.border = '2px solid #e9ecef';
              e.target.style.background = '#f8f9fa';
              e.target.style.boxShadow = 'none';
            }}
          />
          <div style={{
            position: 'absolute',
            right: '15px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '18px'
          }}>
            🔗
          </div>
        </div>
      </div>

      {/* Botones de comandos modernos */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={{ 
          margin: '0 0 15px 0',
          color: '#333',
          fontSize: '16px',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          ⚡ Comandos Disponibles:
        </h4>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: '15px' 
        }}>
          {commandTemplates.map(template => (
            <button
              key={template.id}
              onClick={() => {
                const commandData = template.requiredParams?.includes('playlistUrl') 
                  ? { playlistUrl } 
                  : {};
                
                if (template.requiredParams?.includes('playlistUrl') && !playlistUrl) {
                  showNotification('Introduce una URL de playlist válida', 'error');
                  return;
                }
                
                sendCommand(template.commandType, commandData);
              }}
              disabled={loading || deviceInfo.connected === 0}
              style={{
                padding: '20px',
                background: loading || deviceInfo.connected === 0 
                  ? 'linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%)'
                  : getCommandGradient(template.commandType),
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: loading || deviceInfo.connected === 0 ? 'not-allowed' : 'pointer',
                textAlign: 'left',
                opacity: loading || deviceInfo.connected === 0 ? 0.6 : 1,
                transition: 'all 0.3s ease',
                boxShadow: loading || deviceInfo.connected === 0 
                  ? 'none'
                  : '0 4px 15px rgba(0,0,0,0.2)',
                transform: 'translateY(0)',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseOver={(e) => {
                if (!loading && deviceInfo.connected > 0) {
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
                }
              }}
              onMouseOut={(e) => {
                if (!loading && deviceInfo.connected > 0) {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <span style={{ fontSize: '24px' }}>{getCommandIcon(template.commandType)}</span>
                <strong style={{ fontSize: '16px', fontWeight: '600' }}>{template.name}</strong>
              </div>
              <small style={{ 
                fontSize: '13px', 
                opacity: 0.9,
                lineHeight: '1.4'
              }}>
                {template.description}
              </small>
              
              {/* Efecto de brillo */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: '-100%',
                width: '100%',
                height: '100%',
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                transition: 'left 0.5s ease',
                ...(loading ? {} : {})
              }}></div>
            </button>
          ))}
        </div>
      </div>

      {/* Loading state moderno */}
      {loading && (
        <div style={{ 
          marginTop: '20px', 
          textAlign: 'center',
          padding: '20px',
          background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
          borderRadius: '12px',
          border: '1px solid rgba(0,0,0,0.05)'
        }}>
          <div style={{
            display: 'inline-block',
            width: '20px',
            height: '20px',
            border: '3px solid #e9ecef',
            borderTop: '3px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginRight: '10px'
          }}></div>
          <span style={{ color: '#666', fontWeight: '500' }}>Enviando comandos...</span>
        </div>
      )}

      {/* Debug info mejorada */}
      {process.env.NODE_ENV === 'development' && (
        <details style={{ 
          marginTop: '20px', 
          fontSize: '12px', 
          color: '#666',
          background: '#f8f9fa',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <summary style={{ cursor: 'pointer', fontWeight: '600', marginBottom: '10px' }}>
            Debug Info
          </summary>
          <pre style={{ 
            background: 'white',
            padding: '10px',
            borderRadius: '4px',
            border: '1px solid #dee2e6',
            overflow: 'auto',
            fontSize: '11px'
          }}>
            {JSON.stringify({ 
              selectedDevices, 
              connectedDevices: selectedDevices.filter(id => {
                const device = allDevices.find(d => d.id === id);
                return device && device.status === 'connected';
              }) 
            }, null, 2)}
          </pre>
        </details>
      )}
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default DevicePanel;