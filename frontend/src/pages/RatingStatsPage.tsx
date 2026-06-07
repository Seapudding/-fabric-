import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getRatingStats } from '../api';

interface RatingStats {
  roundId: string;
  count: number;
  average: number;
  distribution: Record<string, number>;
}

export default function RatingStatsPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const [stats, setStats] = useState<RatingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roundId) return;
    getRatingStats(roundId)
      .then(({ data }) => setStats(data))
      .catch(() => toast.error('获取统计数据失败'))
      .finally(() => setLoading(false));
  }, [roundId]);

  if (loading) return <div className="text-center py-12 text-gray-400">加载中...</div>;
  if (!stats) return <div className="text-center py-12 text-gray-400">暂无数据</div>;

  const maxCount = Math.max(...Object.values(stats.distribution || {}), 1);

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">评分统计</h1>
      <p className="text-sm text-gray-500 mb-6">
        活动 ID: {stats.roundId} — 统计结果是匿名的，不包含任何用户身份信息。
      </p>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-3xl font-bold text-indigo-600">{stats.count}</p>
          <p className="text-sm text-gray-500 mt-1">总评分数</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-3xl font-bold text-indigo-600">{stats.average}</p>
          <p className="text-sm text-gray-500 mt-1">平均分</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4 text-center">
          <p className="text-3xl font-bold text-indigo-600">
            {Object.keys(stats.distribution || {}).length}
          </p>
          <p className="text-sm text-gray-500 mt-1">评分分布数</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="font-semibold text-gray-800 mb-4">评分分布</h2>
        {Object.keys(stats.distribution || {}).length === 0 ? (
          <p className="text-gray-400 text-center py-4">暂无评分数据</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(stats.distribution || {}).map(([score, count]) => (
              <div key={score} className="flex items-center gap-3">
                <span className="w-6 text-sm font-medium text-gray-600">{score}分</span>
                <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full rounded-full transition-all"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-sm text-gray-500 text-right">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
