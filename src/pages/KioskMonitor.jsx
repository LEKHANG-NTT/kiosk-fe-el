import React, { useEffect, useState, useRef } from 'react';
import { 
  Row, Col, Card, Badge, Button, Empty, message, Tag, Modal, Input, 
  Typography, Space, Divider, Tooltip, 
  Descriptions,
  Image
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
  // Modal để hiển thị chi tiết kiosk khi click vào card
  const [kioskDetailModal, setKioskDetailModal] = useState({ visible: false, kiosk: null, namespace: null, newUrl: '' });
  
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const ns = user.brandNamespace || 'default';
  const token = localStorage.getItem('token');
  
  const { socket, sendCommand: hookSendCommand } = useDashboardSocket({ baseUrl: apiUrl, namespace: ns, token });
  const socketsRef = useRef({});
  const sendCommandRef = useRef(null);

  useEffect(() => { sendCommandRef.current = hookSendCommand;}, [hookSendCommand]);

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
  const renderKioskCard = (k) => {
    console.log('Rendering Kiosk Card', k);
    return (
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
        <Tooltip title="Tắt máy"><PoweroffOutlined key="shutdown" style={{ color: '#ff4d4f' }} onClick={() => confirmAction(k.id, 'shutdown', 'tắt máy')} /></Tooltip>,
        /* Hiển thị nút thay đổi URL khi mode === WEB hoặc đã có URL */
        (k?.specs?.mode === 'WEB' || k?.specs?.url) ? (
          <Tooltip title="Thay URL website"><GlobalOutlined key="seturl" onClick={() => setSetUrlModal({ visible: true, kioskId: k.id, url: (k.specs && k.specs.url) ? k.specs.url : '' })} /></Tooltip>
        ) : null
      ]}
    >
      <Card.Meta 
      onClick={()=>{setKioskDetailModal({ visible: true, kiosk: k, namespace: ns, newUrl: (k.specs && k.specs.url) ? k.specs.url : '' })}} // Mở modal chi tiết

        title={<Text strong>{k.id}</Text>} 
        description={<Text type="secondary" style={{ fontSize: '12px' }}><GlobalOutlined /> {k.specs.ip || '0.0.0.0'}</Text>} 
      />
    </Card>
  );}

  // --- 5. LỌC DỮ LIỆU ---
  const filteredBrands = brands.map(b => ({
    ...b,
    kiosks: (b.kiosks || []).filter(k => 
      k.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
      b.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(b => b.kiosks.length > 0 || b.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const filteredKiosks = kiosks.filter(k => k.id.toLowerCase().includes(searchTerm.toLowerCase()));

  // Hàm xử lý gửi request thay URL
  const handleSetUrl = async () => {
    if (!setUrlModal || !setUrlModal.kioskId) return;
    const { kioskId, url } = setUrlModal;
    if (!url || url.trim() === '') return message.error('Vui lòng nhập URL');
    try {
      await api.post(`/kiosks/${kioskId}/set-url`, { url: url.trim() });
      message.success('Đã gửi yêu cầu cập nhật URL');
      // Cập nhật state local để UI phản ánh ngay
      setKiosks(prev => prev.map(k => k.id === kioskId ? { ...k, specs: { ...(k.specs || {}), url: url.trim() } } : k));
      // Reload lists so SUPERADMIN view also cập nhật
      loadKiosks();
      loadAllBrands();
      // Đóng modal
      setSetUrlModal({ visible: false, kioskId: null, url: '' });
    } catch (err) {
      message.error(err?.response?.data?.error || 'Không thể cập nhật URL');
    }
  };

  // Hàm xử lý đổi URL từ modal chi tiết
  const handleSetUrlFromDetail = async () => {
    console.log('handleSetUrlFromDetail called',kioskDetailModal);
    if (!kioskDetailModal || !kioskDetailModal.kiosk) return;
    const kioskId = kioskDetailModal.kiosk.id;
    const url = (kioskDetailModal.newUrl || '').trim();
    if (!url) return message.error('Vui lòng nhập URL');
    try {
      await api.post(`/kiosks/${kioskId}/set-url`, { url });
      message.success('Đã gửi yêu cầu cập nhật URL');
      setKiosks(prev => prev.map(k => k.id === kioskId ? { ...k, specs: { ...(k.specs || {}), url } } : k));
      // Reload to reflect change in Superadmin view too
      loadKiosks();
      loadAllBrands();
      setKioskDetailModal({ visible: false, kiosk: null, namespace: null, newUrl: '' });
    } catch (err) {
      message.error(err?.response?.data?.error || 'Không thể cập nhật URL');
    }
  };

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

      {console.log('Rendering KioskMonitor', { user, filteredBrands, filteredKiosks })}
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
                  <Col xs={24} sm={12} md={8} lg={6} xl={4} key={k.id}>{renderKioskCard(k, brand.socketNamespace)}</Col>
                ))}
              </Row>
            </div>
          ))
        )
      ) : (
        <Row gutter={[16, 16]}>
          {filteredKiosks.map(k => (
            <Col xs={24} sm={12} md={8} lg={6} xl={4} key={k.id}>{renderKioskCard(k, ns)}</Col>
          ))}
          {filteredKiosks.length === 0 && <Col span={24}><Empty /></Col>}
        </Row>
      )}

      {/* Modal: Set URL cho Kiosk (chỉ web mode) */}
      <Modal
        title={`Thay URL cho ${setUrlModal.kioskId || ''}`}
        open={setUrlModal.visible}
        onOk={handleSetUrl}
        onCancel={() => setSetUrlModal({ visible: false, kioskId: null, url: '' })}
        okText="Lưu"
      >
        <Input placeholder="http://example.com" value={setUrlModal.url} onChange={e => setSetUrlModal(prev => ({ ...prev, url: e.target.value }))} />
      </Modal>

      {/* Modal: Chi tiết Kiosk */}
    <Modal
        title={`Chi tiết Kiosk: ${kioskDetailModal.kiosk?.id || ''}`}
        open={kioskDetailModal.visible}
        onCancel={() => setKioskDetailModal({ visible: false, kiosk: null, namespace: null, newUrl: '' })}
        width={800} // Tăng chiều rộng để hiển thị thoải mái hơn
        footer={[
          <Button key="close" onClick={() => setKioskDetailModal({ visible: false, kiosk: null, namespace: null, newUrl: '' })}>
            Đóng
          </Button>,
          kioskDetailModal.kiosk?.specs?.mode === 'WEB' && (
            <Button key="set" type="primary" onClick={handleSetUrlFromDetail}>
              Lưu URL
            </Button>
          )
        ]}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          {/* Phần hình ảnh bên trái */}
          <div style={{ flex: '0 0 320px' }}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>Ảnh chụp màn hình mới nhất:</Text>
            <div style={{ 
              width: '100%', 
              height: 200, 
              background: '#f5f5f5', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              border: '1px solid #d9d9d9',
              borderRadius: 4,
              overflow: 'hidden'
            }}>
              {kioskDetailModal.kiosk?.lastScreenshot ? (
                <Image 
                  src={kioskDetailModal.kiosk.lastScreenshot} 
                  alt="Kiosk Screenshot"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} 
                />
              ) : (
                <Empty description="Không có ảnh" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </div>
            
            <div style={{ marginTop: 16 }}>
              <Text strong>Trạng thái:</Text>
              <Tag 
                color={kioskDetailModal.kiosk?.status === 'online' ? 'green' : 'red'} 
                style={{ marginLeft: 8, textTransform: 'uppercase' }}
              >
                {kioskDetailModal.kiosk?.status || 'OFFLINE'}
              </Tag>
            </div>
          </div>

          {/* Thông tin chi tiết bên phải */}
          <div style={{ flex: 1, minWidth: 300 }}>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="ID Kiosk">
                <Text code>{kioskDetailModal.kiosk?.id}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="IP Address">
                {/* Sửa lại đường dẫn theo log trong ảnh: kiosk.specs.ip */}
                {kioskDetailModal.kiosk?.specs?.ip || 'N/A'}
              </Descriptions.Item>
              <Descriptions.Item label="Namespace">
                <Tag color="blue">{kioskDetailModal.namespace || 'N/A'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="CPU">
                {kioskDetailModal.kiosk?.specs?.cpu || 'N/A'}
              </Descriptions.Item>
              <Descriptions.Item label="RAM">
                {kioskDetailModal.kiosk?.specs?.ram || 'N/A'} (Trống: {kioskDetailModal.kiosk?.specs?.freeRam || 'N/A'})
              </Descriptions.Item>
              <Descriptions.Item label="Máy in">
                {kioskDetailModal.kiosk?.specs?.printers?.length > 0 
                  ? kioskDetailModal.kiosk.specs.printers.join(', ') 
                  : 'Không tìm thấy'}
              </Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: '16px 0' }} />

            <div style={{ marginBottom: 8 }}>
              <Text strong>Cấu hình Website URL:</Text>
              {kioskDetailModal.kiosk?.specs?.mode === 'WEB' ? (
                <Input 
                  value={kioskDetailModal.newUrl} 
                  onChange={e => setKioskDetailModal(prev => ({ ...prev, newUrl: e.target.value }))} 
                  placeholder="http://example.com" 
                  style={{ marginTop: 8 }} 
                />
              ) : (
                <div style={{ marginTop: 4, padding: '4px 11px', background: '#fafafa', border: '1px solid #d9d9d9', borderRadius: 2 }}>
                  <Text type="secondary">{kioskDetailModal.kiosk?.specs?.url || 'Chế độ Native App'}</Text>
                </div>
              )}
            </div>
            
            <div>
              <Text strong>Socket Server:</Text>
              <div style={{ fontSize: 12, color: '#666' }}>
                {kioskDetailModal.kiosk?.specs?.socketServerUrl || 'N/A'}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default KioskMonitor;