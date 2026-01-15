import React from 'react';
import { Layout, Menu, Button, Avatar, Space } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { MonitorOutlined, ApartmentOutlined, ShopOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';

const { Header, Sider, Content } = Layout;

const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
const items = [
  { key: '/', icon: <MonitorOutlined />, label: 'Giám sát Kiosk' },
  user.role === 'SUPERADMIN' && { key: '/orgs', icon: <ApartmentOutlined />, label: 'Organizations' },
  ['SUPERADMIN', 'ORG_ADMIN'].includes(user.role) && { key: '/brands', icon: <ShopOutlined />, label: 'Brands' },
  user.role === 'SUPERADMIN' && { key: '/users', icon: <UserOutlined />, label: 'Tài khoản' }, // Thêm dòng này
].filter(Boolean);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div style={{ height: 32, margin: 16, background: '#1677ff', borderRadius: 6, color: '#fff', textAlign: 'center', lineHeight: '32px', fontWeight: 'bold' }}>KIOSK MCP</div>
        <Menu theme="dark" mode="inline" selectedKeys={[location.pathname]} items={items} onClick={({ key }) => navigate(key)} />
      </Sider>
      <Layout>
        <Header style={{ background: '#141414', padding: '0 24px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <Space size="large">
            <span style={{ color: '#aaa' }}>{user.email} <Avatar size="small" icon={<UserOutlined />} /></span>
            <Button type="text" danger icon={<LogoutOutlined />} onClick={() => { localStorage.clear(); navigate('/login'); }}>Thoát</Button>
          </Space>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, minHeight: 280, background: '#141414', borderRadius: 8 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
export default DashboardLayout;