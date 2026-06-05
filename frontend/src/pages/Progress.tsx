import { useState, useEffect } from 'react';
import {
  Card,
  Space,
  Typography,
  Select,
  Row,
  Col,
  Statistic,
  Progress as AntProgress,
  Empty,
  Table,
  Tag,
} from 'antd';
import {
  RiseOutlined,
  UserOutlined,
  FlagOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  ArrowUpOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { analysisApi, driverApi, trackApi } from '../services/api';
import type { Driver, Track, DriverProgress } from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

const Progress = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [progress, setProgress] = useState<DriverProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    driverApi.getDrivers().then((res) => {
      setDrivers(res.data);
      if (res.data.length > 0) {
        setSelectedDriver(res.data[0].id);
      }
    });
    trackApi.getTracks().then((res) => setTracks(res.data));
  }, []);

  useEffect(() => {
    if (selectedDriver) {
      setLoading(true);
      analysisApi
        .getDriverProgress(selectedDriver, selectedTrack || undefined)
        .then((res) => {
          if ('message' in res.data) {
            setMessage(res.data.message);
            setProgress(null);
          } else {
            setProgress(res.data);
            setMessage('');
          }
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [selectedDriver, selectedTrack]);

  const getTrendChartOption = () => {
    if (!progress || progress.history.length === 0) return {};

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const date = params[0].axisValue;
          let result = `<div>${date}</div>`;
          params.forEach((param: any) => {
            result += `<div>${param.marker} ${param.seriesName}: ${param.value}s</div>`;
          });
          return result;
        },
      },
      legend: {
        data: ['最快圈速', '平均圈速'],
        bottom: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: progress.history.map((h) => dayjs(h.date).format('MM-DD')),
      },
      yAxis: {
        type: 'value',
        name: '秒',
        inverse: true,
      },
      series: [
        {
          name: '最快圈速',
          type: 'line',
          smooth: true,
          data: progress.history.map((h) => h.best_lap),
          itemStyle: { color: '#52c41a' },
          areaStyle: { opacity: 0.2, color: '#52c41a' },
          markPoint: {
            data: [
              { type: 'min', name: '最快' },
              { type: 'max', name: '最慢' },
            ],
          },
        },
        {
          name: '平均圈速',
          type: 'line',
          smooth: true,
          data: progress.history.map((h) => h.avg_lap),
          itemStyle: { color: '#1890ff' },
          areaStyle: { opacity: 0.2, color: '#1890ff' },
        },
      ],
    };
  };

  const getHistogramOption = () => {
    if (!progress || progress.history.length === 0) return {};

    const bestTimes = progress.history.map((h) => h.best_lap);
    const minTime = Math.min(...bestTimes);
    const maxTime = Math.max(...bestTimes);
    const bucketSize = 0.5;
    const buckets: Record<string, number> = {};

    bestTimes.forEach((time) => {
      const bucket = Math.floor((time - minTime) / bucketSize) * bucketSize + minTime;
      const key = bucket.toFixed(1);
      buckets[key] = (buckets[key] || 0) + 1;
    });

    const sortedKeys = Object.keys(buckets).sort((a, b) => parseFloat(a) - parseFloat(b));

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          return `<div>${params[0].axisValue}s - ${(parseFloat(params[0].axisValue) + bucketSize).toFixed(1)}s</div>
                  <div>次数: ${params[0].value}</div>`;
        },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: sortedKeys,
        name: '圈速区间 (s)',
      },
      yAxis: {
        type: 'value',
        name: '次数',
      },
      series: [
        {
          type: 'bar',
          data: sortedKeys.map((k) => buckets[k]),
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#1890ff' },
                { offset: 1, color: '#91d5ff' },
              ],
            },
          },
          label: {
            show: true,
            position: 'top',
          },
        },
      ],
    };
  };

  const historyColumns: ColumnsType<DriverProgress['history'][0]> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
      sorter: (a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf(),
    },
    {
      title: '最快圈速',
      dataIndex: 'best_lap',
      key: 'best_lap',
      render: (time: number) => (
        <Text strong type="success">
          <ClockCircleOutlined /> {time.toFixed(3)}s
        </Text>
      ),
      sorter: (a, b) => a.best_lap - b.best_lap,
    },
    {
      title: '平均圈速',
      dataIndex: 'avg_lap',
      key: 'avg_lap',
      render: (time: number) => `${time.toFixed(3)}s`,
      sorter: (a, b) => a.avg_lap - b.avg_lap,
    },
    {
      title: '赛道',
      dataIndex: 'track_id',
      key: 'track_id',
      render: (id: number) => {
        const track = tracks.find((t) => t.id === id);
        return track ? track.name : '未知';
      },
    },
  ];

  const getProgressColor = (percent: number) => {
    if (percent >= 10) return '#52c41a';
    if (percent >= 5) return '#faad14';
    return '#f5222d';
  };

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Title level={3} style={{ margin: 0 }}>
              <RiseOutlined /> 个人进步分析
            </Title>

            <Row gutter={16}>
              <Col span={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择车手"
                  value={selectedDriver}
                  onChange={setSelectedDriver}
                >
                  {drivers.map((driver) => (
                    <Option key={driver.id} value={driver.id}>
                      <UserOutlined /> {driver.name} ({driver.license_number})
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col span={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="筛选赛道（可选）"
                  allowClear
                  value={selectedTrack}
                  onChange={setSelectedTrack}
                >
                  {tracks.map((track) => (
                    <Option key={track.id} value={track.id}>
                      <FlagOutlined /> {track.name}
                    </Option>
                  ))}
                </Select>
              </Col>
            </Row>
          </Space>
        </Card>

        {loading ? null : progress ? (
          <>
            <Card title="进步总览">
              <Row gutter={16}>
                <Col span={6}>
                  <Statistic
                    title="首次练习"
                    value={dayjs(progress.first_session).format('YYYY-MM-DD')}
                    prefix={<FlagOutlined />}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="最近练习"
                    value={dayjs(progress.last_session).format('YYYY-MM-DD')}
                    prefix={<TrophyOutlined />}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="总练习次数"
                    value={progress.total_sessions}
                    suffix="次"
                    prefix={<FlagOutlined />}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="总圈数"
                    value={progress.total_laps}
                    suffix="圈"
                  />
                </Col>
              </Row>
            </Card>

            <Card title="成绩进步">
              <Row gutter={[16, 16]} align="middle">
                <Col span={8}>
                  <Statistic
                    title="首次最快圈速"
                    value={progress.first_best_lap}
                    precision={3}
                    suffix="秒"
                    valueStyle={{ color: '#faad14' }}
                  />
                </Col>
                <Col span={8} style={{ textAlign: 'center' }}>
                  <div style={{ marginBottom: 8 }}>
                    <ArrowUpOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                  </div>
                  <AntProgress
                    type="dashboard"
                    percent={Math.min(100, Math.abs(progress.improvement_percent) * 2)}
                    format={() => (
                      <span style={{ color: getProgressColor(Math.abs(progress.improvement_percent)) }}>
                        {progress.improvement_percent.toFixed(1)}%
                      </span>
                    )}
                    strokeColor={getProgressColor(Math.abs(progress.improvement_percent))}
                  />
                  <div style={{ marginTop: 8 }}>
                    <Tag color={progress.improvement_seconds > 0 ? 'green' : 'red'}>
                      {progress.improvement_seconds > 0 ? '提升' : '退步'}{' '}
                      {Math.abs(progress.improvement_seconds).toFixed(3)} 秒
                    </Tag>
                  </div>
                </Col>
                <Col span={8}>
                  <Statistic
                    title="最新最快圈速"
                    value={progress.latest_best_lap}
                    precision={3}
                    suffix="秒"
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Col>
              </Row>
            </Card>

            <Row gutter={16}>
              <Col span={16}>
                <Card title="圈速趋势">
                  <ReactECharts option={getTrendChartOption()} style={{ height: 350 }} />
                </Card>
              </Col>
              <Col span={8}>
                <Card title="圈速分布">
                  <ReactECharts option={getHistogramOption()} style={{ height: 350 }} />
                </Card>
              </Col>
            </Row>

            <Card title="历史记录">
              <Table
                columns={historyColumns}
                dataSource={progress.history}
                rowKey={(_, index) => index?.toString() || '0'}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
              />
            </Card>
          </>
        ) : (
          <Card>
            <Empty description={<Text type="secondary">{message || '暂无数据'}</Text>} />
          </Card>
        )}
      </Space>
    </div>
  );
};

export default Progress;
