import { useEffect, useRef, useState } from 'react';
import { connectDashboard, disconnectSocket, sendMcpCommand } from '../api/socket';

export default function useDashboardSocket({ baseUrl = 'http://localhost:3001', namespace = 'default', token }) {
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    const sock = connectDashboard({ baseUrl, namespace, token });
    socketRef.current = sock;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    sock.on('connect', onConnect);
    sock.on('disconnect', onDisconnect);

    const push = (ev) => setEvents(prev => [ev, ...prev].slice(0, 50));

    sock.on('kiosk-status', (d) => push({ type: 'status', ...d }));
    sock.on('kiosk-screenshot-report-ui', (d) => push({ type: 'screenshot', ...d }));
    sock.on('mcp-command-response-ui', (d) => push({ type: 'response', ...d }));

    return () => {
      sock.off('connect', onConnect);
      sock.off('disconnect', onDisconnect);
      disconnectSocket(sock);
    };
  }, [baseUrl, namespace, token]);

  const sendCommand = (target, cmd, payload = {}) => {
    const commandId = `${Date.now()}`;
    return sendMcpCommand(socketRef.current, { target, commandId, cmd, payload });
  };

  return { connected, events, socket: socketRef.current, sendCommand };
}
