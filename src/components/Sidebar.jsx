import React from 'react';
import { Layout, Menu, Avatar, Button, Typography, Space, Divider } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MonitorOutlined,
  ApartmentOutlined,
  ShopOutlined,
  UserOutlined,
  LogoutOutlined,
  AppstoreAddOutlined,
  RightOutlined
} from '@ant-design/icons';

const { Sider } = Layout;
const { Text, Title } = Typography;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Cấu hình Menu Items dựa trên quyền
  const menuItems = [
    {
      key: '/',
      icon: <MonitorOutlined style={{ fontSize: '18px' }} />,
      label: 'Giám sát Kiosk',
      roles: ['SUPERADMIN', 'ORG_ADMIN', 'BRAND_ADMIN'],
    },
    {
      key: '/orgs',
      icon: <ApartmentOutlined style={{ fontSize: '18px' }} />,
      label: 'Organizations',
      roles: ['SUPERADMIN'],
    },
    {
      key: '/brands',
      icon: <ShopOutlined style={{ fontSize: '18px' }} />,
      label: 'Brands',
      roles: ['SUPERADMIN', 'ORG_ADMIN'],
    },
    {
      key: '/users',
      icon: <UserOutlined style={{ fontSize: '18px' }} />,
      label: 'Tài khoản',
      roles: ['SUPERADMIN', 'ORG_ADMIN'],
    },
  ].filter(item => item.roles.includes(user.role));

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <Sider
      width={260}
      theme="light"
      className="h-screen sticky top-0 border-r border-gray-100 shadow-sm"
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      {/* Logo Section */}
      <div style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ 
          backgroundColor: '#1890ff', 
          padding: '8px', 
          borderRadius: '12px', 
          display: 'flex', 
          color: '#fff',
          boxShadow: '0 4px 10px rgba(24, 144, 255, 0.3)'
        }}>
          <AppstoreAddOutlined style={{ fontSize: '20px' }} />
        </div>
        <Title level={4} style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.5px' }}>
          KIOSK MCP
        </Title>
      </div>

      {/* User Info Brief */}
      <div style={{ padding: '0 16px 16px 16px' }}>
        <div style={{ 
          backgroundColor: '#f8fafc', 
          padding: '12px', 
          borderRadius: '16px', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '10px',
          border: '1px solid #f1f5f9'
        }}>
          <Avatar 
            style={{ backgroundColor: '#ffffff', color: '#1890ff', fontWeight: 'bold' }}
            icon={!user.email && <UserOutlined />}
          >
            {user.email?.charAt(0).toUpperCase()}
          </Avatar>
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Text strong style={{ fontSize: '13px' }} ellipsis>{user.email}</Text>
            <Text type="secondary" style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}>
              {user.role}
            </Text>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
          className="custom-sidebar-menu"
        />
      </div>

      {/* Logout Button */}
      <div style={{ padding: '16px', borderTop: '1px solid #f1f5f9' }}>
        <Button 
          type="text" 
          danger 
          icon={<LogoutOutlined />} 
          onClick={handleLogout}
          block
          style={{ 
            height: '45px', 
            borderRadius: '12px', 
            display: 'flex', 
            alignItems: 'center', 
            fontWeight: 600 
          }}
        >
          Đăng xuất
        </Button>
      </div>

      {/* CSS inline để ghi đè style AntD cho hiện đại hơn */}
      <style dangerouslySetInnerHTML={{ __html: `
        .custom-sidebar-menu .ant-menu-item {
          height: 50px !important;
          line-height: 50px !important;
          border-radius: 12px !important;
          margin-bottom: 4px !important;
          font-weight: 500 !important;
        }
        .custom-sidebar-menu .ant-menu-item-selected {
          background-color: #e6f7ff !important;
          color: #1890ff !important;
        }
        .custom-sidebar-menu .ant-menu-item-selected::after {
          border-right: none !important;
        }
      `}} />
    </Sider>
  );
};

export default Sidebar;