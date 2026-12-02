import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Usb,
  Bluetooth,
  BluetoothConnected,
  RefreshCw,
  PlugZap,
  Unplug,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { icqbotController, IcqbotSnapshot } from '../lib/icqbotProtocol';

interface HardwareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HardwareModal({ isOpen, onClose }: HardwareModalProps) {
  const [snapshot, setSnapshot] = useState<IcqbotSnapshot>(() => icqbotController.getSnapshot());
  const [selectedBaud, setSelectedBaud] = useState<number>(snapshot.serialState.baudRate || 115200);
  const [bleError, setBleError] = useState<string>('');

  useEffect(() => {
    setSnapshot(icqbotController.getSnapshot());
    const unsub = icqbotController.subscribeSnapshot(() => {
      setSnapshot(icqbotController.getSnapshot());
    });
    const unsubErr = icqbotController.bridge.on('error', ({ code, message }) => {
      if (code !== 'SERIAL_READ_ERR') {
        setBleError(message);
      }
    });
    const unsubConn = icqbotController.bridge.on('connected', () => {
      setBleError('');
    });
    return () => {
      unsub();
      unsubErr();
      unsubConn();
    };
  }, []);

  if (!isOpen) return null;

  const { serialState, bridgeStatus, scanDevices, isIcqbotChannelBound } = snapshot;
  const bridge = icqbotController.bridge;
  const isBleConnected = bridgeStatus.bleState === 'CONNECTED';
  const isScanning = bridgeStatus.bleState === 'SCANNING';
  const isConnectingBle = bridgeStatus.bleState === 'CONNECTING';

  const handleConnectSerial = async () => {
    setBleError('');
    bridge.setBaudRate(selectedBaud);
    await bridge.connectSerial(selectedBaud);
  };

