import { useState, useEffect } from 'react';
import {
  Card,
  Space,
  Typography,
  Select,
  Table,
  Row,
  Col,
  Statistic,
  Tag,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Switch,
  message,
  Descriptions,
  Empty,
  Tooltip,
} from 'antd';
import {
  FileTextOutlined,
  PlusOutlined,
  WarningOutlined,
  EyeOutlined,
  ExclamationCircleOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import {
  practiceSessionApi,
  driverApi,
  trackApi,
  kartModelApi,
  tuningSetupApi,
  tireBatchApi,
  lapDetailApi,
  vehicleFaultApi,
  tuningChangeHistoryApi,
  analysisApi,
} from '../services/api';
import type {
  PracticeSessionWithDetails,
  LapDetail,
  VehicleFault,
  TuningChangeHistory,
  SessionAggregateItem,
  LapDetailCreate,
  Driver,
  Track,
  KartModel,
  TuningSetup,
  TireBatch,
} from '../types';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const SessionReview = () => {
  const [sessions, setSessions] = useState<PracticeSessionWithDetails[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [kartModels, setKartModels] = useState<KartModel[]>([]);
  const [setups, setSetups] = useState<TuningSetup[]>([]);
  const [tireBatches, setTireBatches] = useState<TireBatch[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [selectedKartModel, setSelectedKartModel] = useState<number | null>(null);
  const [selectedSession, setSelectedSession] = useState<PracticeSessionWithDetails | null>(null);
  const [lapDetails, setLapDetails] = useState<LapDetail[]>([]);
  const [vehicleFaults, setVehicleFaults] = useState<VehicleFault[]>([]);
  const [tuningChanges, setTuningChanges] = useState<TuningChangeHistory[]>([]);
  const [aggregateData, setAggregateData] = useState<SessionAggregateItem[]>([]);
  const [groupBy, setGroupBy] = useState<string>('track');
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLapEntryModalOpen, setIsLapEntryModalOpen] = useState(false);
  const [isAggregateModalOpen, setIsAggregateModalOpen] = useState(false);
  const [isAbnormalModalOpen, setIsAbnormalModalOpen] = useState(false);
  const [abnormalTargetId, setAbnormalTargetId] = useState<number | null>(null);
  const [isResolveFaultModalOpen, setIsResolveFaultModalOpen] = useState(false);
  const [resolveFaultTargetId, setResolveFaultTargetId] = useState<number | null>(null);
  const [form] = Form.useForm();
  const [lapForm] = Form.useForm();
  const [abnormalForm] = Form.useForm();
  const [resolveFaultForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadSessions();
  }, [selectedDriver, selectedTrack, selectedKartModel]);

  useEffect(() => {
    if (selectedSession) {
      loadSessionDetails(selectedSession.id);
    }
  }, [selectedSession]);

  useEffect(() => {
    loadAggregateData();
  }, [groupBy]);

  const loadData = async () => {
    try {
      const [
        driversRes,
        tracksRes,
        kartModelsRes,
        setupsRes,
        tireBatchesRes,
      ] = await Promise.all([
        driverApi.getDrivers(),
        trackApi.getTracks(),
        kartModelApi.getKartModels(),
        tuningSetupApi.getTuningSetups(),
        tireBatchApi.getTireBatches(),
      ]);
      setDrivers(driversRes.data);
      setTracks(tracksRes.data);
      setKartModels(kartModelsRes.data);
      setSetups(setupsRes.data);
      setTireBatches(tireBatchesRes.data);
    } catch (error) {
      message.error('加载基础数据失败');
    }
  };

  const loadSessions = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (selectedDriver) params.driver_id = selectedDriver;
      if (selectedTrack) params.track_id = selectedTrack;
      if (selectedKartModel) params.kart_model_id = selectedKartModel;

      const res = await practiceSessionApi.getPracticeSessionsDetailed(params);
      setSessions(res.data);
    } catch (error) {
      message.error('加载会话列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionDetails = async (sessionId: number) => {
    try {
      const [lapRes, faultRes, historyRes] = await Promise.all([
        lapDetailApi.getLapDetails({ practice_session_id: sessionId }),
        vehicleFaultApi.getVehicleFaults({ practice_session_id: sessionId }),
        tuningChangeHistoryApi.getTuningChangeHistories({ practice_session_id: sessionId }),
      ]);
      setLapDetails(lapRes.data);
      setVehicleFaults(faultRes.data);
      setTuningChanges(historyRes.data);
    } catch (error) {
      message.error('加载会话详情失败');
    }
  };

  const loadAggregateData = async () => {
    try {
      const params: any = {};
      if (selectedTrack) params.track_id = selectedTrack;
      if (selectedKartModel) params.kart_model_id = selectedKartModel;
      if (selectedDriver) params.driver_id = selectedDriver;

      const res = await analysisApi.getSessionAggregates(groupBy, params);
      setAggregateData(res.data);
    } catch (error) {
      message.error('加载聚合数据失败');
    }
  };

  const handleCreateSession = async (values: any) => {
    setCreateLoading(true);
    try {
      const sessionData = {
        ...values,
        session_date: values.session_date.toISOString(),
      };
      await practiceSessionApi.createPracticeSession(sessionData);
      message.success('创建会话成功');
      setIsCreateModalOpen(false);
      form.resetFields();
      loadSessions();
    } catch (error) {
      message.error('创建会话失败');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleAddLap = async (values: any) => {
    try {
      if (!selectedSession) return;
      const lapData: LapDetailCreate = {
        ...values,
        practice_session_id: selectedSession.id,
      };
      await lapDetailApi.createLapDetail(lapData);
      message.success('添加圈速成功');
      setIsLapEntryModalOpen(false);
      lapForm.resetFields();
      loadSessionDetails(selectedSession.id);
      loadSessions();
    } catch (error) {
      message.error('添加圈速失败');
    }
  };

  const handleMarkAbnormal = async (detailId: number, isAbnormal: boolean, reason?: string) => {
    try {
      await lapDetailApi.markAbnormal(detailId, isAbnormal, reason);
      message.success('标记成功');
      if (selectedSession) {
        loadSessionDetails(selectedSession.id);
      }
    } catch (error) {
      message.error('标记失败');
    }
  };

  const handleOpenAbnormalModal = (detailId: number) => {
    setAbnormalTargetId(detailId);
    abnormalForm.resetFields();
    setIsAbnormalModalOpen(true);
  };

  const handleConfirmAbnormal = async () => {
    try {
      const values = await abnormalForm.validateFields();
      if (abnormalTargetId !== null) {
        await handleMarkAbnormal(abnormalTargetId, true, values.reason);
        setIsAbnormalModalOpen(false);
        setAbnormalTargetId(null);
      }
    } catch (error) {
      message.error('标记失败');
    }
  };

  const handleResolveFault = (faultId: number) => {
    setResolveFaultTargetId(faultId);
    resolveFaultForm.resetFields();
    setIsResolveFaultModalOpen(true);
  };

  const handleConfirmResolveFault = async () => {
    try {
      const values = await resolveFaultForm.validateFields();
      if (resolveFaultTargetId !== null) {
        await vehicleFaultApi.resolveFault(resolveFaultTargetId, values.resolution_notes);
        message.success('故障已标记为已解决');
        if (selectedSession) {
          loadSessionDetails(selectedSession.id);
        }
        setIsResolveFaultModalOpen(false);
        setResolveFaultTargetId(null);
      }
    } catch (error) {
      message.error('操作失败');
    }
  };

  const getLapTimeChart = () => {
    if (lapDetails.length === 0) return {};

    const lapNumbers = lapDetails.map(d => `L${d.lap_number}`);
    const lapTimes = lapDetails.map(d => d.lap_time);

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const data = params[0];
          const lap = lapDetails[data.dataIndex];
          let content = `第${lap.lap_number}圈<br/>圈速: ${lap.lap_time.toFixed(3)}s`;
          if (lap.sector1_time) content += `<br/>S1: ${lap.sector1_time.toFixed(3)}s`;
          if (lap.sector2_time) content += `<br/>S2: ${lap.sector2_time.toFixed(3)}s`;
          if (lap.sector3_time) content += `<br/>S3: ${lap.sector3_time.toFixed(3)}s`;
          if (lap.is_abnormal) content += `<br/><span style="color:#ff4d4f">异常: ${lap.abnormal_reason || '未标注原因'}</span>`;
          return content;
        },
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: lapNumbers,
        axisLabel: { rotate: 45 },
      },
      yAxis: {
        type: 'value',
        name: '秒',
      },
      series: [
        {
          name: '圈速',
          type: 'line',
          data: lapTimes,
          smooth: true,
          itemStyle: {
            color: (params: any) => {
              return lapDetails[params.dataIndex].is_abnormal ? '#ff4d4f' : '#1890ff';
            },
          },
          lineStyle: {
            color: '#1890ff',
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
                { offset: 1, color: 'rgba(24, 144, 255, 0.05)' },
              ],
            },
          },
          markLine: {
            data: [
              { type: 'average', name: '平均' },
              { type: 'min', name: '最快' },
            ],
          },
        },
      ],
      visualMap: {
        show: false,
        pieces: [
          {
            value: true,
            color: '#ff4d4f',
          },
        ],
      },
      data: lapDetails.map(d => ({
          value: d.lap_time,
          isAbnormal: d.is_abnormal,
        })),
    };
  };

  const getSectorChart = () => {
    if (lapDetails.length === 0 || !lapDetails[0].sector1_time) return {};

    const validLaps = lapDetails.filter(d => !d.is_abnormal);
    if (validLaps.length === 0) return {};

    const lapNumbers = validLaps.map(d => `L${d.lap_number}`);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: ['S1', 'S2', 'S3'],
        bottom: 0,
      },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: lapNumbers,
      },
      yAxis: {
        type: 'value',
        name: '秒',
      },
      series: [
        {
          name: 'S1',
          type: 'bar',
          stack: 'total',
          data: validLaps.map(d => d.sector1_time),
          itemStyle: { color: '#52c41a' },
        },
        {
          name: 'S2',
          type: 'bar',
          stack: 'total',
          data: validLaps.map(d => d.sector2_time),
          itemStyle: { color: '#faad14' },
        },
        {
          name: 'S3',
          type: 'bar',
          stack: 'total',
          data: validLaps.map(d => d.sector3_time),
          itemStyle: { color: '#1890ff' },
        },
      ],
    };
  };

  const getAggregateChart = () => {
    if (aggregateData.length === 0) return {};

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: ['平均最快圈速', '平均圈速', '圈速标准差'],
        bottom: 0,
      },
      grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        data: aggregateData.map(d => d.group_value),
        axisLabel: { rotate: 30 },
      },
      yAxis: [
        {
          type: 'value',
          name: '秒',
          position: 'left',
        },
        {
          type: 'value',
          name: '标准差',
          position: 'right',
        },
      ],
      series: [
        {
          name: '平均最快圈速',
          type: 'bar',
          data: aggregateData.map(d => d.avg_best_lap_time),
          itemStyle: { color: '#1890ff' },
          yAxisIndex: 0,
        },
        {
          name: '平均圈速',
          type: 'bar',
          data: aggregateData.map(d => d.avg_avg_lap_time),
          itemStyle: { color: '#52c41a' },
          yAxisIndex: 0,
        },
        {
          name: '圈速标准差',
          type: 'line',
          data: aggregateData.map(d => d.avg_lap_std),
          itemStyle: { color: '#faad14' },
          yAxisIndex: 1,
        },
      ],
    };
  };

  const sessionColumns: ColumnsType<PracticeSessionWithDetails> = [
    {
      title: '日期',
      dataIndex: 'session_date',
      key: 'session_date',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
      sorter: (a, b) => dayjs(a.session_date).valueOf() - dayjs(b.session_date).valueOf(),
    },
    {
      title: '车手',
      dataIndex: 'driver_name',
      key: 'driver_name',
    },
    {
      title: '赛道',
      dataIndex: 'track_name',
      key: 'track_name',
    },
    {
      title: '车型',
      dataIndex: 'kart_model_name',
      key: 'kart_model_name',
    },
    {
      title: '时段',
      dataIndex: 'time_of_day',
      key: 'time_of_day',
    },
    {
      title: '天气',
      dataIndex: 'weather_condition',
      key: 'weather_condition',
      render: (weather: string) => {
        const colors: Record<string, string> = {
          '晴朗': 'green',
          '多云': 'blue',
          '阴天': 'default',
        };
        return <Tag color={colors[weather] || 'default'}>{weather}</Tag>;
      },
    },
    {
      title: '总圈数',
      dataIndex: 'total_laps',
      key: 'total_laps',
      render: (laps: number) => <Tag color="blue">{laps} 圈</Tag>,
    },
    {
      title: '最快圈速',
      dataIndex: 'best_lap_time',
      key: 'best_lap_time',
      render: (time?: number) => time ? `${time.toFixed(3)}s` : '-',
      sorter: (a, b) => (a.best_lap_time || 0) - (b.best_lap_time || 0),
    },
    {
      title: '平均圈速',
      dataIndex: 'avg_lap_time',
      key: 'avg_lap_time',
      render: (time?: number) => time ? `${time.toFixed(3)}s` : '-',
    },
    {
      title: '异常圈',
      dataIndex: 'abnormal_lap_count',
      key: 'abnormal_lap_count',
      render: (count: number) => count > 0 ? (
        <Tag color="red" icon={<WarningOutlined />}>{count}</Tag>
      ) : <Tag color="green">0</Tag>,
    },
    {
      title: '故障',
      dataIndex: 'fault_count',
      key: 'fault_count',
      render: (count: number) => count > 0 ? (
        <Tag color="red" icon={<ExclamationCircleOutlined />}>{count}</Tag>
      ) : <Tag color="green">0</Tag>,
    },
    {
      title: '调校变更',
      dataIndex: 'tuning_change_count',
      key: 'tuning_change_count',
      render: (count: number) => count > 0 ? (
        <Tag color="orange">{count}</Tag>
      ) : <Tag color="default">0</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space>
          <Tooltip title="查看详情">
            <Button
              type="link"
              icon={<EyeOutlined />}
              onClick={() => {
                setSelectedSession(record);
                setIsDetailModalOpen(true);
              }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const lapColumns: ColumnsType<LapDetail> = [
    {
      title: '圈数',
      dataIndex: 'lap_number',
      key: 'lap_number',
      width: 80,
      render: (num: number) => <Text strong>L{num}</Text>,
    },
    {
      title: '圈速',
      dataIndex: 'lap_time',
      key: 'lap_time',
      render: (time: number, record) => (
        <Text type={record.is_abnormal ? 'danger' : undefined} delete={record.is_abnormal}>
          {time.toFixed(3)}s
        </Text>
      ),
      sorter: (a, b) => a.lap_time - b.lap_time,
    },
    {
      title: 'S1',
      dataIndex: 'sector1_time',
      key: 'sector1_time',
      render: (time?: number) => time ? `${time.toFixed(3)}s` : '-',
    },
    {
      title: 'S2',
      dataIndex: 'sector2_time',
      key: 'sector2_time',
      render: (time?: number) => time ? `${time.toFixed(3)}s` : '-',
    },
    {
      title: 'S3',
      dataIndex: 'sector3_time',
      key: 'sector3_time',
      render: (time?: number) => time ? `${time.toFixed(3)}s` : '-',
    },
    {
      title: '最高速度',
      dataIndex: 'speed_max',
      key: 'speed_max',
      render: (speed?: number) => speed ? `${speed.toFixed(1)} km/h` : '-',
    },
    {
      title: '前胎温度',
      key: 'tire_temp_front',
      render: (_, record) => (
        <span>
          {record.tire_temp_front_left?.toFixed(0)}° / {record.tire_temp_front_right?.toFixed(0)}°
        </span>
      ),
    },
    {
      title: '后胎温度',
      key: 'tire_temp_rear',
      render: (_, record) => (
        <span>
          {record.tire_temp_rear_left?.toFixed(0)}° / {record.tire_temp_rear_right?.toFixed(0)}°
        </span>
      ),
    },
    {
      title: '异常标记',
      dataIndex: 'is_abnormal',
      key: 'is_abnormal',
      render: (isAbnormal: boolean, record) => (
        <Switch
          checked={isAbnormal}
          onChange={(checked) => {
            if (checked) {
              handleOpenAbnormalModal(record.id);
            } else {
              handleMarkAbnormal(record.id, false);
            }
          }}
        />
      ),
      width: 100,
    },
    {
      title: '异常原因',
      dataIndex: 'abnormal_reason',
      key: 'abnormal_reason',
      render: (reason?: string) => reason || '-',
    },
  ];

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title level={3} style={{ margin: 0 }}>
                <FileTextOutlined /> 练习会话复盘
              </Title>
              <Space>
                <Button
                  type="primary"
                  icon={<BarChartOutlined />}
                  onClick={() => setIsAggregateModalOpen(true)}
                >
                  聚合分析
                </Button>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  新建会话
                </Button>
              </Space>
            </div>

            <Row gutter={16}>
              <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="选择车手"
                allowClear
                value={selectedDriver || undefined}
                onChange={(value) => setSelectedDriver(value)}
              >
                {drivers.map((d: any) => (
                  <Option key={d.id} value={d.id}>
                    {d.name}
                  </Option>
                ))}
              </Select>
            </Col>
              <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="选择赛道"
                allowClear
                value={selectedTrack || undefined}
                onChange={(value) => setSelectedTrack(value)}
              >
                {tracks.map((t: any) => (
                  <Option key={t.id} value={t.id}>
                    {t.name}
                  </Option>
                ))}
              </Select>
            </Col>
              <Col span={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="选择车型"
                allowClear
                value={selectedKartModel || undefined}
                onChange={(value) => setSelectedKartModel(value)}
              >
                {kartModels.map((k: any) => (
                  <Option key={k.id} value={k.id}>
                    {k.name}
                  </Option>
                ))}
              </Select>
            </Col>
              <Col span={6}>
              <Button style={{ width: '100%' }} onClick={loadSessions}>
                刷新
              </Button>
            </Col>
          </Row>
          </Space>
        </Card>

        <Card title="会话列表">
          <Table
            columns={sessionColumns}
            dataSource={sessions}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 1400 }}
          />
        </Card>
      </Space>

      <Modal
        title="会话详情"
        open={isDetailModalOpen}
        width={1200}
        onCancel={() => setIsDetailModalOpen(false)}
        footer={[
          <Button key="add" type="primary" icon={<PlusOutlined />} onClick={() => setIsLapEntryModalOpen(true)}>
            添加圈速
          </Button>,
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>
            关闭
          </Button>,
        ]}
      >
        {selectedSession && (
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Descriptions bordered column={3} size="small">
              <Descriptions.Item label="车手">{selectedSession.driver_name}</Descriptions.Item>
              <Descriptions.Item label="赛道">{selectedSession.track_name}</Descriptions.Item>
              <Descriptions.Item label="车型">{selectedSession.kart_model_name}</Descriptions.Item>
              <Descriptions.Item label="调校方案">{selectedSession.setup_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="轮胎批次">{selectedSession.tire_batch_number || '-'}</Descriptions.Item>
              <Descriptions.Item label="日期">{dayjs(selectedSession.session_date).format('YYYY-MM-DD')}</Descriptions.Item>
              <Descriptions.Item label="时段">{selectedSession.time_of_day}</Descriptions.Item>
              <Descriptions.Item label="天气">{selectedSession.weather_condition}</Descriptions.Item>
              <Descriptions.Item label="赛道状态">{selectedSession.track_condition}</Descriptions.Item>
              <Descriptions.Item label="温度">{selectedSession.temperature?.toFixed(1)}°C</Descriptions.Item>
              <Descriptions.Item label="湿度">{selectedSession.humidity?.toFixed(0)}%</Descriptions.Item>
              <Descriptions.Item label="风速">{selectedSession.wind_speed?.toFixed(1)} m/s</Descriptions.Item>
            </Descriptions>

            <Row gutter={16}>
              <Col span={6}>
                <Statistic title="总圈数" value={selectedSession.total_laps} suffix="圈" />
              </Col>
              <Col span={6}>
                <Statistic title="最快圈速" value={selectedSession.best_lap_time} precision={3} suffix="s" valueStyle={{ color: '#52c41a' }} />
              </Col>
              <Col span={6}>
                <Statistic title="平均圈速" value={selectedSession.avg_lap_time} precision={3} suffix="s" />
              </Col>
              <Col span={6}>
                <Statistic title="圈速标准差" value={selectedSession.lap_time_std} precision={3} suffix="s" />
              </Col>
            </Row>

            {lapDetails.length > 0 ? (
              <>
                <Card title="圈速趋势图">
                  <ReactECharts option={getLapTimeChart()} style={{ height: 300 }} />
                </Card>

                {lapDetails[0].sector1_time && (
                  <Card title="分段时间分析">
                    <ReactECharts option={getSectorChart()} style={{ height: 300 }} />
                  </Card>
                )}

                <Card title="圈速明细">
                  <Table
                    columns={lapColumns}
                    dataSource={lapDetails}
                    rowKey="id"
                    pagination={false}
                    scroll={{ x: 1000 }}
                    size="small"
                  />
                </Card>
              </>
            ) : (
              <Card>
                <Empty description="暂无圈速数据" />
              </Card>
            )}

            {tuningChanges.length > 0 && (
              <Card title="调校变更历史">
                <Table
                  columns={[
                    { title: '变更类型', dataIndex: 'change_type', key: 'change_type' },
                    { title: '旧值', dataIndex: 'old_value', key: 'old_value' },
                    { title: '新值', dataIndex: 'new_value', key: 'new_value' },
                    { title: '变更人', dataIndex: 'changed_by', key: 'changed_by' },
                    { title: '变更原因', dataIndex: 'change_reason', key: 'change_reason', render: (r) => r || '-' },
                    {
                      title: '变更时间', dataIndex: 'changed_at', key: 'changed_at',
                      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
                    },
                  ]}
                  dataSource={tuningChanges}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </Card>
            )}

            {vehicleFaults.length > 0 && (
              <Card title="车辆故障记录">
                <Table
                  columns={[
                    { title: '故障类型', dataIndex: 'fault_type', key: 'fault_type' },
                    {
                      title: '严重程度', dataIndex: 'severity', key: 'severity',
                      render: (s: string) => {
                        const colors: Record<string, string> = { '轻微': 'blue', '中等': 'orange', '严重': 'red' };
                        return <Tag color={colors[s]}>{s}</Tag>;
                      }
                    },
                    { title: '描述', dataIndex: 'description', key: 'description', render: d => d || '-' },
                    {
                      title: '状态', dataIndex: 'resolved', key: 'resolved',
                      render: (r: boolean) => r ? <Tag color="green">已解决</Tag> : <Tag color="red">未解决</Tag>
                    },
                    {
                      title: '解决说明', dataIndex: 'resolution_notes', key: 'resolution_notes', render: n => n || '-' },
                    {
                      title: '操作', key: 'action',
                      render: (_, record) => !record.resolved && (
                        <Button type="link" onClick={() => handleResolveFault(record.id)}>标记解决</Button>
                      )
                    },
                  ]}
                  dataSource={vehicleFaults}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </Card>
            )}
          </Space>
        )}
      </Modal>

      <Modal
        title="新建练习会话"
        open={isCreateModalOpen}
        width={800}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateSession}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="driver_id" label="车手" rules={[{ required: true, message: '请选择车手' }]}>
                <Select placeholder="请选择车手">
                  {drivers.map((d: any) => (
                    <Option key={d.id} value={d.id}>{d.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="track_id" label="赛道" rules={[{ required: true, message: '请选择赛道' }]}>
                <Select placeholder="请选择赛道">
                  {tracks.map((t: any) => (
                    <Option key={t.id} value={t.id}>{t.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="kart_model_id" label="车型" rules={[{ required: true, message: '请选择车型' }]}>
                <Select placeholder="请选择车型">
                  {kartModels.map((k: any) => (
                    <Option key={k.id} value={k.id}>{k.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="tuning_setup_id" label="调校方案">
                <Select placeholder="请选择调校方案">
                  <Option value={undefined}>无</Option>
                  {setups.map((s: any) => (
                    <Option key={s.id} value={s.id}>{s.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="tire_batch_id" label="轮胎批次">
                <Select placeholder="请选择轮胎批次">
                  <Option value={undefined}>无</Option>
                  {tireBatches.map((t: any) => (
                    <Option key={t.id} value={t.id}>{t.batch_number}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="session_date" label="练习日期" rules={[{ required: true, message: '请选择日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="time_of_day" label="时段" rules={[{ required: true, message: '请选择时段' }]}>
                <Select placeholder="请选择时段">
                  {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'].map(time => (
                    <Option key={time} value={time}>{time}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="weather_condition" label="天气" rules={[{ required: true, message: '请选择天气' }]}>
                <Select placeholder="请选择天气">
                  <Option value="晴朗">晴朗</Option>
                  <Option value="多云">多云</Option>
                  <Option value="阴天">阴天</Option>
                  <Option value="小雨">小雨</Option>
                  <Option value="大雨">大雨</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="track_condition" label="赛道状态" rules={[{ required: true, message: '请选择赛道状态' }]}>
                <Select placeholder="请选择赛道状态">
                  <Option value="干燥">干燥</Option>
                  <Option value="微湿">微湿</Option>
                  <Option value="湿润">湿润</Option>
                  <Option value="积水">积水</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="temperature" label="温度 (°C)">
                <InputNumber style={{ width: '100%' }} min={-20} max={50} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="humidity" label="湿度 (%)">
                <InputNumber style={{ width: '100%' }} min={0} max={100} step={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="wind_speed" label="风速 (m/s)">
                <InputNumber style={{ width: '100%' }} min={0} max={50} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="notes" label="备注">
                <TextArea rows={3} placeholder="请输入备注信息" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setIsCreateModalOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={createLoading}>创建</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加圈速记录"
        open={isLapEntryModalOpen}
        width={700}
        onCancel={() => setIsLapEntryModalOpen(false)}
        footer={null}
      >
        <Form form={lapForm} layout="vertical" onFinish={handleAddLap}>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="lap_number" label="圈数" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="lap_time" label="圈速 (s)" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={0} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="is_abnormal" label="是否异常" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="sector1_time" label="S1 (s)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="sector2_time" label="S2 (s)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="sector3_time" label="S3 (s)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="speed_max" label="最高速度 (km/h)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="speed_avg" label="平均速度 (km/h)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="g_force_max" label="最大G值">
                <InputNumber style={{ width: '100%' }} min={0} step={0.1} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="tire_temp_front_left" label="前左胎温 (°C)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="tire_temp_front_right" label="前右胎温 (°C)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="tire_temp_rear_left" label="后左胎温 (°C)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="tire_temp_rear_right" label="后右胎温 (°C)">
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="abnormal_reason" label="异常原因">
                <Input placeholder="如果标记为异常，请输入原因" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="notes" label="备注">
                <TextArea rows={2} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setIsLapEntryModalOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit">添加</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="聚合复盘分析"
        open={isAggregateModalOpen}
        width={1000}
        onCancel={() => setIsAggregateModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsAggregateModalOpen(false)}>关闭</Button>,
        ]}
      >
        <Space orientation="vertical" size="large" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={12}>
              <Select
                style={{ width: '100%' }}
                value={groupBy}
                onChange={setGroupBy}
              >
                <Option value="track">按赛道聚合</Option>
                <Option value="kart_model">按车型聚合</Option>
                <Option value="driver">按车手聚合</Option>
                <Option value="weather">按天气聚合</Option>
                <Option value="time_of_day">按时段聚合</Option>
              </Select>
            </Col>
          </Row>

          {aggregateData.length > 0 ? (
            <>
              <Card title="性能对比">
                <ReactECharts option={getAggregateChart()} style={{ height: 350 }} />
              </Card>

              <Card title="详细数据">
                <Table
                  columns={[
                    {
                      title: '分组',
                      dataIndex: 'group_value',
                      key: 'group_value',
                      render: (v) => <Text strong>{v}</Text>,
                    },
                    {
                      title: '会话数',
                      dataIndex: 'session_count',
                      key: 'session_count',
                      render: (c) => <Tag color="blue">{c}</Tag>,
                    },
                    {
                      title: '总圈数',
                      dataIndex: 'total_laps',
                      key: 'total_laps',
                    },
                    {
                      title: '平均最快圈速',
                      dataIndex: 'avg_best_lap_time',
                      key: 'avg_best_lap_time',
                      render: (t) => `${t.toFixed(3)}s`,
                      sorter: (a, b) => a.avg_best_lap_time - b.avg_best_lap_time,
                    },
                    {
                      title: '平均圈速',
                      dataIndex: 'avg_avg_lap_time',
                      key: 'avg_avg_lap_time',
                      render: (t) => `${t.toFixed(3)}s`,
                    },
                    {
                      title: '圈速稳定性',
                      dataIndex: 'avg_lap_std',
                      key: 'avg_lap_std',
                      render: (std) => {
                        const color = std < 1 ? 'green' : std < 2 ? 'orange' : 'red';
                        return <Tag color={color}>{std.toFixed(3)}s</Tag>;
                      },
                    },
                    {
                      title: '前胎磨损',
                      dataIndex: 'avg_tire_wear_front',
                      key: 'avg_tire_wear_front',
                      render: (w) => `${w.toFixed(1)}%`,
                    },
                    {
                      title: '后胎磨损',
                      dataIndex: 'avg_tire_wear_rear',
                      key: 'avg_tire_wear_rear',
                      render: (w) => `${w.toFixed(1)}%`,
                    },
                    {
                      title: '异常圈率',
                      dataIndex: 'abnormal_lap_rate',
                      key: 'abnormal_lap_rate',
                      render: (r) => {
                        const color = r < 0.05 ? 'green' : r < 0.1 ? 'orange' : 'red';
                        return <Tag color={color}>{(r * 100).toFixed(1)}%</Tag>;
                      },
                    },
                  ]}
                  dataSource={aggregateData}
                  rowKey="group_value"
                  pagination={false}
                  scroll={{ x: 1200 }}
                />
              </Card>
            </>
          ) : (
            <Card>
              <Empty description="暂无聚合数据" />
            </Card>
          )}
        </Space>
      </Modal>

      <Modal
        title="标记为异常圈"
        open={isAbnormalModalOpen}
        onCancel={() => {
          setIsAbnormalModalOpen(false);
          setAbnormalTargetId(null);
        }}
        onOk={handleConfirmAbnormal}
        okText="确认标记"
        cancelText="取消"
      >
        <Form form={abnormalForm} layout="vertical">
          <Form.Item
            name="reason"
            label="异常原因"
            rules={[{ required: true, message: '请选择异常原因' }]}
          >
            <Select placeholder="请选择异常原因">
              <Option value="堵车">堵车</Option>
              <Option value="失误冲出赛道">失误冲出赛道</Option>
              <Option value="引擎故障">引擎故障</Option>
              <Option value="轮胎抱死">轮胎抱死</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="确认解决故障"
        open={isResolveFaultModalOpen}
        onCancel={() => {
          setIsResolveFaultModalOpen(false);
          setResolveFaultTargetId(null);
        }}
        onOk={handleConfirmResolveFault}
        okText="确认解决"
        cancelText="取消"
      >
        <Form form={resolveFaultForm} layout="vertical">
          <Form.Item name="resolution_notes" label="解决说明">
            <TextArea rows={3} placeholder="请输入解决说明" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SessionReview;
