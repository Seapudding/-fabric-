import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Layout() {
  const { isLoggedIn, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isLoggedIn) {
    navigate('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <Link to="/rounds" className="font-bold text-lg">
              AnonScore
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link to="/rounds" className="hover:text-indigo-200">
                评分列表
              </Link>
              <Link to="/node" className="hover:text-indigo-200">
                节点贡献
              </Link>
              {role === 'admin' && (
                <Link to="/admin" className="hover:text-indigo-200">
                  管理后台
                </Link>
              )}
              <span className="text-indigo-300">|</span>
              <span className="text-indigo-200 text-xs">角色: {role}</span>
              <button
                onClick={handleLogout}
                className="bg-indigo-600 hover:bg-indigo-500 px-3 py-1 rounded text-xs"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