  return (
    <div className="fixed inset-0 z-[99990] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="relative w-full max-w-2xl max-h-[88vh] bg-[#FFFDF9] rounded-3xl shadow-2xl border-4 border-amber-200 flex flex-col overflow-hidden z-10"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-teal-500 px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/40">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">连接硬件设备</h2>
              <p className="text-xs text-white/90 font-medium">
                连接 ESP32-C3 串口并配对目标设备蓝牙
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                "px-3 py-1 rounded-full text-xs font-black border",
                isBleConnected
                  ? "bg-emerald-500/90 border-white/60 text-white"
                  : serialState.connected
                    ? "bg-amber-500/90 border-white/60 text-white"
                    : "bg-slate-900/30 border-white/30 text-white/90"
              )}
            >
              {isBleConnected
                ? `蓝牙已连接 · ${bridgeStatus.connectedName || bridgeStatus.connectedAddr}`
                : serialState.connected
                  ? '串口已连接 · 请连接蓝牙'
                  : '未连接'}
            </span>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="关闭"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 kid-scrollbar">
          {!serialState.supported && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
              <div>
                <p className="font-black">当前浏览器不支持 Web Serial API</p>
                <p className="text-xs mt-0.5">请使用桌面版 Chrome 89+ 或 Edge 89+ 打开本页面。</p>
              </div>
            </div>
          )}

          {serialState.error && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 flex items-start gap-2.5 text-amber-900 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">{serialState.error}</p>
                {serialState.iframeBlocked && typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-1.5 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-black"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    在新标签页中打开以授权串口
                  </a>
                )}
              </div>
            </div>
          )}

          {bleError && (
            <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-200 flex items-center justify-between gap-2 text-rose-800 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span className="font-bold truncate">{bleError}</span>
              </div>
              <button
                onClick={() => setBleError('')}
                className="p-1 rounded-lg hover:bg-rose-100 text-rose-500 shrink-0 cursor-pointer"
                aria-label="关闭提示"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Step 1: ESP32-C3 Serial */}
          <div className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    serialState.connected ? "bg-emerald-100 text-emerald-600" : "bg-sky-100 text-sky-600"
                  )}
                >
                  <Usb className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">第一步：连接 ESP32-C3 串口</h3>
                  <p className="text-xs text-slate-500">
                    {serialState.connected
                      ? `串口已打开 (${serialState.baudRate} bps${bridgeStatus.fwVersion ? ` · 固件 v${bridgeStatus.fwVersion}` : ''})`
                      : '插入 ESP32-C3 后点击连接并选择对应串口'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedBaud}
                disabled={serialState.connected}
                onChange={(e) => setSelectedBaud(Number(e.target.value))}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-60"
              >
                <option value={115200}>115200 bps</option>
                <option value={460800}>460800 bps</option>
                <option value={921600}>921600 bps</option>
              </select>

              {!serialState.connected ? (
                <button
                  onClick={handleConnectSerial}
                  disabled={!serialState.supported || serialState.connecting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <PlugZap className="w-4 h-4" />
                  {serialState.connecting ? '正在打开串口...' : '连接 ESP32-C3 串口'}
                </button>
              ) : (
                <button
                  onClick={() => bridge.disconnectSerial('用户断开串口')}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Unplug className="w-4 h-4" />
                  断开串口
                </button>
              )}
            </div>
          </div>

          {/* Step 2: Target BLE Device */}
          <div className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    isBleConnected ? "bg-emerald-100 text-emerald-600" : "bg-indigo-100 text-indigo-600"
                  )}
                >
                  {isBleConnected ? <BluetoothConnected className="w-5 h-5" /> : <Bluetooth className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">第二步：连接目标设备蓝牙</h3>
                  <p className="text-xs text-slate-500">
                    {isBleConnected
                      ? `已连接 ${bridgeStatus.connectedName || bridgeStatus.connectedAddr}`
                      : '扫描附近蓝牙设备并选择要连接的目标设备'}
                  </p>
                </div>
              </div>

              {isBleConnected && (
                <div className="flex items-center gap-2 shrink-0">
                  {isIcqbotChannelBound ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      通道已就绪
                    </span>
                  ) : (
                    <button
                      onClick={() => bridge.setUuid('eee0', 'eee1', 'eee1')}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 text-[11px] font-black cursor-pointer"
                    >
                      绑定通道
                    </button>
                  )}
                  <button
                    onClick={() => bridge.disconnectBle()}
                    className="py-2 px-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black cursor-pointer"
                  >
                    断开蓝牙
                  </button>
                </div>
              )}
            </div>

            {!isBleConnected && (
              <>
                <button
                  onClick={() => {
                    setBleError('');
                    if (isScanning) {
                      void bridge.stopScan();
                    } else {
                      void bridge.startScan(8);
                    }
                  }}
                  disabled={!serialState.connected || isConnectingBle}
                  className={cn(
                    "w-full py-2.5 px-4 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-40",
                    isScanning ? "bg-amber-500 hover:bg-amber-600" : "bg-indigo-500 hover:bg-indigo-600"
                  )}
                >
                  <RefreshCw className={cn("w-4 h-4", isScanning && "animate-spin")} />
                  {isScanning ? '正在扫描（点击停止）' : '扫描附近蓝牙设备'}
                </button>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1 kid-scrollbar">
                  {scanDevices.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      {serialState.connected
                        ? isScanning
                          ? '正在搜索附近的蓝牙设备...'
                          : '点击上方按钮扫描附近蓝牙设备'
                        : '请先完成第一步：连接 ESP32-C3 串口'}
                    </div>
                  ) : (
                    scanDevices.map((dev) => {
                      const isLikelyIcqbot =
                        dev.name.toLowerCase().includes('icq') ||
                        dev.name.toLowerCase().includes('bk') ||
                        dev.uuids.some((u) => u.toLowerCase().includes('eee0'));
                      const isThisConnecting =
                        isConnectingBle &&
                        bridgeStatus.connectingAddr.toLowerCase() === dev.addr.toLowerCase();
                      return (
                        <div
                          key={dev.addr}
                          className={cn(
                            "flex items-center justify-between p-2.5 rounded-xl border text-xs",
                            isLikelyIcqbot
                              ? "bg-emerald-50/70 border-emerald-300"
                              : "bg-slate-50 border-slate-200"
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-black text-slate-800 truncate flex items-center gap-1.5">
                              <span>{dev.name || '(未命名设备)'}</span>
                              {isLikelyIcqbot && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9px]">
                                  目标设备
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {dev.addr} · RSSI {dev.rssi} dBm
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setBleError('');
                              void bridge.connectBle(dev.addr, dev.addrType);
                            }}
                            disabled={isConnectingBle}
                            className={cn(
                              "px-3.5 py-1.5 rounded-lg text-white text-xs font-black shrink-0 cursor-pointer disabled:opacity-50",
                              isThisConnecting
                                ? "bg-amber-500"
                                : "bg-indigo-500 hover:bg-indigo-600"
                            )}
                          >
                            {isThisConnecting ? '连接中...' : '连接'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>串口与蓝牙均连接后，点击或运行对应积木块即可下发指令。</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-black cursor-pointer"
          >
            完成
          </button>
        </div>
      </motion.div>
    </div>
  );
}
