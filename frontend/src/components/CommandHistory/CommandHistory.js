import React, { useState, useEffect } from 'react';
import { commands } from '../../services/api';

const CommandHistory = () => {
  const [commandHistory, setCommandHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async (pageNum = 0) => {
    try {
      setLoading(true);
      const response = await commands.getHistory(50, pageNum * 50);
      
      if (pageNum === 0) {
        setCommandHistory(response.data);
      } else {
        setCommandHistory(prev => [...prev, ...response.data]);
      }
      
      setHasMore(response.data.length === 50);
      setPage(pageNum);
    } catch (error) {
      console.error('Error cargando historial:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc107',
      completed: '#28a745',
      failed: '#dc3545',
      executing: '#007bff'
    };
    return colors[status] || '#6c757d';
  };

  const getCommandTypeLabel = (type) => {
    const labels = {
      spotify_play: 'Iniciar Spotify',
      spotify_stop: 'Detener Spotify',
      spotify_next: 'Siguiente Canción',
      screenshot: 'Captura de Pantalla',
      device_info: 'Info Dispositivos'
    };
    return labels[type] || type;
  };

  if (loading && commandHistory.length === 0) {
    return (
      <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
        <h3>Historial de Comandos</h3>
        <div>Cargando historial...</div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
      <h3>Historial de Comandos</h3>
      
      {commandHistory.length === 0 ? (
        <p style={{ color: '#666', textAlign: 'center', padding: '40px' }}>
          No hay comandos en el historial
        </p>
      ) : (
        <div>
          <div style={{ display: 'grid', gap: '10px' }}>
            {commandHistory.map(command => (
              <div
                key={command.id}
                style={{
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  borderLeft: `4px solid ${getStatusColor(command.status)}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '10px' }}>
                  <div>
                    <strong>{getCommandTypeLabel(command.command_type)}</strong>
                    <br />
                    <small style={{ color: '#666' }}>Cliente: {command.client_name}</small>
                  </div>
                  <div style={{
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    backgroundColor: getStatusColor(command.status) + '20',
                    color: getStatusColor(command.status),
                    textTransform: 'capitalize'
                  }}>
                    {command.status}
                  </div>
                </div>
                
                <div style={{ fontSize: '14px', color: '#666' }}>
                  <div>Dispositivo: {command.device_id}</div>
                  <div>Creado: {new Date(command.created_at).toLocaleString()}</div>
                  {command.executed_at && (
                    <div>Ejecutado: {new Date(command.executed_at).toLocaleString()}</div>
                  )}
                </div>

                {command.command_data && (
                  <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                    <strong>Datos del comando:</strong>
                    <pre style={{ margin: '5px 0 0 0', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
                      {JSON.stringify(JSON.parse(command.command_data), null, 2)}
                    </pre>
                  </div>
                )}

                {command.result && (
                  <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#e8f5e8', borderRadius: '4px' }}>
                    <strong>Resultado:</strong>
                    <pre style={{ margin: '5px 0 0 0', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
                      {JSON.stringify(JSON.parse(command.result), null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>

          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <button
                onClick={() => loadHistory(page + 1)}
                disabled={loading}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Cargando...' : 'Cargar más'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommandHistory;