import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import LoginPage from './pages/LoginPage';
import BindDevicePage from './pages/BindDevicePage';
import RatingRoundListPage from './pages/RatingRoundListPage';
import RatingSubmitPage from './pages/RatingSubmitPage';
import RatingStatsPage from './pages/RatingStatsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NodeContributionPage from './pages/NodeContributionPage';
import Layout from './components/Layout';
import { AuthProvider } from './hooks/useAuth';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/rounds" replace />} />
          <Route path="bind-device" element={<BindDevicePage />} />
          <Route path="rounds" element={<RatingRoundListPage />} />
          <Route path="rounds/:roundId/rate" element={<RatingSubmitPage />} />
          <Route path="rounds/:roundId/stats" element={<RatingStatsPage />} />
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="node" element={<NodeContributionPage />} />
        </Route>
      </Routes>
      <ToastContainer position="top-right" autoClose={3000} />
    </AuthProvider>
  );
}

export default App;
