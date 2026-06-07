import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { listRounds } from '../api';

interface RatingRound {
  roundId: string;
  title: string;
  description: string;
  scoreMin: number;
  scoreMax: number;
  startTime: string;
  endTime: string;
  status: 'draft' | 'open' | 'closed';
}

export default function RatingRoundListPage() {
  const [rounds, setRounds] = useState<RatingRound[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listRounds()
      .then(({ data }) => setRounds(data || []))
      .catch(() => toast.error('获取评分活动列表失败'))
      .finally(() => setLoading(false));
  }, []);

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      draft: { label: '未开放', cls: 'bg-gray-100 text-gray-600' },
      open: { label: '进行中', cls: 'bg-green-100 text-green-700' },
      closed: { label: '已结束', cls: 'bg-red-100 text-red-500' },
    };
    const s = map[status] || { label: status, cls: 'bg-gray-100' };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>
        {s.label}
      </span>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">评分活动列表</h1>

      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : rounds.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">暂无评分活动</p>
          <p className="text-gray-300 text-sm mt-1">管理员创建活动后将在此显示</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rounds.map((round) => (
            <div key={round.roundId} className="bg-white rounded-xl shadow p-5 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-gray-800">{round.title}</h2>
                {statusBadge(round.status)}
              </div>
              <p className="text-sm text-gray-500 mb-3">{round.description}</p>
              <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                <span>分数范围: {round.scoreMin}-{round.scoreMax}</span>
                <span>
                  {new Date(round.startTime).toLocaleDateString()} ~{' '}
                  {new Date(round.endTime).toLocaleDateString()}
                </span>
              </div>
              <div className="flex gap-2">
                {round.status === 'open' && (
                  <Link
                    to={`/rounds/${round.roundId}/rate`}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition"
                  >
                    参与评分
                  </Link>
                )}
                <Link
                  to={`/rounds/${round.roundId}/stats`}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-medium px-4 py-1.5 rounded-lg transition"
                >
                  查看统计
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
