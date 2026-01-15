import React, { useEffect, useState, useRef } from 'react';
import { 
  Row, Col, Card, Badge, Button, Empty, message, Tag, Modal, Input, 
  Typography, Space, Divider, Tooltip 
} from 'antd';
import { 
  CameraOutlined, PoweroffOutlined, ReloadOutlined, SettingOutlined, 
  ExclamationCircleOutlined, MonitorOutlined, GlobalOutlined, 
  BlockOutlined, LogoutOutlined, SearchOutlined, ThunderboltOutlined,
  ReloadOutlined as RefreshIcon
} from '@ant-design/icons';
import api from '../api/axios';
import useDashboardSocket from '../hooks/useDashboardSocket';
import { connectDashboard, disconnectSocket } from '../api/socket';
import "../style/monitor.css";

const { Title, Text } = Typography;

const KioskMonitor = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const [kiosks, setKiosks] = useState([]); // Dùng cho ORG_ADMIN/BRAND_ADMIN
  const [brands, setBrands] = useState([]); // Dùng cho SUPERADMIN
  const [searchTerm, setSearchTerm] = useState('');
  const [setUrlModal, setSetUrlModal] = useState({ visible: false, kioskId: null, url: '' });
  
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const ns = user.brandNamespace || 'default';
  const token = localStorage.getItem('token');
  
  const { socket, sendCommand: hookSendCommand } = useDashboardSocket({ baseUrl: apiUrl, namespace: ns, token });
  const socketsRef = useRef({});
  const sendCommandRef = useRef(null);

  useEffect(() => { sendCommandRef.current = hookSendCommand; }, [hookSendCommand]);

  // --- 1. LOGIC TẢI DỮ LIỆU ---
  const loadKiosks = async () => {
    try {
      const res = await api.get(`/kiosks/${ns}`);
      setKiosks(res.data);
    } catch (err) { message.error("Không thể tải danh sách Kiosk"); }
  };

  const loadAllBrands = async () => {
    try {
      const res = await api.get('/brands');
      setBrands(res.data);
    } catch (err) { message.error("Không thể tải danh sách Brand"); }
  };

  // --- 2. XỬ LÝ SOCKET ---
  useEffect(() => {
    let mounted = true;
    if (user.role === 'SUPERADMIN') {
      (async () => {
        await loadAllBrands();
        const bRes = await api.get('/brands');
        const list = bRes.data || [];
        list.forEach(brand => {
          const s = connectDashboard({ baseUrl: apiUrl, namespace: brand.socketNamespace, token });
          socketsRef.current[brand.socketNamespace] = s;

          s.on('refresh-ui', async () => {
            if (!mounted) return;
            const r = await api.get(`/kiosks/${brand.socketNamespace}`);
            setBrands(prev => prev.map(b => b.id === brand.id ? { ...b, kiosks: r.data } : b));
          });

          s.on('kiosk-screenshot-report-ui', (data) => {
            if (!mounted) return;
            setBrands(prev => prev.map(b => ({
              ...b,
              kiosks: (b.kiosks || []).map(k => k.id === data.kioskId ? { ...k, lastScreenshot: data.image } : k)
            })));
          });

          s.on('kiosk-status', (data) => {
            if (!mounted) return;
            setBrands(prev => prev.map(b => ({
              ...b,
              kiosks: (b.kiosks || []).map(k => k.id === data.kioskId ? { ...k, status: data.status } : k)
            })));
          });
        });
      })();
    } else {
      loadKiosks();
      if (socket) {
        socket.on('refresh-ui', loadKiosks);
        socket.on('kiosk-screenshot-report-ui', (data) => {
          setKiosks(prev => prev.map(k => k.id === data.kioskId ? { ...k, lastScreenshot: data.image } : k));
        });
        socket.on('kiosk-status', (data) => {
          setKiosks(prev => prev.map(k => k.id === data.kioskId ? { ...k, status: data.status } : k));
        });
      }
    }
    return () => { 
      mounted = false; 
      Object.values(socketsRef.current).forEach(s => disconnectSocket(s));
    };
  }, [socket]);

  // --- 3. GỬI LỆNH ---
  const handleCommand = async (kioskId, cmd, label) => {
    const fn = sendCommandRef.current;
    if (!fn) return message.error('Socket chưa kết nối');
    
    const ack = await fn(kioskId, cmd, {});
    if (ack?.ok) message.success(`Lệnh [${label}] đã gửi tới ${kioskId}`);
    else message.error(`Lỗi: ${ack?.reason || 'Không rõ nguyên nhân'}`);
  };

  const confirmAction = (kioskId, cmd, label) => {
    Modal.confirm({
      title: `Xác nhận ${label}`,
      icon: <ExclamationCircleOutlined />,
      content: `Bạn có chắc chắn muốn thực hiện [${label}] cho máy ${kioskId}?`,
      okText: 'Đồng ý',
      okType: 'danger',
      onOk: () => handleCommand(kioskId, cmd, label)
    });
  };

  const sendBulkCommand = (brandKiosks, cmd, label) => {
    const onlineKiosks = (brandKiosks || []).filter(k => k.status === 'online');
    if (onlineKiosks.length === 0) return message.warning("Không có máy nào đang online");

    Modal.confirm({
      title: `Lệnh hàng loạt: ${label}`,
      icon: <ThunderboltOutlined style={{ color: '#faad14' }} />,
      content: `Gửi lệnh tới TẤT CẢ ${onlineKiosks.length} máy đang online của Brand này?`,
      onOk: async () => {
        const fn = sendCommandRef.current;
        const promises = onlineKiosks.map(k => fn(k.id, cmd, {}));
        await Promise.all(promises);
        message.success(`Đã phát lệnh tới ${onlineKiosks.length} máy`);
      }
    });
  };

  // --- 4. GIAO DIỆN CARD ---
  const renderKioskCard = (k) => (
    <Card
      hoverable
      style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid #f0f0f0' }}
      cover={
        <div style={{ background: '#000', height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          {k.lastScreenshot ? (
            <img src={k.lastScreenshot} style={{ width: '100%', height: '100%', objectFit: 'contain' }} alt="kiosk" />
          ) : (
            <CameraOutlined style={{ fontSize: 40, color: '#333' }} />
          )}
          <Tag color={k.status === 'online' ? 'green' : 'default'} style={{ position: 'absolute', top: 10, left: 10, borderRadius: '8px' }}>
            {k.status?.toUpperCase()}
          </Tag>
        </div>
      }
      actions={[
        <Tooltip title="Chụp ảnh"><CameraOutlined key="snap" onClick={() => handleCommand(k.id, 'take-screenshot', 'Chụp ảnh')} /></Tooltip>,
        <Tooltip title="Thoát ứng dụng"><LogoutOutlined key="exit" onClick={() => confirmAction(k.id, 'exit-app', 'thoát ứng dụng')} /></Tooltip>,
        <Tooltip title="Reset máy"><ReloadOutlined key="reset" onClick={() => confirmAction(k.id, 'reset', 'reset máy')} /></Tooltip>,        
        <Tooltip title="Khởi động lại"><ReloadOutlined key="reboot" style={{ color: '#ff4d4f' }} onClick={() => confirmAction(k.id, 'reboot', 'Khởi động lại')} /></Tooltip>,
        <Tooltip title="Tắt máy"><PoweroffOutlined key="shutdown" style={{ color: '#ff4d4f' }} onClick={() => confirmAction(k.id, 'shutdown', 'tắt máy')} /></Tooltip>
      ]}
    >
      <Card.Meta 
        title={<Text strong>{k.id}</Text>} 
        description={<Text type="secondary" style={{ fontSize: '12px' }}><GlobalOutlined /> {k.ip || '0.0.0.0'}</Text>} 
      />
    </Card>
  );

  // --- 5. LỌC DỮ LIỆU ---
  const filteredBrands = brands.map(b => ({
    ...b,
    kiosks: (b.kiosks || []).filter(k => 
      k.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
      b.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(b => b.kiosks.length > 0 || b.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const filteredKiosks = kiosks.filter(k => k.id.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ padding: '24px', background: '#fff', minHeight: '100vh' }}>
      {/* Search Header */}
      <Row gutter={[16, 16]} align="middle" justify="space-between" style={{ marginBottom: 24 }}>
        <Col>
          <Space size="middle">
            <div style={{ background: '#1890ff', padding: '10px', borderRadius: '12px', color: '#000', display: 'flex' }}>
              <MonitorOutlined style={{ fontSize: '24px' }} />
            </div>
            <div>
              <Title level={3} style={{ margin: 0 , color: '#000'}}>Giám sát Kiosk</Title>
              <Text style={{ color: '#000'}} type="secondary">Quản lý trạng thái và điều khiển từ xa</Text>
            </div>
          </Space>
        </Col>
        <Col xs={24} md={8}>
          <Input 
            prefix={<SearchOutlined />} 
            placeholder="Tìm theo ID máy hoặc tên Brand..." 
            size="large"
            className='input-search-monitor'
            allowClear
            onChange={e => setSearchTerm(e.target.value)}
            style={{ borderRadius: '12px',background: '#f5f5f5',color: '#000' }}
          />
        </Col>
      </Row>

      <Divider />

      {/* Main Content */}
      {user.role === 'SUPERADMIN' ? (
        filteredBrands.length === 0 ? <Empty /> : (
          filteredBrands.map(brand => (
            <div key={brand.id} style={{ marginBottom: 40, padding: '20px', background: '#fcfcfc', borderRadius: '20px', border: '1px solid #f0f0f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: '15px' }}>
                <Space>
                  <BlockOutlined style={{ color: '#1890ff', fontSize: '20px' }} />
                  <Title level={4} style={{ margin: 0,color:"#000" }}>{brand.name}</Title>
                  <Tag color="cyan">{brand.organization?.name}</Tag>
                </Space>
                
                <Space style={{ background: '#fff', padding: '6px 12px', borderRadius: '12px', border: '1px solid #eee' }}>
                  <Text strong style={{ fontSize: '11px', color: '#bfbfbf' }}>BRAND COMMANDS:</Text>
                  <Button size="small" type="primary" ghost icon={<CameraOutlined />} onClick={() => sendBulkCommand(brand.kiosks, 'take-screenshot', 'Chụp ảnh')}>Chụp ảnh</Button>
                  <Button size="small" type="primary" ghost icon={<ReloadOutlined />} onClick={() => sendBulkCommand(brand.kiosks, 'reset', 'Reset')}>ResetAPP</Button>
                  <Button size="small" danger ghost icon={<PoweroffOutlined />} onClick={() => sendBulkCommand(brand.kiosks, 'shutdown', 'Tắt máy')}>Tắt máy</Button>
                  <Button size="small" danger ghost icon={<ReloadOutlined />} onClick={() => sendBulkCommand(brand.kiosks, 'reboot', 'Khởi động lại')}>Khởi động lại</Button>
                </Space>
              </div>

              <Row gutter={[16, 16]}>
                {brand.kiosks.map(k => (
                  <Col xs={24} sm={12} md={8} lg={6} xl={4} key={k.id}>{renderKioskCard(k)}</Col>
                ))}
              </Row>
            </div>
          ))
        )
      ) : (
        <Row gutter={[16, 16]}>
          {filteredKiosks.map(k => (
            <Col xs={24} sm={12} md={8} lg={6} xl={4} key={k.id}>{renderKioskCard(k)}</Col>
          ))}
          {filteredKiosks.length === 0 && <Col span={24}><Empty /></Col>}
        </Row>
      )}
    </div>
  );
};

export default KioskMonitor;