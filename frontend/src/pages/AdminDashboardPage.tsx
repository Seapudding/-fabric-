import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { createRound, openRound, closeRound, listRounds } from '../api';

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

export default function AdminDashboardPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scoreMin, setScoreMin] = useState(1);
  const [scoreMax, setScoreMax] = useState(5);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [rounds, setRounds] = useState<RatingRound[]>([]);
  const [roundsLoading, setRoundsLoading] = useState(true);

  const refreshRounds = async () => {
    setRoundsLoading(true);
    try {
      const { data } = await listRounds();
      setRounds(data || []);
    } catch {
      toast.error('获取评分活动失败');
    } finally {
      setRoundsLoading(false);
    }
  };

  useEffect(() => {
    void refreshRounds();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title || !startTime || !endTime) {
      toast.error('请填写完整信息');
      return;
    }

    setLoading(true);
    try {
      const { data } = await createRound({ title, description, scoreMin, scoreMax, startTime, endTime });
      toast.success(`评分活动创建成功: ${data.roundId}`);
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      await refreshRounds();
    } catch (err: any) {
      toast.error(err.response?.data?.message || '创建失败');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = async (roundId: string) => {
    try {
      await openRound(roundId);
      toast.success('评分活动已开启');
      await refreshRounds();
    } catch (err: any) {
      toast.error(err.response?.data?.message || '开启失败');
    }
  };

  const handleClose = async (roundId: string) => {
    try {
      await closeRound(roundId);
      toast.success('评分活动已关闭');
      await refreshRounds();
    } catch (err: any) {
      toast.error(err.response?.data?.message || '关闭失败');
    }
  };

  const statusBadge = (status: RatingRound['status']) => {
    const map = {
      draft: 'bg-gray-100 text-gray-600',
      open: 'bg-green-100 text-green-700',
      closed: 'bg-red-100 text-red-600',
    };
    const label = { draft: '未开放', open: '进行中', closed: '已结束' }[status];
    return <span className={`px-2 py-0.5 rounded-full text-xs ${map[status]}`}>{label}</span>;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">管理后台</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Round */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-semibold text-gray-800 mb-4">创建评分活动</h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">最低分</label>
                <input
                  type="number"
                  value={scoreMin}
                  onChange={(e) => setScoreMin(Number(e.target.value))}
                  min={1}
                  max={10}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">最高分</label>
                <input
                  type="number"
                  value={scoreMax}
                  onChange={(e) => setScoreMax(Number(e.target.value))}
                  min={1}
                  max={10}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
                <input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium py-2 rounded-lg transition text-sm"
            >
              {loading ? '创建中...' : '创建评分活动'}
            </button>
          </form>
        </div>

        {/* Manage Rounds */}
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">评分活动管理</h2>
            <button
              onClick={() => void refreshRounds()}
              className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1 rounded-lg text-xs"
            >
              刷新
            </button>
          </div>
          {roundsLoading ? (
            <div className="text-center py-12 text-gray-400">加载中...</div>
          ) : rounds.length === 0 ? (
            <div className="text-center py-12 text-gray-400">暂无评分活动</div>
          ) : (
            <div className="space-y-3">
              {rounds.map((round) => (
                <div key={round.roundId} className="border border-gray-100 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-800">{round.title}</h3>
                        {statusBadge(round.status)}
                      </div>
                      <p className="text-xs text-gray-400 break-all">{round.roundId}</p>
                      <p className="text-sm text-gray-500 mt-2">{round.description || '无描述'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => void handleOpen(round.roundId)}
                      disabled={round.status !== 'draft'}
                      className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-medium py-2 rounded-lg transition text-sm"
                    >
                      开启
                    </button>
                    <button
                      onClick={() => void handleClose(round.roundId)}
                      disabled={round.status === 'closed'}
                      className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-medium py-2 rounded-lg transition text-sm"
                    >
                      关闭
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500">
              ⚠️ 管理员可以创建和管理评分活动，查看统计结果，但不能直接看到某个用户给了几分（匿名评分）。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
