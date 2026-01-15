import { useEffect, useRef, useState } from 'react';
import { connectKiosk, disconnectSocket } from '../api/socket';

export default function useKioskSocket({ baseUrl = 'http://localhost:3001', namespace = 'default', token, kioskId, kioskMeta = {} }) {
  const [connected, setConnected] = useState(false);
  const [lastCommand, setLastCommand] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!kioskId || !token) return;
    const sock = connectKiosk({ baseUrl, namespace, token, kioskId, kioskMeta });
    socketRef.current = sock;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    sock.on('connect', onConnect);
    sock.on('disconnect', onDisconnect);

    sock.on('mcp-command', (data) => {
      setLastCommand(data);
      // simple auto-ack behavior for example
      if (data.cmd === 'take-screenshot') {
        // emit a placeholder screenshot
        sock.emit('kiosk-screenshot-report', { image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA' });
        sock.emit('mcp-command-response', { commandId: data.commandId, result: 'screenshot-sent' });
      } else {
        sock.emit('mcp-command-response', { commandId: data.commandId, result: 'ok' });
      }
    });

    return () => {
      sock.off('connect', onConnect);
      sock.off('disconnect', onDisconnect);
      disconnectSocket(sock);
    };
  }, [baseUrl, namespace, token, kioskId]);

  const sendReportConfig = (specs) => {
    socketRef.current?.emit('kiosk-report-config', specs);
  };

  return { connected, lastCommand, socket: socketRef.current, sendReportConfig };
}
