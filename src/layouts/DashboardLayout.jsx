import React from 'react';
import { Layout, Menu, Button, Avatar, Space, Typography } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  MonitorOutlined, 
  ApartmentOutlined, 
  ShopOutlined, 
  LogoutOutlined, 
  UserOutlined 
} from '@ant-design/icons';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const items = [
    { key: '/', icon: <MonitorOutlined style={{ fontSize: '18px' }} />, label: 'Giám sát Kiosk' },
    user.role === 'SUPERADMIN' && { key: '/orgs', icon: <ApartmentOutlined style={{ fontSize: '18px' }} />, label: 'Organizations' },
    ['SUPERADMIN', 'ORG_ADMIN'].includes(user.role) && { key: '/brands', icon: <ShopOutlined style={{ fontSize: '18px' }} />, label: 'Brands' },
    user.role === 'SUPERADMIN' && { key: '/users', icon: <UserOutlined style={{ fontSize: '18px' }} />, label: 'Tài khoản' },
  ].filter(Boolean);

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      {/* Sider đổi sang tông Light để trông sáng sủa hơn */}
      <Sider 
        breakpoint="lg" 
        collapsedWidth="0" 
        theme="light" 
        style={{ boxShadow: '2px 0 8px 0 rgba(29,35,41,.05)', zIndex: 10 }}
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          borderBottom: '1px solid #f0f0f0',
          marginBottom: 8
        }}>
          <span style={{ 
            fontSize: 22, 
            color: '#fafafa', 
            fontWeight: '800',
            letterSpacing: '1px' 
          }}>
            KIOSK MCP
          </span>
        </div>
        <Menu 
          theme="light" 
          mode="inline" 
          selectedKeys={[location.pathname]} 
          items={items} 
          onClick={({ key }) => navigate(key)} 
          style={{ fontSize: '16px', borderRight: 0 }} // Tăng cỡ chữ menu
        />
      </Sider>

      <Layout>
        <Header style={{ 
          background: '#000000', 
          padding: '0 24px', 
          display: 'flex', 
          justifyContent: 'flex-end', 
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)',
          zIndex: 9
        }}>
          <Space size="middle">
            <Space style={{ 
              background: '#000000', 
              padding: '4px 12px', 
              borderRadius: '20px',
              // border: '1px solid #e8e8e8'
            }}>
              <Avatar style={{ backgroundColor: '#1890ff' }} icon={<UserOutlined />} />
              <Text strong style={{ fontSize: '14px' }}>{user.email}</Text>
            </Space>
            
            <Button 
              type="primary" 
              danger 
              ghost
              icon={<LogoutOutlined />} 
              onClick={() => { localStorage.clear(); navigate('/login'); }}
              style={{ borderRadius: '6px' }}
            >
              Thoát
            </Button>
          </Space>
        </Header>

        <Content style={{ 
          margin: '24px', 
          padding: '24px', 
          minHeight: 280, 
          background: '#ffffff', 
          borderRadius: '12px',
          color: '#000000d9',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
        }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default DashboardLayout;