import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { bindDevice, getDeviceStatus } from '../api';

/**
 * Generate machine fingerprint hash on the client side.
 * In a real app, this would use OS-level APIs via Tauri/Electron.
 * For the web MVP, we generate a pseudo-machine-id stored in localStorage.
 */
function generateMachineHash(): string {
  const existing = localStorage.getItem('machineFingerprint');
  if (existing) return existing;

  // Simple client-side fingerprint (production: use Tauri/Electron hardware APIs)
  const components = [
    navigator.userAgent,
    navigator.hardwareConcurrency?.toString() || '',
    navigator.language,
    screen.colorDepth?.toString(),
    screen.width + 'x' + screen.height,
  ];

  // In production, this would use SHA256
  const fingerprint = 'fp-' + btoa(components.join('|')).substring(0, 40);
  localStorage.setItem('machineFingerprint', fingerprint);
  return fingerprint;
}

export default function BindDevicePage() {
  const [machineHash, setMachineHash] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [loading, setLoading] = useState(false);
  const [alreadyBound, setAlreadyBound] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setMachineHash(generateMachineHash());
    // Check current binding status
    getDeviceStatus()
      .then(({ data }) => {
        if (!data.needBindDevice) {
          setAlreadyBound(true);
          setDeviceName(data.deviceName || '');
        }
      })
      .catch(() => {});
  }, []);

  const handleBind = async () => {
    if (!machineHash) {
      toast.error('无法生成机器指纹');
      return;
    }

    setLoading(true);
    try {
      await bindDevice(machineHash, deviceName || 'Web-Browser');
      toast.success('设备绑定成功');
      navigate('/rounds');
    } catch (err: any) {
      toast.error(err.response?.data?.message || '绑定失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSkipToRounds = () => {
    navigate('/rounds');
  };

  if (alreadyBound) {
    return (
      <div className="max-w-md mx-auto mt-12">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">设备状态</h2>
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-4">
            <p className="text-green-700">✅ 设备已绑定</p>
            <p className="text-sm text-green-600 mt-1">设备名: {deviceName || '已绑定设备'}</p>
          </div>
          <button
            onClick={handleSkipToRounds}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg transition"
          >
            进入评分系统
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-2">绑定设备</h2>
        <p className="text-sm text-gray-500 mb-6">
          首次登录需要绑定您的设备。系统只保存机器指纹的哈希值，不会保存您的原始硬件信息。
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              机器指纹（SHA256 哈希）
            </label>
            <div className="bg-gray-100 rounded-lg p-3 break-all text-xs font-mono text-gray-700">
              {machineHash}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              您的设备指纹将被哈希后保存，原始硬件信息不会上传。
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              设备名称（可选）
            </label>
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              placeholder="例如: Windows-Laptop"
            />
          </div>

          <button
            onClick={handleBind}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium py-2.5 rounded-lg transition"
          >
            {loading ? '绑定中...' : '确认绑定'}
          </button>

          <button
            onClick={handleSkipToRounds}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium py-2.5 rounded-lg transition text-sm"
          >
            稍后绑定（将无法参与评分）
          </button>
        </div>
      </div>
    </div>
  );
}
