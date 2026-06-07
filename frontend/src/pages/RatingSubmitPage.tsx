import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getRatingTicket, submitRating } from '../api';

export default function RatingSubmitPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const navigate = useNavigate();

  const [step, setStep] = useState<'ticket' | 'rate'>('ticket');
  const [ratingTicket, setRatingTicket] = useState('');
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketInfo, setTicketInfo] = useState<{ ratingTicket: string; ticketHash: string } | null>(null);

  const machineHash = localStorage.getItem('machineFingerprint') || '';

  // Step 1: Get anonymous ticket
  const handleGetTicket = async () => {
    if (!roundId) return;
    setSubmitting(true);
    try {
      const { data } = await getRatingTicket(roundId, machineHash);
      setRatingTicket(data.ratingTicket);
      setTicketInfo(data);
      setStep('rate');
      toast.success('匿名票据领取成功！请提交您的评分。');
    } catch (err: any) {
      toast.error(err.response?.data?.message || '领取票据失败');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Submit rating
  const handleSubmitRating = async () => {
    if (!roundId || !ratingTicket) return;
    setSubmitting(true);
    try {
      await submitRating(roundId, ratingTicket, score, comment, machineHash);
      toast.success('评分提交成功！感谢您的参与。');
      navigate(`/rounds/${roundId}/stats`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || '提交评分失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">匿名评分</h1>
      <p className="text-sm text-gray-500 mb-6">
        您的评分是匿名的。系统不会在链上记录您的身份信息。
      </p>

      {/* Step 1: Get Ticket */}
      {step === 'ticket' && (
        <div className="bg-white rounded-xl shadow p-6">
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              ℹ️ 评分前需要领取匿名票据。每个用户对每个活动只能领取一次。
            </p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              机器指纹
            </label>
            <div className="bg-gray-100 rounded-lg p-3 break-all text-xs font-mono text-gray-500">
              {machineHash || '(未生成)'}
            </div>
          </div>

          <button
            onClick={handleGetTicket}
            disabled={submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium py-2.5 rounded-lg transition"
          >
            {submitting ? '领取中...' : '领取匿名评分票据'}
          </button>
        </div>
      )}

      {/* Step 2: Submit Rating */}
      {step === 'rate' && ticketInfo && (
        <div className="bg-white rounded-xl shadow p-6">
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-700">✅ 匿名票据已就绪</p>
            <p className="text-xs text-green-500 mt-1 break-all">
              票据哈希: {ticketInfo.ticketHash.substring(0, 32)}...
            </p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              您的评分 (1-10)
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
                <button
                  key={s}
                  onClick={() => setScore(s)}
                  className={`w-10 h-10 rounded-lg font-medium transition ${
                    score === s
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              评论（可选 — 评论原文不会上链，仅保存哈希）
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none"
              placeholder="您的评论（可选）"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep('ticket')}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium py-2.5 rounded-lg transition"
            >
              返回
            </button>
            <button
              onClick={handleSubmitRating}
              disabled={submitting}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium py-2.5 rounded-lg transition"
            >
              {submitting ? '提交中...' : '匿名提交评分'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
