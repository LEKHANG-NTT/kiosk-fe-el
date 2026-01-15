import { io } from 'socket.io-client';

// Simple Node/Browser-compatible example showing how a kiosk app can connect
// and register metadata. Replace token/namespace/kioskId with real values.

const baseUrl = 'http://localhost:3001';
const namespace = 'default';
const kioskId = 'KIOSK-123';
const token = 'REPLACE_WITH_JWT_TOKEN';

const kioskMeta = {
  appVersion: '1.0.0',
  specs: { cpu: 'arm', ram: '1GB' },
  location: { lat: 10.0, lng: 20.0 },
  metadata: { installer: 'manual' }
};

const socket = io(`${baseUrl}/${namespace}`, { auth: { token }, query: { type: 'kiosk', kioskId } });

socket.on('connect', () => {
  console.log('Connected as kiosk', socket.id);
  socket.emit('register-kiosk', kioskMeta, (ack) => {
    console.log('register-kiosk ack', ack);
  });
});

socket.on('mcp-command', (data) => {
  console.log('Received command', data);
  if (data.cmd === 'take-screenshot') {
    // simulate capture and send
    socket.emit('kiosk-screenshot-report', { image: 'data:image/png;base64,....' });
    socket.emit('mcp-command-response', { commandId: data.commandId, result: 'screenshot_sent' });
  } else if (data.cmd === 'reboot') {
    // simulate reboot ack
    socket.emit('mcp-command-response', { commandId: data.commandId, result: 'rebooting' });
  }
});

socket.on('disconnect', () => console.log('Disconnected'));
