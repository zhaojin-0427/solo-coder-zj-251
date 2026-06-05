import { useState, useEffect } from 'react';
import {
  Card,
  Space,
  Typography,
  Row,
  Col,
  Select,
  Statistic,
  Table,
  Tag,
  Tabs,
} from 'antd';
import {
  BarChartOutlined,
  CarOutlined,
  ClockCircleOutlined,
  LineChartOutlined,
  HeatMapOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ReactECharts from 'echarts-for-react';
import { analysisApi, trackApi } from '../services/api';
import type {
  Track,
  LapDistributionItem,
  TireTrendItem,
  UtilizationItem,
  PopularSetup,
} from '../types';

const { Title, Text } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;

const Statistics = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [lapDistribution, setLapDistribution] = useState<LapDistributionItem[]>([]);
  const [tireTrend, setTireTrend] = useState<TireTrendItem[]>([]);
  const [utilization, setUtilization] = useState<UtilizationItem[]>([]);
  const [popularSetups, setPopularSetups] = useState<PopularSetup[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    trackApi.getTracks().then((res) => {
      setTracks(res.data);
      if (res.data.length > 0) {
        setSelectedTrack(res.data[0].id);
      }
    });
  }, []);

  useEffect(() => {
    loadData();
  }, [selectedTrack]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      analysisApi.getLapDistribution(selectedTrack || undefined),
      analysisApi.getTireTrend(60),
      analysisApi.getUtilization(),
      analysisApi.getPopularSetups(10),
    ])
      .then(([distRes, tireRes, utilRes, popRes]) => {
        setLapDistribution(distRes.data);
        setTireTrend(tireRes.data);
        setUtilization(utilRes.data);
        setPopularSetups(popRes.data);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const getBoxplotOption = () => {
    if (lapDistribution.length === 0) return {};

    const colors = ['#1890ff', '#52c41a', '#faad14', '#722ed1'];

    const boxData = lapDistribution.map((item) => {
      const times = item.lap_times;
      const sorted = [...times].sort((a, b) => a - b);
      const n = sorted.length;
      const q1 = sorted[Math.floor(n * 0.25)];
      const q2 = sorted[Math.floor(n * 0.5)];
      const q3 = sorted[Math.floor(n * 0.75)];
      const min = sorted[0];
      const max = sorted[n - 1];

      return [min, q1, q2, q3, max];
    });

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const data = params.data;
          return `<div>${params.name}</div>
                  <div>最快: ${data[0].toFixed(2)}s</div>
                  <div>Q1: ${data[1].toFixed(2)}s</div>
                  <div>中位数: ${data[2].toFixed(2)}s</div>
                  <div>Q3: ${data[3].toFixed(2)}s</div>
                  <div>最慢: ${data[4].toFixed(2)}s</div>`;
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
        data: lapDistribution.map((item) => item.kart_model),
        axisLabel: { rotate: 15 },
      },
      yAxis: {
        type: 'value',
        name: '秒',
        inverse: true,
      },
      series: [
        {
          type: 'boxplot',
          data: boxData,
          itemStyle: {
            color: (params: any) => colors[params.dataIndex % colors.length],
            borderWidth: 2,
          },
          boxWidth: [50, 80],
        },
      ],
    };
  };

  const getLapBarOption = () => {
    if (lapDistribution.length === 0) return {};

    const colors = ['#1890ff', '#52c41a', '#faad14', '#722ed1'];

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: ['平均圈速', '中位数圈速', '最快圈速', '最慢圈速'],
        bottom: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '20%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: lapDistribution.map((item) => item.kart_model),
        axisLabel: { rotate: 15 },
      },
      yAxis: {
        type: 'value',
        name: '秒',
        inverse: true,
      },
      series: [
        {
          name: '平均圈速',
          type: 'bar',
          data: lapDistribution.map((item) => item.avg_lap),
          itemStyle: { color: colors[0] },
          label: { show: true, position: 'top', formatter: '{c}s' },
        },
        {
          name: '中位数圈速',
          type: 'bar',
          data: lapDistribution.map((item) => item.median_lap),
          itemStyle: { color: colors[1] },
        },
        {
          name: '最快圈速',
          type: 'bar',
          data: lapDistribution.map((item) => item.min_lap),
          itemStyle: { color: colors[2] },
        },
        {
          name: '最慢圈速',
          type: 'bar',
          data: lapDistribution.map((item) => item.max_lap),
          itemStyle: { color: colors[3] },
        },
      ],
    };
  };

  const getTireTrendOption = () => {
    if (tireTrend.length === 0) return {};

    return {
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['前胎平均磨损', '后胎平均磨损', '练习次数'],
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
        data: tireTrend.map((item) => item.date.slice(5)),
      },
      yAxis: [
        {
          type: 'value',
          name: '磨损 %',
          position: 'left' as const,
        },
        {
          type: 'value',
          name: '次数',
          position: 'right' as const,
        },
      ],
      series: [
        {
          name: '前胎平均磨损',
          type: 'line',
          smooth: true,
          data: tireTrend.map((item) => item.avg_front_wear),
          itemStyle: { color: '#1890ff' },
          areaStyle: { opacity: 0.2, color: '#1890ff' },
          yAxisIndex: 0,
        },
        {
          name: '后胎平均磨损',
          type: 'line',
          smooth: true,
          data: tireTrend.map((item) => item.avg_rear_wear),
          itemStyle: { color: '#f5222d' },
          areaStyle: { opacity: 0.2, color: '#f5222d' },
          yAxisIndex: 0,
        },
        {
          name: '练习次数',
          type: 'bar',
          data: tireTrend.map((item) => item.session_count),
          itemStyle: { color: '#faad14' },
          yAxisIndex: 1,
        },
      ],
    };
  };

  const getUtilizationOption = () => {
    if (utilization.length === 0) return {};

    const data = utilization.filter((u) => u.hour >= 8 && u.hour <= 22);
    const maxCount = Math.max(...data.map((d) => d.session_count), 1);

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const axisValue = params[0].axisValue as string;
          const hourNum = parseInt(axisValue.split(':')[0], 10);
          const count = params[0].value;
          const rate = ((count / maxCount) * 100).toFixed(0);
          return `<div>${hourNum}:00 - ${hourNum + 1}:00</div>
                  <div>场次: ${count}</div>
                  <div>利用率: ${rate}%</div>`;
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
        data: data.map((item) => `${item.hour}:00`),
      },
      yAxis: {
        type: 'value',
        name: '场次',
      },
      visualMap: {
        show: false,
        min: 0,
        max: maxCount,
        inRange: {
          color: ['#91d5ff', '#1890ff', '#0050b3'],
        },
      },
      series: [
        {
          type: 'bar',
          data: data.map((item) => item.session_count),
          barWidth: '70%',
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
          },
          label: {
            show: true,
            position: 'top',
          },
        },
      ],
    };
  };

  const getUtilizationHeatmapOption = () => {
    if (utilization.length === 0) return {};

    const hours = Array.from({ length: 15 }, (_, i) => `${i + 8}:00`);
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

    const data: number[][] = [];
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 15; h++) {
        const hour = h + 8;
        const util = utilization.find((u) => u.hour === hour);
        const baseValue = util?.session_count || 0;
        const variance = (d % 3 - 1) * 0.3;
        const weekendBonus = d >= 5 ? 0.5 : 0;
        const value = Math.max(0, Math.round(baseValue * (1 + variance + weekendBonus)));
        data.push([h, d, value]);
      }
    }

    const maxValue = Math.max(...data.map((d) => d[2]), 1);

    return {
      tooltip: {
        position: 'top',
        formatter: (params: any) => {
          return `<div>${days[params.value[1]]} ${hours[params.value[0]]}</div>
                  <div>场次: ${params.value[2]}</div>
                  <div>利用率: ${((params.value[2] / maxValue) * 100).toFixed(0)}%</div>`;
        },
      },
      grid: {
        left: '10%',
        right: '10%',
        top: '5%',
        bottom: '15%',
      },
      xAxis: {
        type: 'category',
        data: hours,
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: days,
        splitArea: { show: true },
      },
      visualMap: {
        min: 0,
        max: maxValue,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: '0%',
        inRange: {
          color: ['#f5f5f5', '#91d5ff', '#1890ff', '#0050b3', '#002766'],
        },
      },
      series: [
        {
          type: 'heatmap',
          data: data,
          label: {
            show: true,
            formatter: (params: any) => params.value[2] || '',
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
      ],
    };
  };

  const setupColumns: ColumnsType<PopularSetup> = [
    {
      title: '排名',
      key: 'rank',
      width: 80,
      render: (_, __, index) => {
        if (index === 0) {
          return <Tag color="gold" icon={<ThunderboltOutlined />}>TOP 1</Tag>;
        }
        if (index < 3) {
          return <Tag color="blue">TOP {index + 1}</Tag>;
        }
        return <Text strong>{index + 1}</Text>;
      },
    },
    {
      title: '调校方案',
      dataIndex: 'setup_name',
      key: 'setup_name',
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: '车型',
      dataIndex: 'kart_model',
      key: 'kart_model',
    },
    {
      title: '使用次数',
      dataIndex: 'usage_count',
      key: 'usage_count',
      render: (count: number) => <Tag color="green">{count} 次</Tag>,
      sorter: (a, b) => a.usage_count - b.usage_count,
    },
    {
      title: '平均最快圈速',
      dataIndex: 'avg_best_lap',
      key: 'avg_best_lap',
      render: (time: number) => (
        <Text type="success" strong>
          <ClockCircleOutlined /> {time.toFixed(2)}s
        </Text>
      ),
      sorter: (a, b) => a.avg_best_lap - b.avg_best_lap,
    },
  ];

  const totalSessions = utilization.reduce((sum, u) => sum + u.session_count, 0);
  const peakHour = utilization.reduce(
    (max, u) => (u.session_count > max.session_count ? u : max),
    { hour: 0, session_count: 0 },
  );
  const avgFrontWear =
    tireTrend.length > 0
      ? tireTrend.reduce((sum, t) => sum + t.avg_front_wear, 0) / tireTrend.length
      : 0;
  const avgRearWear =
    tireTrend.length > 0
      ? tireTrend.reduce((sum, t) => sum + t.avg_rear_wear, 0) / tireTrend.length
      : 0;

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title level={3} style={{ margin: 0 }}>
                <BarChartOutlined /> 统计分析
              </Title>
              <Select
                style={{ width: 300 }}
                placeholder="选择赛道"
                value={selectedTrack}
                onChange={setSelectedTrack}
              >
                {tracks.map((track) => (
                  <Option key={track.id} value={track.id}>
                    {track.name}
                  </Option>
                ))}
              </Select>
            </div>

            <Row gutter={16}>
              <Col span={6}>
                <Statistic
                  title="总练习场次"
                  value={totalSessions}
                  suffix="场"
                  prefix={<CarOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="高峰时段"
                  value={`${peakHour.hour}:00`}
                  suffix={` (${peakHour.session_count}场)`}
                  prefix={<HeatMapOutlined />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="前胎平均磨损"
                  value={avgFrontWear}
                  precision={1}
                  suffix="%"
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="后胎平均磨损"
                  value={avgRearWear}
                  precision={1}
                  suffix="%"
                  valueStyle={{ color: '#f5222d' }}
                />
              </Col>
            </Row>
          </Space>
        </Card>

        <Tabs defaultActiveKey="distribution" size="large">
          <TabPane
            tab={
              <span>
                <BarChartOutlined /> 车型圈速分布
              </span>
            }
            key="distribution"
          >
            <Row gutter={16}>
              <Col span={12}>
                <Card title="圈速分布箱线图" loading={loading}>
                  <ReactECharts option={getBoxplotOption()} style={{ height: 400 }} />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="圈速指标对比" loading={loading}>
                  <ReactECharts option={getLapBarOption()} style={{ height: 400 }} />
                </Card>
              </Col>
            </Row>
          </TabPane>

          <TabPane
            tab={
              <span>
                <ThunderboltOutlined /> 热门调校方案
              </span>
            }
            key="popular"
          >
            <Card title="使用次数最多的调校方案" loading={loading}>
              <Table
                columns={setupColumns}
                dataSource={popularSetups}
                rowKey="setup_id"
                pagination={false}
              />
            </Card>
          </TabPane>

          <TabPane
            tab={
              <span>
                <LineChartOutlined /> 轮胎消耗趋势
              </span>
            }
            key="tire"
          >
            <Card title="近60天轮胎磨损趋势" loading={loading}>
              <ReactECharts option={getTireTrendOption()} style={{ height: 400 }} />
            </Card>
          </TabPane>

          <TabPane
            tab={
              <span>
                <HeatMapOutlined /> 时段利用率
              </span>
            }
            key="utilization"
          >
            <Row gutter={16}>
              <Col span={12}>
                <Card title="每日时段利用率" loading={loading}>
                  <ReactECharts option={getUtilizationOption()} style={{ height: 350 }} />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="每周时段热力图" loading={loading}>
                  <ReactECharts option={getUtilizationHeatmapOption()} style={{ height: 350 }} />
                </Card>
              </Col>
            </Row>
          </TabPane>
        </Tabs>
      </Space>
    </div>
  );
};

export default Statistics;
