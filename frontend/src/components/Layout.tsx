import { Layout as AntLayout, Menu, Typography } from 'antd';
import {
  TrophyOutlined,
  SettingOutlined,
  BarChartOutlined,
  RiseOutlined,
  PieChartOutlined,
  HistoryOutlined,
  DashboardOutlined,
} from '@ant-design/icons';
import { useState } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';

const { Header, Sider, Content } = AntLayout;
const { Title } = Typography;

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      key: '/',
      icon: <TrophyOutlined />,
      label: '圈速排行榜',
    },
    {
      key: '/tuning',
      icon: <SettingOutlined />,
      label: '调校档案',
    },
    {
      key: '/comparison',
      icon: <BarChartOutlined />,
      label: '对比分析',
    },
    {
      key: '/progress',
      icon: <RiseOutlined />,
      label: '个人进步',
    },
    {
      key: '/statistics',
      icon: <PieChartOutlined />,
      label: '统计分析',
    },
    {
      key: '/session-review',
      icon: <HistoryOutlined />,
      label: '练习会话复盘',
    },
    {
      key: '/tuning-decision',
      icon: <DashboardOutlined />,
      label: '调校决策面板',
    },
  ];

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={240}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : 24,
            background: 'linear-gradient(135deg, #0050b3 0%, #1890ff 100%)',
          }}
        >
          {!collapsed && (
            <Title level={4} style={{ color: 'white', margin: 0 }}>
              🏎️ 卡丁车管理系统
            </Title>
          )}
          {collapsed && <span style={{ fontSize: 24 }}>🏎️</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0, marginTop: 8 }}
        />
      </Sider>
      <AntLayout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Title level={5} style={{ margin: 0, color: '#1890ff' }}>
            {menuItems.find((item) => item.key === location.pathname)?.label || '卡丁车场圈速记录与车辆调校管理系统'}
          </Title>
        </Header>
        <Content
          style={{
            margin: '24px',
            padding: '24px',
            background: '#f5f5f5',
            minHeight: 280,
            borderRadius: 8,
          }}
        >
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
};

export default Layout;
