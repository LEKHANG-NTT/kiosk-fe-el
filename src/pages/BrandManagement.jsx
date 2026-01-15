import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message } from 'antd';
import api from '../api/axios';

const BrandManagement = () => {
  const [data, setData] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const init = async () => {
    const [resB, resO] = await Promise.all([api.get('/admin/brands'), api.get('/admin/orgs')]);
    setData(resB.data);
    setOrgs(resO.data);
  };

  useEffect(() => { init(); }, []);

  const handleCreate = async (values) => {
    await api.post('/brands', values);
    message.success('Tạo Brand thành công');
    setIsModalOpen(false);
    init();
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Quản lý Chi nhánh (Brands)</h2>
        <Button type="primary" onClick={() => setIsModalOpen(true)}>Thêm Brand</Button>
      </div>
      <Table 
        dataSource={data} 
        rowKey="id"
        columns={[
          { title: 'Tên Brand', dataIndex: 'name' },
          { title: 'Namespace', dataIndex: 'socketNamespace', render: (v) => <code>/{v}</code> },
          { title: 'Thuộc Org', dataIndex: ['organization', 'name'] },
        ]} 
      />
      <Modal title="Thêm Brand mới" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="Tên Brand" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="orgId" label="Organization" rules={[{ required: true }]}>
            <Select options={orgs.map(o => ({ label: o.name, value: o.id }))} />
          </Form.Item>
          <Form.Item name="socketNamespace" label="Socket Namespace (Duy nhất)" rules={[{ required: true }]}><Input placeholder="vd: vinmart-q1" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};
export default BrandManagement;