import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const { Title } = Typography;

const Login = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3001/api/auth/login', values);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      message.success('Đăng nhập thành công!');
      navigate('/');
    } catch (err) {
      message.error("Đăng nhập thất bại: " + (err.response?.data?.error || "Lỗi hệ thống"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#0f111a' 
    }}>
      <Card 
        bordered={false} 
        style={{ 
          width: 400, 
          backgroundColor: '#161926', 
          borderRadius: '16px',
          border: '1px solid #30363d'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Title level={2} style={{ color: '#fff', margin: 0 }}>KIOSK CENTRAL</Title>
          <Typography.Text style={{ color: '#8b949e' }}>Vui lòng đăng nhập để tiếp tục</Typography.Text>
        </div>

        <Form
          name="login_form"
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
        >
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập Email!' },
              { type: 'email', message: 'Email không hợp lệ!' }
            ]}
          >
            <Input 
              prefix={<UserOutlined style={{ color: '#8b949e' }} />} 
              placeholder="Email" 
              size="large"
              style={{ backgroundColor: '#1c2030', color: '#fff', borderColor: '#30363d' }}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#8b949e' }} />}
              placeholder="Mật khẩu"
              size="large"
              style={{ backgroundColor: '#1c2030', color: '#fff', borderColor: '#30363d' }}
            />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              size="large" 
              block 
              loading={loading}
              style={{ fontWeight: 'bold', height: '45px' }}
            >
              ĐĂNG NHẬP
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Login;