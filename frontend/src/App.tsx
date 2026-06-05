import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Layout from './components/Layout';
import Leaderboard from './pages/Leaderboard';
import TuningSetups from './pages/TuningSetups';
import Comparison from './pages/Comparison';
import Progress from './pages/Progress';
import Statistics from './pages/Statistics';
import SessionReview from './pages/SessionReview';
import TuningDecision from './pages/TuningDecision';

function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 6,
        },
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Leaderboard />} />
            <Route path="tuning" element={<TuningSetups />} />
            <Route path="comparison" element={<Comparison />} />
            <Route path="progress" element={<Progress />} />
            <Route path="statistics" element={<Statistics />} />
            <Route path="session-review" element={<SessionReview />} />
            <Route path="tuning-decision" element={<TuningDecision />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
