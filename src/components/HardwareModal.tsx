import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Bluetooth,
  BluetoothOff,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Check,
  Loader2,
  Settings,
  Lock,
  Radio,
  Globe,
  Link2,
  Usb,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { icqbotController, IcqbotSnapshot } from '../lib/icqbotProtocol';
import {
  BleScanActionIcon,
  ConnectionLinkDiagram,
  RobotCompanionGraphic,
  SignalStrengthBars,
  UnplugActionIcon,
  UsbDongleGraphic,
  UsbPlugActionIcon,
} from './IcqbotIcons';

interface HardwareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HardwareModal({ isOpen, onClose }: HardwareModalProps) {
  const [snapshot, setSnapshot] = useState<IcqbotSnapshot>(() => icqbotController.getSnapshot());
  const [selectedBaud, setSelectedBaud] = useState<number>(snapshot.serialState.baudRate || 115200);
  const [showBaudPicker, setShowBaudPicker] = useState(false);
  const [hasBleError, setHasBleError] = useState(false);

  useEffect(() => {
    setSnapshot(icqbotController.getSnapshot());
    const unsub = icqbotController.subscribeSnapshot(() => {
      setSnapshot(icqbotController.getSnapshot());
    });
    const unsubErr = icqbotController.bridge.on('error', ({ code }) => {
      if (code !== 'SERIAL_READ_ERR') {
        setHasBleError(true);
      }
    });
    const unsubConn = icqbotController.bridge.on('connected', () => {
      setHasBleError(false);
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
    setHasBleError(false);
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
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-xl max-h-[88vh] bg-[#FFFDF9] rounded-3xl shadow-2xl border-4 border-amber-200 flex flex-col overflow-hidden z-10"
      >
        {/* Top Visual Chain Header (Zero Text) */}
        <div className="bg-gradient-to-b from-amber-50/90 to-[#FFFDF9] px-5 pt-4 pb-3 border-b border-amber-100 flex items-center justify-between gap-2 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowBaudPicker((v) => !v)}
              disabled={serialState.connected}
              aria-label="Baud Rate"
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            {showBaudPicker && !serialState.connected && (
              <div className="absolute left-0 top-12 z-20 bg-white rounded-2xl shadow-lg border border-slate-200 p-1.5 flex flex-col gap-1 min-w-[100px]">
                {[115200, 460800, 921600].map((baud) => (
                  <button
                    key={baud}
                    type="button"
                    onClick={() => {
                      setSelectedBaud(baud);
                      setShowBaudPicker(false);
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-bold text-center cursor-pointer transition-colors tabular-nums',
                      selectedBaud === baud
                        ? 'bg-sky-500 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    )}
                  >
                    {baud}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <ConnectionLinkDiagram
              serialConnected={serialState.connected}
              bleConnecting={isConnectingBle}
              bleConnected={isBleConnected}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pure Icon Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 kid-scrollbar">
          {/* Browser Unsupported (Pure Icons) */}
          {!serialState.supported && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center gap-3 text-rose-500">
              <Globe className="w-6 h-6" />
              <AlertTriangle className="w-6 h-6" />
              <Usb className="w-6 h-6 opacity-60" />
            </div>
          )}

          {/* Serial Error / Iframe Blocked (Pure Icons) */}
          {serialState.error && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center gap-4 text-amber-600">
              <div className="flex items-center gap-2">
                <Usb className="w-6 h-6" />
                <AlertTriangle className="w-6 h-6" />
              </div>
              {serialState.iframeBlocked && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="在新窗口打开"
                  className="inline-flex items-center justify-center w-11 h-10 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition-transform active:scale-95"
                >
                  <ExternalLink className="w-5 h-5" />
                </a>
              )}
            </div>
          )}

          {/* BLE Error (Pure Icons) */}
          {hasBleError && (
            <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between px-4 text-rose-500">
              <div className="flex items-center gap-2.5">
                <BluetoothOff className="w-5 h-5" />
                <AlertTriangle className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setHasBleError(false)}
                className="w-8 h-8 rounded-full hover:bg-rose-100 text-rose-500 flex items-center justify-center cursor-pointer"
                aria-label="关闭提示"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 1: USB Dongle */}
          <div
            className={cn(
              'rounded-2xl border-2 p-4 flex items-center justify-between gap-4 transition-colors',
              serialState.connected
                ? 'bg-emerald-50/50 border-emerald-300'
                : 'bg-white border-sky-200 shadow-xs'
            )}
          >
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center text-base font-black shrink-0',
                  serialState.connected
                    ? 'bg-emerald-500 text-white'
                    : 'bg-sky-500 text-white'
                )}
              >
                {serialState.connected ? <Check className="w-5 h-5 stroke-[3]" /> : '1'}
              </div>

              <UsbDongleGraphic connected={serialState.connected} className="w-14 h-14 shrink-0" />
            </div>

            {!serialState.connected ? (
              <button
                type="button"
                onClick={handleConnectSerial}
                disabled={!serialState.supported || serialState.connecting}
                aria-label="连接 USB"
                className="min-w-[96px] h-12 px-5 rounded-2xl bg-sky-500 hover:bg-sky-600 active:scale-95 disabled:opacity-50 text-white flex items-center justify-center shadow-sm cursor-pointer transition-transform"
              >
                {serialState.connecting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <UsbPlugActionIcon className="w-9 h-7" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => bridge.disconnectSerial('用户断开串口')}
                aria-label="断开 USB"
                className="min-w-[72px] h-11 px-4 rounded-2xl bg-rose-100 hover:bg-rose-200 active:scale-95 text-rose-600 flex items-center justify-center cursor-pointer transition-transform"
              >
                <UnplugActionIcon className="w-7 h-6" />
              </button>
            )}
          </div>

          {/* Step 2: Bluetooth Robot */}
          <div
            className={cn(
              'rounded-2xl border-2 p-4 space-y-3.5 transition-all',
              !serialState.connected
                ? 'bg-slate-50 border-slate-200 opacity-45 pointer-events-none'
                : isBleConnected
                  ? 'bg-emerald-50/50 border-emerald-300'
                  : 'bg-white border-indigo-200 shadow-xs'
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center text-base font-black shrink-0',
                    isBleConnected
                      ? 'bg-emerald-500 text-white'
                      : serialState.connected
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-300 text-white'
                  )}
                >
                  {isBleConnected ? (
                    <Check className="w-5 h-5 stroke-[3]" />
                  ) : !serialState.connected ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    '2'
                  )}
                </div>

                <RobotCompanionGraphic
                  state={isBleConnected ? 'connected' : isConnectingBle ? 'connecting' : 'idle'}
                  className="w-14 h-14 shrink-0"
                />

                {isBleConnected && bridgeStatus.connectedName && (
                  <span className="text-sm font-black text-emerald-800 truncate">
                    {bridgeStatus.connectedName}
                  </span>
                )}
              </div>

              {isBleConnected ? (
                <div className="flex items-center gap-2 shrink-0">
                  {!isIcqbotChannelBound && (
                    <button
                      type="button"
                      onClick={() => bridge.setUuid('eee0', 'eee1', 'eee1')}
                      aria-label="绑定通道"
                      className="w-11 h-11 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-700 flex items-center justify-center cursor-pointer"
                    >
                      <RefreshCw className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => bridge.disconnectBle()}
                    aria-label="断开蓝牙"
                    className="min-w-[72px] h-11 px-4 rounded-2xl bg-rose-100 hover:bg-rose-200 active:scale-95 text-rose-600 flex items-center justify-center cursor-pointer transition-transform"
                  >
                    <UnplugActionIcon className="w-7 h-6" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHasBleError(false);
                    if (isScanning) {
                      void bridge.stopScan();
                    } else {
                      void bridge.startScan(8);
                    }
                  }}
                  disabled={!serialState.connected || isConnectingBle}
                  aria-label={isScanning ? '停止搜索' : '搜索蓝牙'}
                  className={cn(
                    'min-w-[96px] h-12 px-5 rounded-2xl text-white flex items-center justify-center shadow-sm cursor-pointer transition-transform active:scale-95 disabled:opacity-40',
                    isScanning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-500 hover:bg-indigo-600'
                  )}
                >
                  <BleScanActionIcon scanning={isScanning} className="w-9 h-7" />
                </button>
              )}
            </div>

            {/* Scanned Device List (Pure Visual Rows) */}
            {!isBleConnected && serialState.connected && (
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1 kid-scrollbar">
                {scanDevices.length === 0 ? (
                  <div className="py-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-slate-300">
                    {isScanning ? (
                      <Radio className="w-8 h-8 text-indigo-400 animate-pulse" />
                    ) : (
                      <Bluetooth className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                ) : (
                  scanDevices.map((dev) => {
                    const isLikelyIcqbot =
                      dev.name.toLowerCase().includes('icq') ||
                      dev.name.toLowerCase().includes('bk') ||
                      dev.uuids.some((u) => {
                        const lower = u.toLowerCase();
                        return lower.includes('eee0') || lower.includes('ffe0');
                      });
                    const isThisConnecting =
                      isConnectingBle &&
                      bridgeStatus.connectingAddr.toLowerCase() === dev.addr.toLowerCase();

                    return (
                      <div
                        key={dev.addr}
                        className={cn(
                          'flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-colors',
                          isLikelyIcqbot
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isLikelyIcqbot ? (
                            <RobotCompanionGraphic
                              state={isThisConnecting ? 'connecting' : 'idle'}
                              className="w-11 h-11 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-500 shrink-0">
                              <Bluetooth className="w-6 h-6" />
                            </div>
                          )}

                          <SignalStrengthBars rssi={dev.rssi} className="w-6 h-4 shrink-0" />

                          {dev.name && (
                            <span className="font-black text-slate-700 text-sm truncate">
                              {dev.name}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setHasBleError(false);
                            void bridge.connectBle(dev.addr, dev.addrType);
                          }}
                          disabled={isConnectingBle}
                          aria-label={dev.name || dev.addr}
                          className={cn(
                            'min-w-[68px] h-10 px-4 rounded-xl text-white shrink-0 flex items-center justify-center cursor-pointer transition-transform active:scale-95 disabled:opacity-50',
                            isThisConnecting
                              ? 'bg-amber-500'
                              : 'bg-indigo-500 hover:bg-indigo-600'
                          )}
                        >
                          {isThisConnecting ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <Link2 className="w-5 h-5 stroke-[2.6]" />
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Pure Icon Confirm Button */}
        <div className="px-5 py-3.5 bg-amber-50/50 border-t border-amber-100 flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="完成"
            className={cn(
              'w-full max-w-xs h-11 rounded-2xl text-white flex items-center justify-center shadow-sm cursor-pointer transition-all active:scale-95',
              isBleConnected
                ? 'bg-emerald-500 hover:bg-emerald-600'
                : 'bg-slate-700 hover:bg-slate-800'
            )}
          >
            <Check className="w-6 h-6 stroke-[3]" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
