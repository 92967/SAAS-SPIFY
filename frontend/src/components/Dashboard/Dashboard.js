import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import DevicePanel from '../DevicePanel/DevicePanel';
import CommandHistory from '../CommandHistory/CommandHistory';
import { devices } from '../../services/api';
import socketService from '../../services/socket';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [userDevices, setUserDevices] = useState([]);
  const [deviceStats, setDeviceStats] = useState({ total: 0, connected: 0, offline: 0 });
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('devices');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    loadDevices();
    setupWebSocketListeners();
    
    const interval = setInterval(loadDevices, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDevices = async () => {
    try {
      const response = await devices.getDevices();
      
      if (response.data.devices && response.data.stats) {
        setUserDevices(response.data.devices);
        setDeviceStats(response.data.stats);
      } else {
        setUserDevices(response.data);
        const connected = response.data.filter(d => d.status === 'connected').length;
        setDeviceStats({
          total: response.data.length,
          connected,
          offline: response.data.length - connected
        });
      }
    } catch (error) {
      console.error('Error cargando dispositivos:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListeners = () => {
    socketService.on('device_update', (data) => {
      console.log('Dispositivos actualizados:', data);
      loadDevices();
    });

    socketService.on('command_response', (data) => {
      console.log('Respuesta del comando:', data);
    });
  };

  const handleSelectAll = () => {
    const connectedDeviceIds = userDevices
      .filter(device => device.status === 'connected')
      .map(device => device.id);
    
    if (selectedDevices.length === connectedDeviceIds.length && selectedDevices.every(id => connectedDeviceIds.includes(id))) {
      // Si todos los conectados están seleccionados, deseleccionar todos
      setSelectedDevices([]);
    } else {
      // Si no todos están seleccionados, seleccionar todos los conectados
      setSelectedDevices(connectedDeviceIds);
    }
  };

  const handleDeviceSelect = (deviceId) => {
    setSelectedDevices(prev => 
      prev.includes(deviceId) 
        ? prev.filter(id => id !== deviceId)
        : [...prev, deviceId]
    );
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div style={{ 
            width: '60px',
            height: '60px',
            border: '4px solid rgba(255,255,255,0.3)',
            borderTop: '4px solid white',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <div style={{ fontSize: '18px', fontWeight: '500' }}>Cargando Dashboard...</div>
        </div>
      </div>
    );
  }

  const connectedDevices = userDevices.filter(device => device.status === 'connected');
  const allConnectedSelected = connectedDevices.length > 0 && 
    connectedDevices.every(device => selectedDevices.includes(device.id));

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Overlay para móvil */}
      {sidebarOpen && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 999
          }}
          className="sidebar-overlay-mobile"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div 
        style={{
          width: '280px',
          background: 'linear-gradient(180deg, #2c3e50 0%, #34495e 100%)',
          position: 'fixed',
          height: '100vh',
          zIndex: 1000,
          boxShadow: '4px 0 20px rgba(0,0,0,0.1)',
          display: 'flex',
          flexDirection: 'column'
        }}
        className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}
      >
        {/* Logo/Title */}
        <div style={{
          padding: '20px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          color: 'white'
        }}>
          <h2 style={{ margin: '0 0 5px 0', fontSize: '20px', fontWeight: '700' }}>
            🎵 Spotify Control
          </h2>
          <p style={{ margin: 0, fontSize: '12px', opacity: 0.7 }}>
            Device Management
          </p>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '20px 0' }}>
          <button
            onClick={() => setActiveTab('devices')}
            style={{
              width: '100%',
              padding: '15px 20px',
              background: activeTab === 'devices' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              justifyContent: 'flex-start',
              transition: 'all 0.3s ease',
              borderLeft: activeTab === 'devices' ? '4px solid #667eea' : '4px solid transparent'
            }}
          >
            <span style={{ fontSize: '20px' }}>📱</span>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Dispositivos</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            style={{
              width: '100%',
              padding: '15px 20px',
              background: activeTab === 'history' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              justifyContent: 'flex-start',
              transition: 'all 0.3s ease',
              borderLeft: activeTab === 'history' ? '4px solid #667eea' : '4px solid transparent'
            }}
          >
            <span style={{ fontSize: '20px' }}>📋</span>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Historial</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            style={{
              width: '100%',
              padding: '15px 20px',
              background: activeTab === 'settings' ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              justifyContent: 'flex-start',
              transition: 'all 0.3s ease',
              borderLeft: activeTab === 'settings' ? '4px solid #667eea' : '4px solid transparent'
            }}
          >
            <span style={{ fontSize: '20px' }}>⚙️</span>
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Configuración</span>
          </button>
        </nav>

        {/* User info and logout */}
        <div style={{ 
          padding: '20px',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          color: 'white'
        }}>
          <div style={{ 
            marginBottom: '15px',
            padding: '10px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '8px'
          }}>
            <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '5px' }}>
              Usuario conectado:
            </div>
            <div style={{ fontSize: '14px', fontWeight: '600' }}>
              👋 {user?.name}
            </div>
          </div>
          <button
            onClick={logout}
            style={{
              width: '100%',
              padding: '12px',
              background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.3s ease'
            }}
          >
            🚪 Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ 
        marginLeft: '0',
        flex: 1,
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
      }}
      className="main-content"
      >
        {/* Header */}
        <header style={{ 
          background: 'white',
          padding: '20px 30px', 
          borderBottom: '1px solid rgba(0,0,0,0.1)',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          {/* Botón hamburguesa para móvil */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              display: 'none',
              width: '40px',
              height: '40px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '18px',
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
            className="hamburger-menu-header"
          >
            ☰
          </button>
          
          <h1 style={{ 
            margin: 0, 
            color: '#333',
            fontSize: '28px',
            fontWeight: '700'
          }}>
            {activeTab === 'devices' && '📱 Dispositivos Android'}
            {activeTab === 'history' && '📋 Historial de Comandos'}
            {activeTab === 'settings' && '⚙️ Configuración'}
          </h1>
        </header>

        {/* Content */}
        <div style={{ padding: '30px' }}>
          {activeTab === 'devices' && (
            <div>
              {/* Estadísticas */}
              <div style={{ marginBottom: '30px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    padding: '20px', 
                    borderRadius: '12px', 
                    color: 'white',
                    boxShadow: '0 4px 20px rgba(102, 126, 234, 0.3)',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', marginBottom: '5px' }}>{deviceStats.total}</div>
                    <div style={{ fontSize: '14px', opacity: 0.9 }}>Total Dispositivos</div>
                  </div>
                  
                  <div style={{ 
                    background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                    padding: '20px', 
                    borderRadius: '12px', 
                    color: 'white',
                    boxShadow: '0 4px 20px rgba(17, 153, 142, 0.3)',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', marginBottom: '5px' }}>{deviceStats.connected}</div>
                    <div style={{ fontSize: '14px', opacity: 0.9 }}>Conectados</div>
                  </div>
                  
                  <div style={{ 
                    background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
                    padding: '20px', 
                    borderRadius: '12px', 
                    color: 'white',
                    boxShadow: '0 4px 20px rgba(255, 107, 107, 0.3)',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', marginBottom: '5px' }}>{deviceStats.offline}</div>
                    <div style={{ fontSize: '14px', opacity: 0.9 }}>Desconectados</div>
                  </div>
                </div>
              </div>

              {/* Dispositivos en grid compacto */}
              {userDevices.length === 0 ? (
                <div style={{ 
                  background: 'white', 
                  padding: '50px', 
                  borderRadius: '16px', 
                  textAlign: 'center',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
                }}>
                  <div style={{ fontSize: '48px', marginBottom: '20px' }}>📱</div>
                  <h3 style={{ color: '#333', marginBottom: '10px' }}>No hay dispositivos registrados</h3>
                  <p style={{ color: '#666', maxWidth: '500px', margin: '0 auto' }}>
                    Para registrar dispositivos, ejecuta el cliente Python en tu ordenador local.
                  </p>
                </div>
              ) : (
                <div>
                  {/* Header con botón seleccionar todos */}
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: '20px',
                    flexWrap: 'wrap',
                    gap: '15px'
                  }}>
                    <h3 style={{ 
                      margin: 0, 
                      color: '#333', 
                      fontSize: '20px', 
                      fontWeight: '600'
                    }}>
                      Mis Dispositivos ({userDevices.length})
                    </h3>
                    
                    {connectedDevices.length > 0 && (
                      <button
                        className='select-all-btn'
                        onClick={handleSelectAll}
                        style={{
                          padding: '10px 16px',
                          background: allConnectedSelected
                            ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)'
                            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500',
                          transition: 'all 0.3s ease',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                        onMouseOver={(e) => e.target.style.transform = 'translateY(-1px)'}
                        onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                      >
                        <span style={{ fontSize: '14px' }}>
                          {allConnectedSelected ? '❌' : '✅'}
                        </span>
                        {allConnectedSelected ? 'Deseleccionar todos' : 'Seleccionar todos'}
                        <span style={{ 
                          fontSize: '12px', 
                          opacity: 0.8,
                          marginLeft: '4px'
                        }}>
                          ({connectedDevices.length})
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Grid de dispositivos - CAMBIO PRINCIPAL AQUÍ */}
                  <div className="devices-grid">
                    {userDevices.map(device => (
                      <div
                        key={device.id}
                        style={{
                          background: 'white',
                          padding: '20px',
                          borderRadius: '12px',
                          border: selectedDevices.includes(device.id) ? '2px solid #667eea' : '1px solid rgba(0,0,0,0.05)',
                          boxShadow: selectedDevices.includes(device.id) 
                            ? '0 4px 20px rgba(102, 126, 234, 0.2)' 
                            : '0 2px 10px rgba(0,0,0,0.05)',
                          opacity: device.status === 'connected' ? 1 : 0.7,
                          transition: 'all 0.3s ease',
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                        onClick={() => handleDeviceSelect(device.id)}
                      >
                        {/* Header compacto */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div style={{ flex: 1 }}>
                            <h4 style={{ 
                              margin: '0 0 4px 0', 
                              fontSize: '16px', 
                              fontWeight: '600',
                              color: '#333',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}>
                              {device.status === 'connected' ? '🟢' : '🔴'} {device.name}
                            </h4>
                            <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>
                              📱 {device.model} • 🤖 Android {device.android_version}
                            </div>
                            <div style={{ fontSize: '11px', color: '#999' }}>
                              🕐 {new Date(device.last_activity).toLocaleString()}
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={selectedDevices.includes(device.id)}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleDeviceSelect(device.id);
                            }}
                            style={{ 
                              transform: 'scale(1.2)',
                              accentColor: '#667eea'
                            }}
                          />
                        </div>
                        
                        {/* Status badge */}
                        <div style={{
                          display: 'inline-block',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '600',
                          background: device.status === 'connected' 
                            ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' 
                            : 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
                          color: 'white'
                        }}>
                          {device.status === 'connected' ? 'Conectado' : 'Desconectado'}
                        </div>
                      </div>
                    ))}
                  </div>

                  {selectedDevices.length > 0 && (
                    <DevicePanel 
                      selectedDevices={selectedDevices} 
                      allDevices={userDevices}
                      onRefresh={loadDevices} 
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <CommandHistory />
          )}

          {activeTab === 'settings' && (
            <div style={{ 
              background: 'white', 
              padding: '30px', 
              borderRadius: '16px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
            }}>
              <h3 style={{ margin: '0 0 20px 0', color: '#333' }}>⚙️ Configuración</h3>
              <p style={{ color: '#666' }}>Panel de configuración en desarrollo...</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;