import { useState, useEffect } from 'react';
import {
  Table,
  Select,
  Card,
  Space,
  Typography,
  Tag,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Row,
  Col,
  Descriptions,
  message,
  Divider,
} from 'antd';
import {
  SettingOutlined,
  PlusOutlined,
  EyeOutlined,
  CarOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  tuningSetupApi,
  driverApi,
  kartModelApi,
  analysisApi,
} from '../services/api';
import type { TuningSetup, Driver, KartModel, PopularSetup } from '../types';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const TuningSetups = () => {
  const [setups, setSetups] = useState<TuningSetup[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [kartModels, setKartModels] = useState<KartModel[]>([]);
  const [popularSetups, setPopularSetups] = useState<PopularSetup[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedSetup, setSelectedSetup] = useState<TuningSetup | null>(null);
  const [filterDriver, setFilterDriver] = useState<number | null>(null);
  const [filterKartModel, setFilterKartModel] = useState<number | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, [filterDriver, filterKartModel]);

  useEffect(() => {
    driverApi.getDrivers().then((res) => setDrivers(res.data));
    kartModelApi.getKartModels().then((res) => setKartModels(res.data));
    analysisApi.getPopularSetups(10).then((res) => setPopularSetups(res.data));
  }, []);

  const loadData = () => {
    setLoading(true);
    tuningSetupApi
      .getTuningSetups({
        driver_id: filterDriver || undefined,
        kart_model_id: filterKartModel || undefined,
      })
      .then((res) => {
        setSetups(res.data);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleCreate = () => {
    form.validateFields().then((values) => {
      tuningSetupApi
        .createTuningSetup(values)
        .then(() => {
          message.success('调校方案创建成功');
          setModalVisible(false);
          form.resetFields();
          loadData();
          analysisApi.getPopularSetups(10).then((res) => setPopularSetups(res.data));
        })
        .catch(() => {
          message.error('创建失败，请重试');
        });
    });
  };

  const handleViewDetail = (setup: TuningSetup) => {
    setSelectedSetup(setup);
    setDetailVisible(true);
  };

  const columns: ColumnsType<TuningSetup> = [
    {
      title: '方案名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: '车手',
      dataIndex: 'driver_id',
      key: 'driver_id',
      render: (id: number) => {
        const driver = drivers.find((d) => d.id === id);
        return driver ? (
          <Space>
            <UserOutlined />
            {driver.name}
          </Space>
        ) : (
          <Text type="secondary">未知</Text>
        );
      },
    },
    {
      title: '车型',
      dataIndex: 'kart_model_id',
      key: 'kart_model_id',
      render: (id: number) => {
        const model = kartModels.find((m) => m.id === id);
        return model ? (
          <Space>
            <CarOutlined />
            {model.name}
          </Space>
        ) : (
          <Text type="secondary">未知</Text>
        );
      },
    },
    {
      title: '胎压(前/后)',
      key: 'tire_pressure',
      render: (_, record) => (
        <Text>
          {record.tire_pressure_front_left.toFixed(2)}/
          {record.tire_pressure_rear_left.toFixed(2)} bar
        </Text>
      ),
    },
    {
      title: '齿轮比',
      dataIndex: 'gear_ratio',
      key: 'gear_ratio',
      render: (ratio: number) => <Tag color="blue">{ratio.toFixed(2)}</Tag>,
    },
    {
      title: '座椅位置',
      dataIndex: 'seat_position',
      key: 'seat_position',
      render: (pos: string) => {
        const colorMap: Record<string, string> = {
          靠前: 'orange',
          中间: 'blue',
          靠后: 'purple',
        };
        return <Tag color={colorMap[pos] || 'default'}>{pos}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card title={<Title level={3} style={{ margin: 0 }}><SettingOutlined /> 调校档案</Title>} extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)}>
            新建调校方案
          </Button>
        }>
          <Space size="large" style={{ marginBottom: 16 }}>
            <Select
              style={{ width: 200 }}
              placeholder="筛选车手"
              allowClear
              value={filterDriver}
              onChange={setFilterDriver}
            >
              {drivers.map((d) => (
                <Option key={d.id} value={d.id}>
                  {d.name}
                </Option>
              ))}
            </Select>
            <Select
              style={{ width: 250 }}
              placeholder="筛选车型"
              allowClear
              value={filterKartModel}
              onChange={setFilterKartModel}
            >
              {kartModels.map((m) => (
                <Option key={m.id} value={m.id}>
                  {m.name}
                </Option>
              ))}
            </Select>
          </Space>

          {popularSetups.length > 0 && (
            <>
              <Divider titlePlacement="left">热门调校组合</Divider>
              <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                {popularSetups.slice(0, 5).map((setup, index) => (
                  <Col span={8} key={setup.setup_id}>
                    <Card size="small" hoverable>
                      <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Tag color={index < 3 ? 'gold' : 'blue'}>Top {index + 1}</Tag>
                          <Text type="secondary">{setup.usage_count} 次使用</Text>
                        </div>
                        <Text strong>{setup.setup_name}</Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {setup.kart_model}
                        </Text>
                        <Text type="success" strong>
                          平均最快: {setup.avg_best_lap.toFixed(2)}s
                        </Text>
                      </Space>
                    </Card>
                  </Col>
                ))}
              </Row>
              <Divider titlePlacement="left">全部方案</Divider>
            </>
          )}

          <Table
            columns={columns}
            dataSource={setups}
            rowKey="id"
            loading={loading}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
            }}
          />
        </Card>
      </Space>

      <Modal
        title="新建调校方案"
        open={modalVisible}
        onOk={handleCreate}
        onCancel={() => setModalVisible(false)}
        width={800}
        okText="创建"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="driver_id"
                label="车手"
                rules={[{ required: true, message: '请选择车手' }]}
              >
                <Select placeholder="选择车手">
                  {drivers.map((d) => (
                    <Option key={d.id} value={d.id}>
                      {d.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="kart_model_id"
                label="车型"
                rules={[{ required: true, message: '请选择车型' }]}
              >
                <Select placeholder="选择车型">
                  {kartModels.map((m) => (
                    <Option key={m.id} value={m.id}>
                      {m.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="name"
            label="方案名称"
            rules={[{ required: true, message: '请输入方案名称' }]}
          >
            <Input placeholder="例如：干燥赛道高速调校" />
          </Form.Item>

          <Divider titlePlacement="left">胎压设置 (bar)</Divider>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item
                name="tire_pressure_front_left"
                label="前左"
                rules={[{ required: true, message: '请输入' }]}
              >
                <InputNumber min={0.5} max={2.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="tire_pressure_front_right"
                label="前右"
                rules={[{ required: true, message: '请输入' }]}
              >
                <InputNumber min={0.5} max={2.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="tire_pressure_rear_left"
                label="后左"
                rules={[{ required: true, message: '请输入' }]}
              >
                <InputNumber min={0.5} max={2.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="tire_pressure_rear_right"
                label="后右"
                rules={[{ required: true, message: '请输入' }]}
              >
                <InputNumber min={0.5} max={2.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Divider titlePlacement="left">底盘设置</Divider>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="gear_ratio"
                label="齿轮比"
                rules={[{ required: true, message: '请输入' }]}
              >
                <InputNumber min={2} max={6} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="seat_position"
                label="座椅位置"
                rules={[{ required: true, message: '请选择' }]}
              >
                <Select placeholder="选择位置">
                  <Option value="靠前">靠前</Option>
                  <Option value="中间">中间</Option>
                  <Option value="靠后">靠后</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="anti_roll_bar" label="防倾杆">
                <Select placeholder="选择硬度">
                  <Option value="硬">硬</Option>
                  <Option value="中">中</Option>
                  <Option value="软">软</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="camber_front" label="前轮外倾角">
                <InputNumber min={-3} max={0} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="camber_rear" label="后轮外倾角">
                <InputNumber min={-3} max={0} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="toe_front" label="前轮前束">
                <InputNumber min={-0.5} max={0.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="toe_rear" label="后轮前束">
                <InputNumber min={-0.5} max={0.5} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="spring_rate_front" label="前弹簧刚度 (N/mm)">
                <InputNumber min={5} max={15} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="spring_rate_rear" label="后弹簧刚度 (N/mm)">
                <InputNumber min={5} max={15} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="notes" label="备注">
            <TextArea rows={3} placeholder="记录调校说明和赛道条件" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="调校方案详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={700}
      >
        {selectedSetup && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="方案名称" span={2}>
              {selectedSetup.name}
            </Descriptions.Item>
            <Descriptions.Item label="车手">
              {drivers.find((d) => d.id === selectedSetup.driver_id)?.name || '未知'}
            </Descriptions.Item>
            <Descriptions.Item label="车型">
              {kartModels.find((m) => m.id === selectedSetup.kart_model_id)?.name || '未知'}
            </Descriptions.Item>
            <Descriptions.Item label="前左胎压">
              {selectedSetup.tire_pressure_front_left.toFixed(2)} bar
            </Descriptions.Item>
            <Descriptions.Item label="前右胎压">
              {selectedSetup.tire_pressure_front_right.toFixed(2)} bar
            </Descriptions.Item>
            <Descriptions.Item label="后左胎压">
              {selectedSetup.tire_pressure_rear_left.toFixed(2)} bar
            </Descriptions.Item>
            <Descriptions.Item label="后右胎压">
              {selectedSetup.tire_pressure_rear_right.toFixed(2)} bar
            </Descriptions.Item>
            <Descriptions.Item label="齿轮比">
              {selectedSetup.gear_ratio.toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="座椅位置">
              {selectedSetup.seat_position}
            </Descriptions.Item>
            <Descriptions.Item label="前轮外倾角">
              {selectedSetup.camber_front?.toFixed(2) || '-'}°
            </Descriptions.Item>
            <Descriptions.Item label="后轮外倾角">
              {selectedSetup.camber_rear?.toFixed(2) || '-'}°
            </Descriptions.Item>
            <Descriptions.Item label="前轮前束">
              {selectedSetup.toe_front?.toFixed(2) || '-'}°
            </Descriptions.Item>
            <Descriptions.Item label="后轮前束">
              {selectedSetup.toe_rear?.toFixed(2) || '-'}°
            </Descriptions.Item>
            <Descriptions.Item label="前弹簧刚度">
              {selectedSetup.spring_rate_front?.toFixed(1) || '-'} N/mm
            </Descriptions.Item>
            <Descriptions.Item label="后弹簧刚度">
              {selectedSetup.spring_rate_rear?.toFixed(1) || '-'} N/mm
            </Descriptions.Item>
            <Descriptions.Item label="防倾杆">
              {selectedSetup.anti_roll_bar || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {dayjs(selectedSetup.created_at).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
            {selectedSetup.notes && (
              <Descriptions.Item label="备注" span={2}>
                {selectedSetup.notes}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default TuningSetups;
