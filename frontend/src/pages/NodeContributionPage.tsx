import { useState } from 'react';
import { toast } from 'react-toastify';
import { registerNode } from '../api';

const EDGE_NODE_CONFIG = {
  enabled: false,
  maxCpuPercent: 20,
  maxMemoryMB: 512,
  maxBandwidthMbps: 5,
  allowInbound: false,
  relayStaticAssets: true,
  relayUserPrivateData: false,
  runFabricPeer: false,
};

export default function NodeContributionPage() {
  const [agreed, setAgreed] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleApply = async () => {
    if (!agreed) {
      toast.error('请先阅读并同意贡献节点协议');
      return;
    }

    setLoading(true);
    try {
      const machineHash = localStorage.getItem('machineFingerprint') || 'web-fp';
      // Generate node keypair (simplified for MVP)
      const nodePublicKey = 'node-pubkey-' + btoa(machineHash).substring(0, 20);
      await registerNode(machineHash, nodePublicKey, 'edge-relay');
      setHasApplied(true);
      toast.success('贡献节点申请已提交，等待管理员审核');
    } catch (err: any) {
      toast.error(err.response?.data?.message || '申请失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">自愿贡献节点</h1>
      <p className="text-sm text-gray-500 mb-6">
        您可以自愿将您的设备贡献为 Edge Node，帮助提高服务可用性。此功能默认关闭。
      </p>

      {/* Security notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
        <h3 className="font-semibold text-yellow-800 mb-2">⚠️ 重要安全说明</h3>
        <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside">
          <li>贡献节点功能默认关闭，只有您主动开启才会运行</li>
          <li>节点程序不会静默后台运行 — 您随时可以关闭</li>
          <li>节点只转发公开静态资源，不转发您的私人数据</li>
          <li>节点不会绕过防火墙或隐藏流量</li>
          <li>资源使用有上限限制（CPU {EDGE_NODE_CONFIG.maxCpuPercent}%、内存 {EDGE_NODE_CONFIG.maxMemoryMB}MB）</li>
        </ul>
      </div>

      {/* Current config */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold text-gray-800 mb-4">当前配置</h2>
        <div className="space-y-2 text-sm">
          {Object.entries(EDGE_NODE_CONFIG).map(([key, value]) => (
            <div key={key} className="flex justify-between py-1.5 border-b border-gray-100">
              <span className="text-gray-600">{key}</span>
              <span className={`font-mono ${key === 'enabled' && !value ? 'text-red-500 font-semibold' : 'text-gray-800'}`}>
                {String(value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Agreement & Apply */}
      <div className="bg-white rounded-xl shadow p-6">
        {hasApplied ? (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-700 font-medium">✅ 申请已提交</p>
            <p className="text-sm text-green-600 mt-1">
              您的贡献节点申请已提交，等待管理员审核。审核通过后节点将开始工作。
            </p>
          </div>
        ) : (
          <>
            <label className="flex items-start gap-3 cursor-pointer mb-4">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 text-indigo-600 rounded"
              />
              <span className="text-sm text-gray-700">
                我已阅读并同意贡献节点协议。我理解我的设备将被用于帮助分发公开静态资源，不会传输我的私人数据，我可以随时退出。
              </span>
            </label>

            <button
              onClick={handleApply}
              disabled={loading || !agreed}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition"
            >
              {loading ? '提交中...' : '申请成为贡献节点'}
            </button>

            <p className="text-xs text-gray-400 mt-3 text-center">
              申请提交后需要管理员审核。您可以随时在设置中退出贡献节点。
            </p>
          </>
        )}
      </div>
    </div>
  );
}
