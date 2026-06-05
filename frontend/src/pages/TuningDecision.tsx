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
  Alert,
  Descriptions,
  Progress,
  Tooltip,
  Empty,
  Divider,
  List,
  Badge,
} from 'antd';
import {
  ThunderboltOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  SwapOutlined,
  DashboardOutlined,
  SafetyOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import ReactECharts from 'echarts-for-react';
import {
  trackApi,
  kartModelApi,
  tuningSetupApi,
  analysisApi,
} from '../services/api';
import type {
  Track,
  KartModel,
  TuningSetup,
  SetupComparisonWithReason,
  RecommendedSetupWithReason,
  SetupDiff,
  SetupStabilityComparison,
} from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

const TuningDecision = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [kartModels, setKartModels] = useState<KartModel[]>([]);
  const [setups, setSetups] = useState<TuningSetup[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [selectedKartModel, setSelectedKartModel] = useState<number | null>(null);
  const [selectedSetups, setSelectedSetups] = useState<number[]>([]);
  const [compareData, setCompareData] = useState<SetupComparisonWithReason[]>([]);
  const [recommendedSetups, setRecommendedSetups] = useState<RecommendedSetupWithReason[]>([]);
  const [setup1Id, setSetup1Id] = useState<number | null>(null);
  const [setup2Id, setSetup2Id] = useState<number | null>(null);
  const [setupDiff, setSetupDiff] = useState<SetupDiff[]>([]);
  const [stabilityComparison, setStabilityComparison] = useState<SetupStabilityComparison | null>(null);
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
    setSelectedSetups([]);
    setCompareData([]);
    setSetup1Id(null);
    setSetup2Id(null);
    setSetupDiff([]);
    setStabilityComparison(null);
  }, [selectedKartModel]);

  useEffect(() => {
    if (selectedTrack && selectedKartModel) {
      tuningSetupApi
        .getTuningSetups({ kart_model_id: selectedKartModel })
        .then((res) => setSetups(res.data));

      analysisApi
        .getRecommendedSetupWithReason(selectedTrack, selectedKartModel)
        .then((res) => setRecommendedSetups(res.data));
    }
  }, [selectedTrack, selectedKartModel]);

  useEffect(() => {
    if (selectedTrack && selectedSetups.length > 0) {
      setLoading(true);
      analysisApi
        .compareTuningSetupsWithReason(selectedTrack, selectedSetups)
        .then((res) => {
          setCompareData(res.data);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setCompareData([]);
    }
  }, [selectedTrack, selectedSetups]);

  useEffect(() => {
    if (setup1Id && setup2Id) {
      analysisApi
        .getSetupDiff(setup1Id, setup2Id)
        .then((res) => setSetupDiff(res.data));

      if (selectedTrack) {
        analysisApi
          .getSetupStabilityComparison(setup1Id, setup2Id, selectedTrack)
          .then((res) => {
            if (!('message' in res.data)) {
              setStabilityComparison(res.data);
            } else {
              setStabilityComparison(null);
            }
          });
      }
    } else {
      setSetupDiff([]);
      setStabilityComparison(null);
    }
  }, [setup1Id, setup2Id, selectedTrack]);

  const getRadarChartOption = () => {
    if (compareData.length === 0) return {};

    const indicators = [
      { name: '圈速表现', max: 100 },
      { name: '稳定性', max: 100 },
      { name: '轮胎耐用', max: 100 },
      { name: '燃油效率', max: 100 },
      { name: '综合评分', max: 100 },
    ];

    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];

    const seriesData = compareData.map((item, index) => {
      const bestTime = Math.min(...compareData.map((d) => d.avg_best_lap));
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
          item.overall_score,
        ],
        name: item.setup_name,
        itemStyle: { color: colors[index % colors.length] },
        areaStyle: { opacity: 0.2 },
      };
    });

    return {
      tooltip: {},
      legend: {
        data: compareData.map((d) => d.setup_name),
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

  const getStabilityChart = () => {
    if (!stabilityComparison) return {};

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        data: [stabilityComparison.setup1.setup_name, stabilityComparison.setup2.setup_name],
        bottom: 0,
      },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: ['平均圈速(s)', '标准差(s)', '变异系数(%)', '前胎磨损(%)', '后胎磨损(%)', '利用率(%)'],
      },
      yAxis: {
        type: 'value',
      },
      series: [
        {
          name: stabilityComparison.setup1.setup_name,
          type: 'bar',
          data: [
            stabilityComparison.setup1.avg.toFixed(3),
            stabilityComparison.setup1.std.toFixed(3),
            stabilityComparison.setup1.cv.toFixed(2),
            stabilityComparison.setup1.avg_front_wear.toFixed(1),
            stabilityComparison.setup1.avg_rear_wear.toFixed(1),
            stabilityComparison.setup1.avg_utilization.toFixed(1),
          ],
          itemStyle: { color: '#1890ff' },
        },
        {
          name: stabilityComparison.setup2.setup_name,
          type: 'bar',
          data: [
            stabilityComparison.setup2.avg.toFixed(3),
            stabilityComparison.setup2.std.toFixed(3),
            stabilityComparison.setup2.cv.toFixed(2),
            stabilityComparison.setup2.avg_front_wear.toFixed(1),
            stabilityComparison.setup2.avg_rear_wear.toFixed(1),
            stabilityComparison.setup2.avg_utilization.toFixed(1),
          ],
          itemStyle: { color: '#52c41a' },
        },
      ],
    };
  };

  const columns: ColumnsType<SetupComparisonWithReason> = [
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
      title: '综合评分',
      dataIndex: 'overall_score',
      key: 'overall_score',
      render: (score: number, _, index) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Progress
            type="circle"
            percent={Math.round(score)}
            size={40}
            strokeColor={index === 0 ? '#faad14' : '#1890ff'}
          />
          <Text strong={index === 0}>{score.toFixed(1)}</Text>
        </div>
      ),
      sorter: (a, b) => a.overall_score - b.overall_score,
    },
  ];

  const diffColumns: ColumnsType<SetupDiff> = [
    {
      title: '参数',
      dataIndex: 'parameter',
      key: 'parameter',
      render: (p: string) => <Text strong>{p}</Text>,
    },
    {
      title: '方案1',
      dataIndex: 'old_value',
      key: 'old_value',
      render: (v: string) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: '方案2',
      dataIndex: 'new_value',
      key: 'new_value',
      render: (v: string) => <Tag color="green">{v}</Tag>,
    },
    {
      title: '变化幅度',
      dataIndex: 'change_percent',
      key: 'change_percent',
      render: (p?: number) => {
        if (p === undefined) return '-';
        const isPositive = p > 0;
        return (
          <Tag color={isPositive ? 'red' : 'green'}>
            {isPositive ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {Math.abs(p).toFixed(1)}%
          </Tag>
        );
      },
    },
    {
      title: '影响评估',
      dataIndex: 'impact_assessment',
      key: 'impact_assessment',
      render: (text: string) => (
        <Tooltip title={text}>
          <Text>{text}</Text>
        </Tooltip>
      ),
    },
  ];

  const renderReasonCards = () => {
    if (recommendedSetups.length === 0) return null;

    return recommendedSetups.map((setup, index) => (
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
                <Space orientation="vertical" size="small">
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
    if (compareData.length === 0) return null;

    return (
      <Card title="对比分析与推荐理由">
        <Row gutter={16}>
          {compareData.map((item, index) => (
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
      </Card>
    );
  };

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Title level={3} style={{ margin: 0 }}>
              <DashboardOutlined /> 调校决策面板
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
                message="系统推荐（带理由解释）"
                description={
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    {recommendedSetups.slice(0, 3).map((setup, index) => (
                      <div key={setup.setup_id}>
                        <Tag color={index === 0 ? 'gold' : 'blue'} icon={<ThunderboltOutlined />}>
                          推荐 {index + 1}
                        </Tag>
                        <Text strong> {setup.setup_name}</Text>
                        <Text type="secondary"> - </Text>
                        <Text type="success">
                          平均最快 {setup.avg_best_lap.toFixed(2)}s，
                          提升 {setup.improvement_percent.toFixed(1)}%，
                          基于 {setup.sample_size} 次测试，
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

        {compareData.length > 0 ? (
          <>
            <Card title="性能对比雷达图">
              <Row gutter={16}>
                <Col span={12}>
                  <ReactECharts option={getRadarChartOption()} style={{ height: 350 }} />
                </Col>
                <Col span={12}>
                  {compareData[0] && (
                    <Descriptions bordered column={2} size="small" title="最优方案详情">
                      <Descriptions.Item label="方案名称">
                        <Text strong>{compareData[0].setup_name}</Text>
                      </Descriptions.Item>
                      <Descriptions.Item label="综合评分">
                        <Progress
                          percent={Math.round(compareData[0].overall_score)}
                          size="small"
                          strokeColor="#faad14"
                        />
                      </Descriptions.Item>
                      <Descriptions.Item label="平均最快圈速">
                        <Text type="success" strong>{compareData[0].avg_best_lap.toFixed(3)}s</Text>
                      </Descriptions.Item>
                      <Descriptions.Item label="样本量">
                        <Tag color="blue">{compareData[0].sample_size} 次</Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="前胎磨损">
                        {compareData[0].avg_tire_wear_front.toFixed(1)}%
                      </Descriptions.Item>
                      <Descriptions.Item label="后胎磨损">
                        {compareData[0].avg_tire_wear_rear.toFixed(1)}%
                      </Descriptions.Item>
                    </Descriptions>
                  )}
                </Col>
              </Row>
            </Card>

            <Card title="对比数据详情">
              <Table
                columns={columns}
                dataSource={compareData}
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
                    系统会根据历史数据为您推荐最优配置，并提供详细的理由解释
                  </Text>
                </Space>
              }
            />
          </Card>
        )}

        {recommendedSetups.length > 0 && (
          <Card title="推荐方案详解（含样本量、适用条件、风险提示）">
            {renderReasonCards()}
          </Card>
        )}

        <Card title={<span><SwapOutlined /> 调校方案差异对比</span>}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Row gutter={16}>
              <Col span={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择方案1"
                  value={setup1Id}
                  onChange={setSetup1Id}
                >
                  {setups.map((s) => (
                    <Option key={s.id} value={s.id}>
                      {s.name}
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col span={12}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="选择方案2"
                  value={setup2Id}
                  onChange={setSetup2Id}
                >
                  {setups.map((s) => (
                    <Option key={s.id} value={s.id}>
                      {s.name}
                    </Option>
                  ))}
                </Select>
              </Col>
            </Row>

            {setupDiff.length > 0 ? (
              <>
                <Card title="参数差异详情">
                  <Table
                    columns={diffColumns}
                    dataSource={setupDiff}
                    rowKey="parameter"
                    pagination={false}
                  />
                </Card>

                {stabilityComparison && (
                  <Card title={<span><SafetyOutlined /> 稳定性对比分析</span>}>
                    <Row gutter={16}>
                      <Col span={12}>
                        <ReactECharts option={getStabilityChart()} style={{ height: 350 }} />
                      </Col>
                      <Col span={12}>
                        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                          <Alert
                            message={
                              <Space>
                                <ThunderboltOutlined />
                                更稳定方案：
                                <Text strong>
                                  {stabilityComparison.comparison.more_stable === 'setup1'
                                    ? stabilityComparison.setup1.setup_name
                                    : stabilityComparison.setup2.setup_name}
                                </Text>
                              </Space>
                            }
                            type="success"
                            showIcon
                          />
                          <Descriptions bordered column={1} size="small">
                            <Descriptions.Item label="圈速差异">
                              {stabilityComparison.comparison.avg_diff > 0 ? (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup1.setup_name} 快 {Math.abs(stabilityComparison.comparison.avg_diff).toFixed(3)}s
                                  </Text>
                                </span>
                              ) : (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup2.setup_name} 快 {Math.abs(stabilityComparison.comparison.avg_diff).toFixed(3)}s
                                  </Text>
                                </span>
                              )}
                            </Descriptions.Item>
                            <Descriptions.Item label="稳定性差异（变异系数）">
                              {stabilityComparison.comparison.cv_diff > 0 ? (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup1.setup_name} 更稳定 {Math.abs(stabilityComparison.comparison.cv_diff).toFixed(2)}%
                                  </Text>
                                </span>
                              ) : (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup2.setup_name} 更稳定 {Math.abs(stabilityComparison.comparison.cv_diff).toFixed(2)}%
                                  </Text>
                                </span>
                              )}
                            </Descriptions.Item>
                            <Descriptions.Item label="前胎磨损差异">
                              {stabilityComparison.comparison.front_wear_diff > 0 ? (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup1.setup_name} 磨损少 {Math.abs(stabilityComparison.comparison.front_wear_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              ) : (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup2.setup_name} 磨损少 {Math.abs(stabilityComparison.comparison.front_wear_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              )}
                            </Descriptions.Item>
                            <Descriptions.Item label="后胎磨损差异">
                              {stabilityComparison.comparison.rear_wear_diff > 0 ? (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup1.setup_name} 磨损少 {Math.abs(stabilityComparison.comparison.rear_wear_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              ) : (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup2.setup_name} 磨损少 {Math.abs(stabilityComparison.comparison.rear_wear_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              )}
                            </Descriptions.Item>
                            <Descriptions.Item label="车辆利用率差异">
                              {stabilityComparison.comparison.utilization_diff > 0 ? (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup1.setup_name} 利用率高 {Math.abs(stabilityComparison.comparison.utilization_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              ) : (
                                <span>
                                  <Text type="success">
                                    {stabilityComparison.setup2.setup_name} 利用率高 {Math.abs(stabilityComparison.comparison.utilization_diff).toFixed(1)}%
                                  </Text>
                                </span>
                              )}
                            </Descriptions.Item>
                          </Descriptions>
                        </Space>
                      </Col>
                    </Row>
                  </Card>
                )}
              </>
            ) : (
              setup1Id && setup2Id && (
                <Card>
                  <Empty description="两个方案参数完全相同，无差异" />
                </Card>
              )
            )}
          </Space>
        </Card>
      </Space>
    </div>
  );
};

export default TuningDecision;
