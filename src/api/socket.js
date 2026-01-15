import { io } from 'socket.io-client';

// Example usage:
// const sock = connectKiosk({ baseUrl: 'http://localhost:3001', namespace: 'vinmart-q1', token, kioskId: 'K123' })
// sock.on('mcp-command', ({ commandId, cmd, payload }) => { ... })

let sockets = {}; // cache per namespace+type

export function connectKiosk({ baseUrl, namespace, token, kioskId, kioskMeta = {} }) {
  const key = `${namespace}:kiosk:${kioskId}`;
  if (sockets[key]) return sockets[key];

  const nsp = `/${namespace}`;
  const socket = io(baseUrl + nsp, {
    auth: { token },
    query: { type: 'kiosk', kioskId }
  });

  socket.on('connect_error', (err) => {
    console.error('Kiosk socket connect error', err.message);
  });

  sockets[key] = socket;
  // After connect, send registration metadata if provided
  socket.on('connect', () => {
    if (kioskMeta && Object.keys(kioskMeta).length > 0) {
      socket.emit('register-kiosk', kioskMeta, (ack) => {
        if (!ack || !ack.ok) console.warn('register-kiosk failed', ack);
      });
    }
  });
  return socket;
}

export function connectDashboard({ baseUrl, namespace, token }) {
  const key = `${namespace}:dashboard`;
  if (sockets[key]) return sockets[key];

  const nsp = `/${namespace}`;
  const socket = io(baseUrl + nsp, {
    auth: { token },
    query: { type: 'dashboard' }
  });

  socket.on('connect_error', (err) => {
    console.error('Dashboard socket connect error', err.message);
  });

  sockets[key] = socket;
  return socket;
}

export function disconnectSocket(socket) {
  if (!socket) return;
  try { socket.disconnect(); } catch (e) { /* ignore */ }
  // remove from cache
  Object.keys(sockets).forEach(k => { if (sockets[k] === socket) delete sockets[k]; });
}

// Dashboard helper to send command and await ack
export function sendMcpCommand(socket, { target, commandId, cmd, payload }) {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) return resolve({ ok: false, reason: 'not-connected' });
    socket.emit('send-mcp-command', { target, commandId, cmd, payload }, (ack) => {
      resolve(ack);
    });
  });
}

// Optional: small helper to listen for UI events
export const subscribeUiEvents = (socket, handlers = {}) => {
  // handlers: { onRefresh, onScreenshot, onMcpResponse }
  if (handlers.onRefresh) socket.on('refresh-ui', handlers.onRefresh);
  if (handlers.onScreenshot) socket.on('kiosk-screenshot-report-ui', handlers.onScreenshot);
  if (handlers.onMcpResponse) socket.on('mcp-command-response-ui', handlers.onMcpResponse);
  return () => {
    if (handlers.onRefresh) socket.off('refresh-ui', handlers.onRefresh);
    if (handlers.onScreenshot) socket.off('kiosk-screenshot-report-ui', handlers.onScreenshot);
    if (handlers.onMcpResponse) socket.off('mcp-command-response-ui', handlers.onMcpResponse);
  };
};
