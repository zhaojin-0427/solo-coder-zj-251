import { useState, useEffect } from 'react';
import { Table, Select, Card, Space, Typography, Tag, Row, Col, Statistic } from 'antd';
import { TrophyOutlined, ClockCircleOutlined, CarOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { analysisApi, trackApi } from '../services/api';
import type { LeaderboardItem, Track } from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

const Leaderboard = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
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
    if (selectedTrack) {
      setLoading(true);
      analysisApi
        .getLeaderboard(selectedTrack, 50)
        .then((res) => {
          setLeaderboard(res.data);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [selectedTrack]);

  const columns: ColumnsType<LeaderboardItem> = [
    {
      title: '排名',
      dataIndex: 'rank',
      key: 'rank',
      width: 80,
      render: (rank: number) => {
        if (rank === 1) {
          return <Tag color="gold" icon={<TrophyOutlined />}>冠军</Tag>;
        }
        if (rank === 2) {
          return <Tag color="silver">亚军</Tag>;
        }
        if (rank === 3) {
          return <Tag color="bronze">季军</Tag>;
        }
        return <Text strong>{rank}</Text>;
      },
    },
    {
      title: '车手',
      dataIndex: 'driver_name',
      key: 'driver_name',
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: '车型',
      dataIndex: 'kart_model_name',
      key: 'kart_model_name',
    },
    {
      title: '调校方案',
      dataIndex: 'setup_name',
      key: 'setup_name',
      render: (name?: string) => name || <Text type="secondary">默认配置</Text>,
    },
    {
      title: '最快圈速',
      dataIndex: 'best_lap_time',
      key: 'best_lap_time',
      render: (time: number) => (
        <Text strong type="success">
          <ClockCircleOutlined /> {time.toFixed(3)}s
        </Text>
      ),
      sorter: (a, b) => a.best_lap_time - b.best_lap_time,
    },
    {
      title: '平均圈速',
      dataIndex: 'avg_lap_time',
      key: 'avg_lap_time',
      render: (time: number) => `${time.toFixed(3)}s`,
    },
    {
      title: '日期',
      dataIndex: 'session_date',
      key: 'session_date',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '天气',
      dataIndex: 'weather_condition',
      key: 'weather_condition',
      render: (weather: string) => {
        const colorMap: Record<string, string> = {
          晴朗: 'green',
          多云: 'blue',
          阴天: 'default',
        };
        return <Tag color={colorMap[weather] || 'default'}>{weather}</Tag>;
      },
    },
    {
      title: '赛道状况',
      dataIndex: 'track_condition',
      key: 'track_condition',
      render: (condition: string) => {
        const colorMap: Record<string, string> = {
          干燥: 'green',
          微湿: 'orange',
          湿润: 'red',
        };
        return <Tag color={colorMap[condition] || 'default'}>{condition}</Tag>;
      },
    },
  ];

  const stats = leaderboard.length > 0 ? {
    bestTime: leaderboard[0]?.best_lap_time || 0,
    totalDrivers: new Set(leaderboard.map((item) => item.driver_name)).size,
    avgTime: leaderboard.reduce((sum, item) => sum + item.avg_lap_time, 0) / leaderboard.length,
  } : null;

  return (
    <div>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title level={3} style={{ margin: 0 }}>
                <TrophyOutlined /> 圈速排行榜
              </Title>
              <Select
                style={{ width: 300 }}
                placeholder="选择赛道"
                value={selectedTrack}
                onChange={setSelectedTrack}
              >
                {tracks.map((track) => (
                  <Option key={track.id} value={track.id}>
                    {track.name} ({track.length_km}km)
                  </Option>
                ))}
              </Select>
            </div>

            {stats && (
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic
                    title="最快圈速"
                    value={stats.bestTime}
                    precision={3}
                    suffix="秒"
                    prefix={<ClockCircleOutlined />}
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="参与车手"
                    value={stats.totalDrivers}
                    prefix={<CarOutlined />}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="平均圈速"
                    value={stats.avgTime}
                    precision={3}
                    suffix="秒"
                    prefix={<ClockCircleOutlined />}
                  />
                </Col>
              </Row>
            )}
          </Space>
        </Card>

        <Card>
          <Table
            columns={columns}
            dataSource={leaderboard}
            rowKey="record_id"
            loading={loading}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
            }}
          />
        </Card>
      </Space>
    </div>
  );
};

export default Leaderboard;
