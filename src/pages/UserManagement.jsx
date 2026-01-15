import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Tag, Space, Card, message } from 'antd';
import { UserAddOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../api/axios';

const UserManagement = () => {
 
  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  // Lấy dữ liệu ban đầu
  const initData = async () => {
    setLoading(true);
    try {
      const [resUsers, resOrgs, resBrands] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/orgs'),
        api.get('/admin/brands')
      ]);
      setUsers(resUsers.data);
      setOrgs(resOrgs.data);
      setBrands(resBrands.data);
    } catch (err) {
      message.error('Không thể tải danh sách dữ liệu');
    }
    setLoading(false);
  };

  useEffect(() => { initData(); }, []);

  const handleCreateUser = async (values) => {
    try {
      await api.post('/admin/users', values);
      message.success('Tạo người dùng thành công!');
      setIsModalOpen(false);
      form.resetFields();
      initData();
    } catch (err) {
      message.error(err.response?.data?.error || 'Lỗi khi tạo user');
    }
  };

  const columns = [
    { 
      title: 'Email', 
      dataIndex: 'email', 
      key: 'email',
      render: (text) => <Space><MailOutlined /> {text}</Space>
    },
    { 
      title: 'Quyền hạn', 
      dataIndex: 'role', 
      key: 'role',
      render: (role) => {
        let color = role === 'SUPERADMIN' ? 'volcano' : role === 'ORG_ADMIN' ? 'blue' : 'green';
        return <Tag color={color}>{role}</Tag>;
      }
    },
    { 
      title: 'Thuộc Org', 
      dataIndex: ['organization', 'name'], 
      key: 'org',
      render: (name) => name || '-'
    },
    { 
      title: 'Thuộc Brand', 
      dataIndex: ['brand', 'name'], 
      key: 'brand',
      render: (name) => name || '-'
    },
    { 
      title: 'Ngày tạo', 
      dataIndex: 'createdAt', 
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleDateString()
    }
  ];

  return (
    <Card 
      title="Quản lý người dùng hệ thống" 
      extra={<Button type="primary" icon={<UserAddOutlined />} onClick={() => setIsModalOpen(true)}>Thêm User</Button>}
    >
      <Table 
        columns={columns} 
        dataSource={users} 
        rowKey="id" 
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal 
        title="Tạo tài khoản mới" 
        open={isModalOpen} 
        onCancel={() => setIsModalOpen(false)} 
        onOk={() => form.submit()}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreateUser}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input placeholder="example@gmail.com" />
          </Form.Item>
          
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>

          <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
            <Select placeholder="Chọn phân quyền">
              <Select.Option value="SUPERADMIN">Super Admin (Toàn quyền)</Select.Option>
              <Select.Option value="ORG_ADMIN">Org Admin (Quản lý Tập đoàn)</Select.Option>
              <Select.Option value="BRAND_ADMIN">Brand Admin (Quản lý Chi nhánh)</Select.Option>
            </Select>
          </Form.Item>

          {/* Chỉ hiện chọn Org nếu là ORG_ADMIN hoặc BRAND_ADMIN */}
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.role !== curr.role}>
            {({ getFieldValue }) => 
              ['ORG_ADMIN', 'BRAND_ADMIN'].includes(getFieldValue('role')) ? (
                <Form.Item name="orgId" label="Thuộc Organization" rules={[{ required: true }]}>
                  <Select placeholder="Chọn Org">
                    {orgs.map(o => <Select.Option key={o.id} value={o.id}>{o.name}</Select.Option>)}
                  </Select>
                </Form.Item>
              ) : null
            }
          </Form.Item>

          {/* Chỉ hiện chọn Brand nếu là BRAND_ADMIN */}
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.role !== curr.role}>
            {({ getFieldValue }) => 
              getFieldValue('role') === 'BRAND_ADMIN' ? (
                <Form.Item name="brandId" label="Thuộc Brand" rules={[{ required: true }]}>
                  <Select placeholder="Chọn Brand">
                    {brands.map(b => <Select.Option key={b.id} value={b.id}>{b.name}</Select.Option>)}
                  </Select>
                </Form.Item>
              ) : null
            }
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default UserManagement;