import React, { useEffect, useState, useRef } from 'react';
import { Row, Col, Card, Badge, Button, Empty, message, Tag, Modal, Input } from 'antd';
import { CameraOutlined, PoweroffOutlined, ReloadOutlined, LogoutOutlined, SettingOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import api from '../api/axios';
import useDashboardSocket from '../hooks/useDashboardSocket';
import { connectDashboard, disconnectSocket } from '../api/socket';

const KioskMonitor = () => {
  const [kiosks, setKiosks] = useState([]);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const ns = user.brandNamespace || 'default';
  const token = localStorage.getItem('token');
  const { socket, sendCommand: hookSendCommand } = useDashboardSocket({ baseUrl: 'http://localhost:3001', namespace: ns, token });
  const [brands, setBrands] = useState([]);
  const socketsRef = useRef({});

  const sendCommandRef = useRef(null);
  useEffect(() => { sendCommandRef.current = hookSendCommand; }, [hookSendCommand]);

  const [setUrlModal, setSetUrlModal] = useState({ visible: false, kioskId: null, url: '' });

  const openSetUrl = (kioskId, current = '') => setSetUrlModal({ visible: true, kioskId, url: current });
  const closeSetUrl = () => setSetUrlModal({ visible: false, kioskId: null, url: '' });
  const confirmSetUrl = async () => {
    const { kioskId, url } = setUrlModal;
    if (!url) return message.error('Vui lòng nhập URL');
    const fn = sendCommandRef.current;
    if (!fn) return message.error('Socket chưa kết nối');
    const ack = await fn(kioskId, 'set-url', { url });
    if (ack?.ok) {
      message.success('Đã cập nhật URL');
      closeSetUrl();
    } else message.error(`Không thực hiện được: ${ack?.reason || 'unknown'}`);
  };

  const confirmAction = (kioskId, cmd, label) => {
    Modal.confirm({
      title: `Xác nhận ${label}`,
      icon: <ExclamationCircleOutlined />, 
      content: `Bạn có chắc muốn ${label} cho kiosk ${kioskId}?`,
      onOk: async () => {
        const fn = sendCommandRef.current;
        if (!fn) return message.error('Socket chưa kết nối');
        const ack = await fn(kioskId, cmd, {});
        if (ack?.ok) message.success(`${label} đã gửi`);
        else message.error(`${label} thất bại: ${ack?.reason || 'unknown'}`);
      }
    });
  };

  const loadKiosks = async () => {
    const res = await api.get(`/kiosks/${ns}`);
    setKiosks(res.data);
  };

  const loadAllBrands = async () => {
    const res = await api.get('/brands');
    setBrands(res.data);
  };

  useEffect(() => {
    let mounted = true;

    // SUPERADMIN: load all brands and listen on each namespace
    if (user.role === 'SUPERADMIN') {
      (async () => {
        await loadAllBrands();
        // connect to each brand namespace for realtime updates
        const bRes = await api.get('/brands');
        const list = bRes.data || [];
        list.forEach(brand => {
          try {
            const s = connectDashboard({ baseUrl: 'http://localhost:3001', namespace: brand.socketNamespace, token });
            socketsRef.current[brand.socketNamespace] = s;
            s.on('refresh-ui', async () => {
              // reload kiosks for that brand
              if (!mounted) return;
              const r = await api.get(`/kiosks/${brand.socketNamespace}`);
              setBrands(prev => prev.map(b => b.id === brand.id ? { ...b, kiosks: r.data } : b));
            });
            s.on('kiosk-screenshot-report-ui', (data) => {
              if (!mounted) return;
              setBrands(prev => prev.map(b => ({ ...b, kiosks: b.kiosks.map(k => k.id === data.kioskId ? { ...k, lastScreenshot: data.image } : k) })));
            });
            s.on('kiosk-status', (data) => {
              if (!mounted) return;
              setBrands(prev => prev.map(b => ({ ...b, kiosks: b.kiosks.map(k => k.id === data.kioskId ? { ...k, status: data.status } : k) })));
            });
            s.on('mcp-command-response-ui', (data) => {
              if (!mounted) return;
              message.info(`Kiosk ${data.kioskId} response: ${JSON.stringify(data.result || data)}`);
            });
          } catch (err) {
            console.warn('connectDashboard failed', err.message);
          }
        });
      })();
      return () => {
        mounted = false;
        // disconnect all sockets
        Object.values(socketsRef.current).forEach(s => disconnectSocket(s));
      };
    }

    // non-superadmin: single namespace
    loadKiosks();

    if (!socket) return;

    socket.on('refresh-ui', loadKiosks);

    socket.on('kiosk-screenshot-report-ui', (data) => {
      if (!mounted) return;
      setKiosks(prev => prev.map(k => k.id === data.kioskId ? { ...k, lastScreenshot: data.image } : k));
    });

    socket.on('kiosk-status', (data) => {
      if (!mounted) return;
      setKiosks(prev => prev.map(k => k.id === data.kioskId ? { ...k, status: data.status } : k));
    });

    socket.on('mcp-command-response-ui', (data) => {
      if (!mounted) return;
      message.info(`Kiosk ${data.kioskId} response: ${JSON.stringify(data.result || data)}`);
    });

    return () => { mounted = false; };
  }, [socket]);

  const sendCommand = async (target, cmd) => {
    const fn = sendCommandRef.current;
    if (!fn) return message.error('Socket chưa kết nối');
    const ack = await fn(target, cmd);
    if (ack?.ok) message.success(`Lệnh ${cmd} đã gửi`);
    else message.error(`Không gửi được: ${ack?.reason || 'unknown'}`);
  };

  return (
    <div>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between' }}>
        <h2>Màn hình giám sát ({user.brandName || 'Tất cả'})</h2>
        <Button icon={<ReloadOutlined />} onClick={loadKiosks}>Làm mới</Button>
      </div>

      {user.role === 'SUPERADMIN' ? (
        // Group brands by organization
        brands.length === 0 ? <Empty /> : (
          brands.reduce((acc, b) => {
            const orgName = b.organization?.name || 'Unknown Org';
            if (!acc[orgName]) acc[orgName] = [];
            acc[orgName].push(b);
            return acc;
          }, {}) && Object.entries(brands.reduce((acc, b) => {
            const orgName = b.organization?.name || 'Unknown Org';
            if (!acc[orgName]) acc[orgName] = [];
            acc[orgName].push(b);
            return acc;
          }, {})).map(([orgName, bList]) => (
            <div key={orgName} style={{ marginBottom: 20 }}>
              <h3>{orgName}</h3>
              {bList.map(brand => (
                <div key={brand.id} style={{ marginBottom: 12 }}>
                  <h4 style={{ margin: '6px 0' }}>{brand.name}</h4>
                  <Row gutter={[16, 16]}>
                    {(brand.kiosks || []).map(k => (
                      <Col xs={24} sm={12} md={8} lg={6} key={k.id}>
                        <Card
                          hoverable
                          cover={
                            <div style={{ background: '#000', height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {k.lastScreenshot ? <img src={k.lastScreenshot} style={{ maxWidth: '100%', maxHeight: '100%' }} /> : <CameraOutlined style={{ fontSize: 40, opacity: 0.2 }} />}
                            </div>
                          }
                          actions={[
                          <CameraOutlined key="snap" onClick={() => sendCommand(k.id, 'take-screenshot')} />,
                          <PoweroffOutlined key="reboot" style={{ color: 'red' }} onClick={() => sendCommand(k.id, 'reboot')} />,
                          <LogoutOutlined key="exit" onClick={() => confirmAction(k.id, 'exit-app', 'thoát ứng dụng')} />,
                          <ReloadOutlined key="reset" onClick={() => confirmAction(k.id, 'reset', 'reset máy')} />,
                          <SettingOutlined key="seturl" onClick={() => openSetUrl(k.id, k.url || '')} />,
                          <PoweroffOutlined key="shutdown" style={{ color: '#a8071a' }} onClick={() => confirmAction(k.id, 'shutdown', 'tắt máy')} />
                        ]}
                        >
                          <Card.Meta
                            title={<span><Badge status={k.status === 'online' ? 'processing' : 'default'} color={k.status === 'online' ? '#52c41a' : '#d9d9d9'} /> {k.id}</span>}
                            description={<Tag color={k.status === 'online' ? 'green' : 'red'}>{k.status.toUpperCase()}</Tag>}
                          />
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </div>
              ))}
            </div>
          ))
        )
      ) : (
        kiosks.length === 0 ? <Empty /> : (
          <Row gutter={[16, 16]}>
            {kiosks.map(k => (
              <Col xs={24} sm={12} md={8} lg={6} key={k.id}>
                <Card
                  hoverable
                  cover={
                    <div style={{ background: '#000', height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {k.lastScreenshot ? <img src={k.lastScreenshot} style={{ maxWidth: '100%', maxHeight: '100%' }} /> : <CameraOutlined style={{ fontSize: 40, opacity: 0.2 }} />}
                    </div>
                  }
                  actions={[
                    <CameraOutlined key="snap" onClick={() => sendCommand(k.id, 'take-screenshot')} />,
                    <PoweroffOutlined key="reboot" style={{ color: 'red' }} onClick={() => sendCommand(k.id, 'reboot')} />
                  ]}
                >
                  <Card.Meta 
                    title={<span><Badge status={k.status === 'online' ? 'processing' : 'default'} color={k.status === 'online' ? '#52c41a' : '#d9d9d9'} /> {k.id}</span>}
                    description={<Tag color={k.status === 'online' ? 'green' : 'red'}>{k.status.toUpperCase()}</Tag>}
                  />
                </Card>
              </Col>
            ))}
          </Row>
        )
      )}
    </div>
  );
};
export default KioskMonitor;