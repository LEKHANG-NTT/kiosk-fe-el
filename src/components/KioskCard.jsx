import React from 'react';
import { Card, Button, Badge, Space, Typography, Tooltip } from 'antd';
import { 
  CameraOutlined, 
  PoweroffOutlined, 
  DesktopOutlined, 
  ClockCircleOutlined,
  DotChartOutlined 
} from '@ant-design/icons';

const { Text, Title } = Typography;

const KioskCard = ({ kiosk, onCommand }) => {
  const isOnline = kiosk.status === 'online';

  return (
    <Card
      hoverable
      style={{ 
        borderRadius: '24px', 
        overflow: 'hidden', 
        border: '1px solid #f0f0f0',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)' 
      }}
      bodyStyle={{ padding: '20px' }}
      cover={
        <div style={{ position: 'relative', aspectRatio: '16/9', background: '#f5f5f5', overflow: 'hidden' }}>
          {kiosk.lastScreenshot ? (
            <img
              alt="kiosk-display"
              src={kiosk.lastScreenshot}
              style={{ width: '100%', hieght: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#bfbfbf' }}>
              <CameraOutlined style={{ fontSize: '32px', marginBottom: '8px', opacity: 0.3 }} />
              <Text type="secondary" style={{ fontSize: '10px', fontWeight: 'bold' }}>NO SIGNAL</Text>
            </div>
          )}
          
          {/* Status Tag */}
          <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
            <Badge 
              status={isOnline ? 'processing' : 'default'} 
              text={
                <span style={{ 
                  color: '#fff', 
                  fontSize: '10px', 
                  fontWeight: 'bold', 
                  textTransform: 'uppercase',
                  background: isOnline ? '#52c41a' : '#bfbfbf',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                  {kiosk.status}
                </span>
              } 
            />
          </div>
        </div>
      }
    >
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <Text strong style={{ color: '#1890ff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Device ID
            </Text>
            <Title level={5} style={{ margin: '0', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {kiosk.id}
            </Title>
          </div>
          <div style={{ background: '#e6f7ff', padding: '8px', borderRadius: '12px', color: '#1890ff' }}>
            <DotChartOutlined style={{ fontSize: '18px' }} />
          </div>
        </div>

        <Space style={{ marginTop: '8px', color: '#8c8c8c', fontSize: '12px' }}>
          <ClockCircleOutlined size={12} />
          <Text type="secondary">Cập nhật: {new Date(kiosk.lastSeen).toLocaleTimeString()}</Text>
        </Space>
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <Button
          type="primary"
          icon={<CameraOutlined />}
          disabled={!isOnline}
          onClick={() => onCommand(kiosk.id, 'take-screenshot')}
          style={{ 
            flex: 1, 
            borderRadius: '12px', 
            height: '40px', 
            fontWeight: '600',
            boxShadow: '0 4px 6px rgba(24, 144, 255, 0.2)' 
          }}
        >
          Chụp ảnh
        </Button>
        
        <Tooltip title="Khởi động lại Kiosk">
          <Button
            danger
            type="text"
            icon={<PoweroffOutlined />}
            disabled={!isOnline}
            onClick={() => onCommand(kiosk.id, 'reboot')}
            style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '12px', 
              background: isOnline ? '#fff1f0' : '#f5f5f5',
              border: isOnline ? '1px solid #ffccc7' : '1px solid #d9d9d9'
            }}
          />
        </Tooltip>
      </div>
    </Card>
  );
};

export default KioskCard;