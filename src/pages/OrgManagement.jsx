import React, { useEffect, useState } from 'react';
import { Table, Button, Input, Space, Card, message } from 'antd';
import {  BuildOutlined, PlusCircleOutlined } from '@ant-design/icons';
import api from '../api/axios';

const OrgManagement = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');

  const fetchOrgs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/orgs');
      setData(res.data);
    } catch (err) { message.error('Không thể tải dữ liệu'); }
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!name) return message.warning('Vui lòng nhập tên');
    await api.post('/admin/orgs', { name });
    setName('');
    fetchOrgs();
    message.success('Đã thêm Organization');
  };

  useEffect(() => { fetchOrgs(); }, []);

  const columns = [
    { title: 'Tên Organization', dataIndex: 'name', key: 'name', render: (text) => <a><BuildOutlined /> {text}</a> },
    { title: 'ID', dataIndex: 'id', key: 'id' },
    { title: 'Ngày tạo', dataIndex: 'createdAt', key: 'createdAt', render: (date) => new Date(date).toLocaleDateString() },
  ];

  return (
    <Card title="Quản lý Organizations" extra={<Space><Input placeholder="Tên Org mới" value={name} onChange={e => setName(e.target.value)} /><Button type="primary" icon={<PlusCircleOutlined />} onClick={handleCreate}>Thêm</Button></Space>}>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} />
    </Card>
  );
};

export default OrgManagement;