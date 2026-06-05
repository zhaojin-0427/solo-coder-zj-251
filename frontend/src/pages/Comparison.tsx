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
  List,
  Divider,
  Badge,
} from 'antd';
import {
  BarChartOutlined,
  ThunderboltOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
  ExperimentOutlined,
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
  SetupComparisonWithReason,
  RecommendedSetupWithReason,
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
  const [recommendedSetupsWithReason, setRecommendedSetupsWithReason] = useState<RecommendedSetupWithReason[]>([]);
  const [compareDataWithReason, setCompareDataWithReason] = useState<SetupComparisonWithReason[]>([]);
  const [showReason, setShowReason] = useState(true);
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

      analysisApi
        .getRecommendedSetupWithReason(selectedTrack, selectedKartModel)
        .then((res) => setRecommendedSetupsWithReason(res.data));
    }
  }, [selectedTrack, selectedKartModel]);

  useEffect(() => {
    if (selectedTrack && selectedSetups.length > 0) {
      setLoading(true);
      analysisApi
        .compareTuningSetups(selectedTrack, selectedSetups)
        .then((res) => {
          setComparisonData(res.data);
        });

      analysisApi
        .compareTuningSetupsWithReason(selectedTrack, selectedSetups)
        .then((res) => {
          setCompareDataWithReason(res.data);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setComparisonData([]);
      setCompareDataWithReason([]);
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

  const renderReasonCards = () => {
    if (recommendedSetupsWithReason.length === 0) return null;

    return recommendedSetupsWithReason.map((setup, index) => (
      <Card
        key={setup.setup_id}
        type="inner"
        title={
          <Space>
            <Tag color={index === 0 ? 'gold' : 'blue'} icon={<ThunderboltOutlined />}>
              推荐 {index + 1}
            </Tag>
            <Text strong>{setup.setup_name}</Text>
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={6}>
              <Statistic
                title="平均最快圈速"
                value={setup.avg_best_lap}
                precision={3}
                suffix="s"
                valueStyle={{ color: '#52c41a' }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="性能提升"
                value={setup.improvement_percent}
                precision={1}
                suffix="%"
                prefix={<RiseOutlined />}
                valueStyle={{ color: setup.improvement_percent > 0 ? '#52c41a' : '#ff4d4f' }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="置信度"
                value={setup.confidence * 100}
                precision={0}
                suffix="%"
                valueStyle={{ color: '#1890ff' }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="样本量"
                value={setup.sample_size}
                suffix="次"
                prefix={<ExperimentOutlined />}
              />
            </Col>
          </Row>

          <Divider style={{ margin: '12px 0' }} />

          <Row gutter={16}>
            <Col span={8}>
              <Card size="small" title={<span><CheckCircleOutlined style={{ color: '#52c41a' }} /> 核心优势</span>}>
                <List
                  size="small"
                  dataSource={setup.key_benefits}
                  renderItem={(item) => (
                    <List.Item>
                      <Text type="success">{item}</Text>
                    </List.Item>
                  )}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" title={<span><InfoCircleOutlined style={{ color: '#1890ff' }} /> 适用条件</span>}>
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <div>
                    <Text type="secondary">赛道状态：</Text>
                    {setup.applicable_track_conditions.map(c => (
                      <Tag key={c} color="blue">{c}</Tag>
                    ))}
                  </div>
                  <div>
                    <Text type="secondary">天气：</Text>
                    {setup.applicable_weather.map(w => (
                      <Tag key={w} color="green">{w}</Tag>
                    ))}
                  </div>
                  <div>
                    <Text type="secondary">时段：</Text>
                    {setup.applicable_time_periods.slice(0, 3).map(t => (
                      <Tag key={t} color="orange">{t}</Tag>
                    ))}
                  </div>
                </Space>
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" title={<span><WarningOutlined style={{ color: '#faad14' }} /> 风险提示</span>}>
                <List
                  size="small"
                  dataSource={setup.risk_warnings}
                  renderItem={(item) => (
                    <List.Item>
                      <Text type="warning">{item}</Text>
                    </List.Item>
                  )}
                />
                {setup.contraindications.length > 0 && (
                  <>
                    <Divider style={{ margin: '8px 0' }} />
                    <Text type="danger" strong>
                      <CloseCircleOutlined /> 不推荐情况：
                    </Text>
                    <List
                      size="small"
                      dataSource={setup.contraindications}
                      renderItem={(item) => (
                        <List.Item>
                          <Text type="danger">{item}</Text>
                        </List.Item>
                      )}
                    />
                  </>
                )}
              </Card>
            </Col>
          </Row>
        </Space>
      </Card>
    ));
  };

  const renderCompareWithReason = () => {
    if (compareDataWithReason.length === 0) return null;

    return (
      <Card
        title={
          <Space>
            <span>对比分析与推荐理由</span>
            <Button type="link" size="small" onClick={() => setShowReason(!showReason)}>
              {showReason ? '收起' : '展开'}
            </Button>
          </Space>
        }
      >
        {showReason && (
          <Row gutter={16}>
            {compareDataWithReason.map((item, index) => (
              <Col span={24} key={item.setup_id}>
                <Card
                  type="inner"
                  style={{ marginBottom: 16, background: index === 0 ? '#f6ffed' : undefined }}
                  title={
                    <Space>
                      <Badge.Ribbon text={index === 0 ? '推荐' : null} color="gold">
                        <Text strong={index === 0}>
                          {index + 1}. {item.setup_name}
                        </Text>
                      </Badge.Ribbon>
                      <Tag color="blue">样本量: {item.sample_size}</Tag>
                      <Tag color="gold">综合评分: {item.overall_score.toFixed(1)}</Tag>
                    </Space>
                  }
                >
                  <Row gutter={16}>
                    <Col span={8}>
                      <Card size="small" title={<span><CheckCircleOutlined style={{ color: '#52c41a' }} /> 适用条件</span>}>
                        <List
                          size="small"
                          dataSource={item.applicable_conditions}
                          renderItem={(c) => <List.Item>{c}</List.Item>}
                        />
                      </Card>
                    </Col>
                    <Col span={8}>
                      <Card size="small" title={<span><WarningOutlined style={{ color: '#faad14' }} /> 风险提示</span>}>
                        {item.risk_warnings.length > 0 ? (
                          <List
                            size="small"
                            dataSource={item.risk_warnings}
                            renderItem={(c) => <List.Item><Text type="warning">{c}</Text></List.Item>}
                          />
                        ) : (
                          <Empty description="无风险提示" image={null} style={{ padding: '12px 0' }} />
                        )}
                      </Card>
                    </Col>
                    <Col span={8}>
                      <Card size="small" title={<span><CloseCircleOutlined style={{ color: '#ff4d4f' }} /> 不推荐原因</span>}>
                        {item.not_recommended_reasons.length > 0 ? (
                          <List
                            size="small"
                            dataSource={item.not_recommended_reasons}
                            renderItem={(c) => <List.Item><Text type="danger">{c}</Text></List.Item>}
                          />
                        ) : (
                          <Empty description="无不推荐原因" image={null} style={{ padding: '12px 0' }} />
                        )}
                      </Card>
                    </Col>
                  </Row>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Card>
    );
  };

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

            {renderCompareWithReason()}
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

        {recommendedSetupsWithReason.length > 0 && (
          <Card title="推荐方案详解（含样本量、适用条件、风险提示、不推荐原因）">
            {renderReasonCards()}
          </Card>
        )}
      </Space>
    </div>
  );
};

export default Comparison;
