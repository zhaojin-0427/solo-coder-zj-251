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
  Alert,
  Tag,
  Button,
  Empty,
} from 'antd';
import {
  BarChartOutlined,
  ThunderboltOutlined,
  RiseOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ReactECharts from 'echarts-for-react';
import { analysisApi, trackApi, tuningSetupApi, kartModelApi } from '../services/api';
import type {
  Track,
  TuningSetup,
  KartModel,
  TuningComparison,
  RecommendedSetup,
} from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

const Comparison = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [kartModels, setKartModels] = useState<KartModel[]>([]);
  const [setups, setSetups] = useState<TuningSetup[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [selectedKartModel, setSelectedKartModel] = useState<number | null>(null);
  const [selectedSetups, setSelectedSetups] = useState<number[]>([]);
  const [comparisonData, setComparisonData] = useState<TuningComparison[]>([]);
  const [recommendedSetups, setRecommendedSetups] = useState<RecommendedSetup[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    trackApi.getTracks().then((res) => {
      setTracks(res.data);
      if (res.data.length > 0) {
        setSelectedTrack(res.data[0].id);
      }
    });
    kartModelApi.getKartModels().then((res) => {
      setKartModels(res.data);
      if (res.data.length > 0) {
        setSelectedKartModel(res.data[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedTrack && selectedKartModel) {
      tuningSetupApi
        .getTuningSetups({ kart_model_id: selectedKartModel })
        .then((res) => setSetups(res.data));

      analysisApi
        .getRecommendedSetup(selectedTrack, selectedKartModel)
        .then((res) => setRecommendedSetups(res.data));
    }
  }, [selectedTrack, selectedKartModel]);

  useEffect(() => {
    if (selectedTrack && selectedSetups.length > 0) {
      setLoading(true);
      analysisApi
        .compareTuningSetups(selectedTrack, selectedSetups)
        .then((res) => {
          setComparisonData(res.data);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setComparisonData([]);
    }
  }, [selectedTrack, selectedSetups]);

  const getRadarChartOption = () => {
    if (comparisonData.length === 0) return {};

    const indicators = [
      { name: '圈速表现', max: 100 },
      { name: '稳定性', max: 100 },
      { name: '轮胎耐用', max: 100 },
      { name: '燃油效率', max: 100 },
    ];

    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];

    const seriesData = comparisonData.map((item, index) => {
      const bestTime = Math.min(...comparisonData.map((d) => d.avg_best_lap));
      const scoreSpeed = Math.max(0, 100 - ((item.avg_best_lap - bestTime) / bestTime) * 500);
      const scoreStability = Math.max(
        0,
        100 - ((item.avg_avg_lap - item.avg_best_lap) / item.avg_best_lap) * 1000,
      );
      const scoreTire = Math.max(
        0,
        100 - ((item.avg_tire_wear_front + item.avg_tire_wear_rear) / 50) * 100,
      );
      const scoreFuel = item.fuel_efficiency
        ? Math.max(0, 100 - (item.fuel_efficiency / 5) * 100)
        : 50;

      return {
        value: [
          Math.min(100, scoreSpeed),
          Math.min(100, scoreStability),
          Math.min(100, scoreTire),
          Math.min(100, scoreFuel),
        ],
        name: item.setup_name,
        itemStyle: { color: colors[index % colors.length] },
        areaStyle: { opacity: 0.2 },
      };
    });

    return {
      tooltip: {},
      legend: {
        data: comparisonData.map((d) => d.setup_name),
        bottom: 0,
      },
      radar: {
        indicator: indicators,
        radius: '60%',
      },
      series: [
        {
          type: 'radar',
          data: seriesData,
        },
      ],
    };
  };

  const getBarChartOption = () => {
    if (comparisonData.length === 0) return {};

    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: ['平均最快圈速', '平均圈速'],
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
        data: comparisonData.map((d) => d.setup_name),
        axisLabel: { rotate: 15 },
      },
      yAxis: {
        type: 'value',
        name: '秒',
      },
      series: [
        {
          name: '平均最快圈速',
          type: 'bar',
          data: comparisonData.map((d) => d.avg_best_lap),
          itemStyle: { color: colors[0] },
          label: { show: true, position: 'top', formatter: '{c}s' },
        },
        {
          name: '平均圈速',
          type: 'bar',
          data: comparisonData.map((d) => d.avg_avg_lap),
          itemStyle: { color: colors[1] },
          label: { show: true, position: 'top', formatter: '{c}s' },
        },
      ],
    };
  };

  const columns: ColumnsType<TuningComparison> = [
    {
      title: '排名',
      key: 'rank',
      width: 80,
      render: (_, __, index) => {
        if (index === 0) {
          return <Tag color="gold" icon={<ThunderboltOutlined />}>最优</Tag>;
        }
        return <Text strong>{index + 1}</Text>;
      },
    },
    {
      title: '方案名称',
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
      title: '平均最快圈速',
      dataIndex: 'avg_best_lap',
      key: 'avg_best_lap',
      render: (time: number, _, index) => (
        <Text strong={index === 0} type={index === 0 ? 'success' : undefined}>
          {time.toFixed(3)}s
        </Text>
      ),
      sorter: (a, b) => a.avg_best_lap - b.avg_best_lap,
    },
    {
      title: '平均圈速',
      dataIndex: 'avg_avg_lap',
      key: 'avg_avg_lap',
      render: (time: number) => `${time.toFixed(3)}s`,
    },
    {
      title: '测试次数',
      dataIndex: 'total_sessions',
      key: 'total_sessions',
      render: (count: number) => <Tag color="blue">{count} 次</Tag>,
    },
    {
      title: '前胎磨损',
      dataIndex: 'avg_tire_wear_front',
      key: 'avg_tire_wear_front',
      render: (wear: number) => `${wear.toFixed(1)}%`,
    },
    {
      title: '后胎磨损',
      dataIndex: 'avg_tire_wear_rear',
      key: 'avg_tire_wear_rear',
      render: (wear: number) => `${wear.toFixed(1)}%`,
    },
    {
      title: '燃油消耗',
      dataIndex: 'fuel_efficiency',
      key: 'fuel_efficiency',
      render: (fuel?: number) => (fuel ? `${fuel.toFixed(2)}L` : '-'),
    },
  ];

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Title level={3} style={{ margin: 0 }}>
              <BarChartOutlined /> 调校对比分析
            </Title>

            <Row gutter={16}>
              <Col span={8}>
                <Select
                  style={{ width: '100%' }}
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
              </Col>
              <Col span={8}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择车型"
                  value={selectedKartModel}
                  onChange={setSelectedKartModel}
                >
                  {kartModels.map((model) => (
                    <Option key={model.id} value={model.id}>
                      {model.name}
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col span={8}>
                <Select
                  mode="multiple"
                  style={{ width: '100%' }}
                  placeholder="选择要对比的调校方案（最多5个）"
                  value={selectedSetups}
                  onChange={(value) => setSelectedSetups(value.slice(0, 5))}
                  maxTagCount={5}
                >
                  {setups.map((setup) => (
                    <Option key={setup.id} value={setup.id}>
                      {setup.name}
                    </Option>
                  ))}
                </Select>
              </Col>
            </Row>

            {recommendedSetups.length > 0 && selectedTrack && selectedKartModel && (
              <Alert
                message="系统推荐"
                description={
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <Text>
                      根据历史数据分析，以下调校方案在该赛道表现最佳：
                    </Text>
                    {recommendedSetups.slice(0, 3).map((setup, index) => (
                      <div key={setup.setup_id}>
                        <Tag color={index === 0 ? 'gold' : 'blue'}>
                          <RiseOutlined /> 推荐 {index + 1}
                        </Tag>
                        <Text strong> {setup.setup_name}</Text>
                        <Text type="secondary"> - </Text>
                        <Text type="success">
                          平均最快 {setup.avg_best_lap.toFixed(2)}s，
                          提升 {setup.improvement_percent.toFixed(1)}%，
                          置信度 {(setup.confidence * 100).toFixed(0)}%
                        </Text>
                        <Button
                          type="link"
                          size="small"
                          onClick={() => {
                            if (!selectedSetups.includes(setup.setup_id)) {
                              setSelectedSetups([...selectedSetups, setup.setup_id].slice(0, 5));
                            }
                          }}
                        >
                          加入对比
                        </Button>
                      </div>
                    ))}
                  </Space>
                }
                type="success"
                showIcon
                icon={<CheckCircleOutlined />}
              />
            )}
          </Space>
        </Card>

        {comparisonData.length > 0 ? (
          <>
            <Card title="性能对比总览">
              <Row gutter={16}>
                <Col span={12}>
                  <ReactECharts option={getRadarChartOption()} style={{ height: 350 }} />
                </Col>
                <Col span={12}>
                  <ReactECharts option={getBarChartOption()} style={{ height: 350 }} />
                </Col>
              </Row>
            </Card>

            {comparisonData[0] && (
              <Card title="最优方案指标">
                <Row gutter={16}>
                  <Col span={6}>
                    <Statistic
                      title="最优方案"
                      value={comparisonData[0].setup_name}
                      prefix={<ThunderboltOutlined />}
                      valueStyle={{ color: '#faad14' }}
                    />
                  </Col>
                  <Col span={6}>
                    <Statistic
                      title="平均最快圈速"
                      value={comparisonData[0].avg_best_lap}
                      precision={3}
                      suffix="秒"
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </Col>
                  <Col span={6}>
                    <Statistic
                      title="测试次数"
                      value={comparisonData[0].total_sessions}
                      suffix="次"
                    />
                  </Col>
                  <Col span={6}>
                    <Statistic
                      title="相比次优提升"
                      value={
                        comparisonData.length > 1
                          ? (
                              ((comparisonData[1].avg_best_lap - comparisonData[0].avg_best_lap) /
                                comparisonData[1].avg_best_lap) *
                              100
                            ).toFixed(2)
                          : 0
                      }
                      suffix="%"
                      prefix={<RiseOutlined />}
                      valueStyle={{ color: '#1890ff' }}
                    />
                  </Col>
                </Row>
              </Card>
            )}

            <Card title="详细对比数据">
              <Table
                columns={columns}
                dataSource={comparisonData}
                rowKey="setup_id"
                loading={loading}
                pagination={false}
              />
            </Card>
          </>
        ) : (
          <Card>
            <Empty
              description={
                <Space orientation="vertical">
                  <Text type="secondary">请选择至少一个调校方案进行对比</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    提示：系统会根据历史数据为您推荐最优配置
                  </Text>
                </Space>
              }
            />
          </Card>
        )}
      </Space>
    </div>
  );
};

export default Comparison;
