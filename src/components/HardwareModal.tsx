import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bluetooth,
  Check,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  RotateCw,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { icqbotController, IcqbotSnapshot } from '../lib/icqbotProtocol';
import {
  AutoConnectStatusIcon,
  BleConnectActionIcon,
  BleScanActionIcon,
  BleUnplugActionIcon,
  ConnectionLinkDiagram,
  ForgetDeviceActionIcon,
  RadarEmptyGraphic,
  RememberDeviceActionIcon,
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

const BAUD_OPTIONS = [115200, 460800, 921600] as const;

function toEnglishErrorMessage(code?: string, rawMessage?: string): string {
  const msg = (rawMessage ?? '').trim();
  const hasChinese = (s: string) => /[\u4e00-\u9fff]/.test(s);

  if (code === 'UNSUPPORTED') {
    return 'Web Serial API is not supported in this browser. Please use desktop Chrome or Edge (89+).';
  }
  if (code === 'IFRAME_BLOCKED') {
    return 'Web Serial permission is blocked in this preview frame. Open this app in a new tab to authorize serial access.';
  }
  if (code === 'SERIAL_NOT_CONNECTED') {
    return 'Serial port is not connected. Please connect USB serial first.';
  }
  if (code === 'NO_SAVED_TARGET') {
    return 'No saved Bluetooth device found on ESP32-C3.';
  }
  if (code === 'BAD_ARG') {
    return 'Invalid Bluetooth MAC address.';
  }
  if (code === 'BAD_HEX') {
    return 'Invalid hexadecimal data format.';
  }

  const cleaned = msg
    .replace(/^无法打开串口:\s*/i, 'Failed to open serial port: ')
    .replace(/^串口发送失败:\s*/i, 'Serial write failed: ')
    .replace(/^串口读取中断:\s*/i, 'Serial read interrupted: ')
    .trim();

  if (cleaned && !hasChinese(cleaned)) {
    return code && code !== 'SERIAL_ERR' ? `[${code}] ${cleaned}` : cleaned;
  }

  switch (code) {
    case 'CONN_FAIL':
      return '[CONN_FAIL] Bluetooth connection failed. Check that the device is powered on and nearby.';
    case 'NOT_FOUND':
      return '[NOT_FOUND] Target Bluetooth device not found.';
    case 'BUSY':
      return '[BUSY] Bluetooth adapter is busy. Please wait and try again.';
    case 'AUTO_CONNECT_FAILED':
      return '[AUTO_CONNECT_FAILED] Auto-connect to saved device failed. Check if the device is powered on.';
    case 'SERIAL_ERR':
      return 'Failed to open USB serial port.';
    case 'SERIAL_WRITE_ERR':
      return '[SERIAL_WRITE_ERR] Failed to send command over serial port.';
    default:
      return code ? `[${code}] Connection error occurred.` : 'Connection error occurred.';
  }
}

export function HardwareModal({ isOpen, onClose }: HardwareModalProps) {
  const [snapshot, setSnapshot] = useState<IcqbotSnapshot>(() => icqbotController.getSnapshot());
  const [selectedBaud, setSelectedBaud] = useState<number>(snapshot.serialState.baudRate || 115200);
  const [showBaudPicker, setShowBaudPicker] = useState(false);
  const [bleErrorDetail, setBleErrorDetail] = useState<{ code?: string; message: string } | null>(null);
  const [dismissedSerialErrorText, setDismissedSerialErrorText] = useState<string | null>(null);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [hideStaleScanDevices, setHideStaleScanDevices] = useState(false);

  useEffect(() => {
    setSnapshot(icqbotController.getSnapshot());
    const unsub = icqbotController.subscribeSnapshot(() => {
      setSnapshot(icqbotController.getSnapshot());
    });
    const unsubErr = icqbotController.bridge.on('error', ({ code, message }) => {
      if (code !== 'SERIAL_READ_ERR') {
        setBleErrorDetail({ code, message });
      }
    });
    const unsubConn = icqbotController.bridge.on('connected', () => {
      setBleErrorDetail(null);
      setShowErrorPopup(false);
    });
    const unsubAutoConn = icqbotController.bridge.on('autoConnectState', (info) => {
      if (info.status === 'failed') {
        setBleErrorDetail({
          code: info.code || 'AUTO_CONNECT_FAILED',
          message: info.error || '',
        });
      } else if (info.status === 'connecting' || info.status === 'connected') {
        setBleErrorDetail(null);
        setShowErrorPopup(false);
      }
    });
    return () => {
      unsub();
      unsubErr();
      unsubConn();
      unsubAutoConn();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { serialState, bridgeStatus, autoConnectState, scanDevices, isIcqbotChannelBound } = snapshot;
  const bridge = icqbotController.bridge;
  const isBleConnected = bridgeStatus.bleState === 'CONNECTED';

  const autoStatus = autoConnectState.status;

  // 串口连接成功时，先隐藏上一次遗留的蓝牙设备列表，直到重新扫描
  const prevSerialConnectedRef = useRef(serialState.connected);
  useEffect(() => {
    if (!prevSerialConnectedRef.current && serialState.connected) {
      setHideStaleScanDevices(true);
    }
    prevSerialConnectedRef.current = serialState.connected;
  }, [serialState.connected]);

  // 仅当通过“已记住的蓝牙”自动连接成功时自动关闭弹窗；手动选择蓝牙连接（含随后点击记住）不自动关闭
  const wasBleConnectedBeforeOpenRef = useRef(isBleConnected);
  const manualConnectRef = useRef(false);
  const autoCloseScheduledRef = useRef(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const unsubAuto = icqbotController.bridge.on('autoConnectState', (info) => {
      if (info.status === 'connecting') {
        manualConnectRef.current = false;
      }
    });
    return () => {
      unsubAuto();
      if (autoCloseTimerRef.current !== null) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (autoCloseTimerRef.current !== null) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      wasBleConnectedBeforeOpenRef.current = isBleConnected;
      manualConnectRef.current = false;
      autoCloseScheduledRef.current = false;
      return;
    }

    if (!isBleConnected) {
      if (autoCloseTimerRef.current !== null) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
      wasBleConnectedBeforeOpenRef.current = false;
      autoCloseScheduledRef.current = false;
      if (bridgeStatus.bleState === 'IDLE') {
        manualConnectRef.current = false;
      }
      return;
    }

    if (
      !wasBleConnectedBeforeOpenRef.current &&
      !manualConnectRef.current &&
      autoStatus === 'connected' &&
      !autoCloseScheduledRef.current
    ) {
      autoCloseScheduledRef.current = true;
      autoCloseTimerRef.current = setTimeout(() => {
        autoCloseTimerRef.current = null;
        onCloseRef.current();
      }, 450);
    }
  }, [isOpen, isBleConnected, autoStatus, bridgeStatus.bleState]);

  const isDisconnectingSerial = Boolean(serialState.disconnecting);
  const savedMacNow = (autoConnectState.mac || bridgeStatus.savedMac || '').trim().toLowerCase();
  const savedNameNow = (autoConnectState.name || bridgeStatus.savedName || '').trim();
  const isCurrentDeviceRememberedNow =
    isBleConnected &&
    Boolean(savedMacNow) &&
    bridgeStatus.connectedAddr.trim().toLowerCase() === savedMacNow;
  const savedRowStatusNow: 'idle' | 'connecting' | 'connected' | 'failed' = isCurrentDeviceRememberedNow
    ? 'connected'
    : isBleConnected
      ? 'idle'
      : autoStatus === 'connecting' || autoStatus === 'failed'
        ? autoStatus
        : 'idle';

  const lastBleDisplayRef = useRef({
    connected: false,
    name: '',
    addr: '',
    channelBound: false,
    savedMac: '',
    savedName: '',
    savedRowStatus: 'idle' as 'idle' | 'connecting' | 'connected' | 'failed',
  });
  if (!isDisconnectingSerial) {
    lastBleDisplayRef.current = {
      connected: isBleConnected,
      name: bridgeStatus.connectedName,
      addr: bridgeStatus.connectedAddr,
      channelBound: isIcqbotChannelBound,
      savedMac: savedMacNow,
      savedName: savedNameNow,
      savedRowStatus: savedRowStatusNow,
    };
  }

  if (!isOpen) return null;

  const visualBleConnected = isDisconnectingSerial
    ? lastBleDisplayRef.current.connected
    : isBleConnected;
  const visualConnectedName = isDisconnectingSerial
    ? lastBleDisplayRef.current.name
    : bridgeStatus.connectedName;
  const visualConnectedAddr = isDisconnectingSerial
    ? lastBleDisplayRef.current.addr
    : bridgeStatus.connectedAddr;
  const visualChannelBound = isDisconnectingSerial
    ? lastBleDisplayRef.current.channelBound
    : isIcqbotChannelBound;

  const isScanning = bridgeStatus.bleState === 'SCANNING' && !isDisconnectingSerial;
  const isAutoConnecting = autoStatus === 'connecting' && !isDisconnectingSerial;
  const isConnectingBle =
    (bridgeStatus.bleState === 'CONNECTING' || isAutoConnecting) && !isDisconnectingSerial;
  const isFullyConnected = serialState.connected && visualBleConnected;
  const visibleScanDevices = hideStaleScanDevices && !isScanning ? [] : scanDevices;

  const savedMac = isDisconnectingSerial ? lastBleDisplayRef.current.savedMac : savedMacNow;
  const savedName = isDisconnectingSerial ? lastBleDisplayRef.current.savedName : savedNameNow;
  const hasSavedDevice = Boolean(savedMac);
  const autoError = autoConnectState.error || bridgeStatus.autoConnectError || '';
  const isCurrentDeviceRemembered =
    visualBleConnected &&
    hasSavedDevice &&
    visualConnectedAddr.trim().toLowerCase() === savedMac;

  const savedRowStatus: 'idle' | 'connecting' | 'connected' | 'failed' = isDisconnectingSerial
    ? lastBleDisplayRef.current.savedRowStatus
    : savedRowStatusNow;

  const clearConnectionError = () => {
    setBleErrorDetail(null);
    setDismissedSerialErrorText(null);
    setShowErrorPopup(false);
  };

  const activeErrorMessage: string | null = !serialState.supported
    ? toEnglishErrorMessage('UNSUPPORTED')
    : serialState.error && dismissedSerialErrorText !== serialState.error
      ? serialState.iframeBlocked
        ? toEnglishErrorMessage('IFRAME_BLOCKED')
        : toEnglishErrorMessage('SERIAL_ERR', serialState.error)
      : bleErrorDetail
        ? toEnglishErrorMessage(bleErrorDetail.code, bleErrorDetail.message)
        : null;

  const handleConnectSerial = async () => {
    clearConnectionError();
    setShowBaudPicker(false);
    setHideStaleScanDevices(true);
    bridge.setBaudRate(selectedBaud);
    const ok = await bridge.connectSerial(selectedBaud);
    if (ok) {
      setHideStaleScanDevices(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[99990] flex items-center justify-center p-2 sm:p-3 select-none">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm transform-gpu"
        onClick={onClose}
      />

      {/* Minimalist Modal Shell */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 14 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className={cn(
          'relative z-10 w-full max-w-[640px] max-h-[96vh] flex flex-col overflow-hidden rounded-[36px] bg-white shadow-[0_24px_60px_-12px_rgba(15,23,42,0.28)] border-4 transition-colors duration-250 ease-out transform-gpu',
          isFullyConnected ? 'border-emerald-300' : 'border-slate-100'
        )}
      >
        {/* Top Minimalist Header + Visual Link Status */}
        <div className="relative px-8 pt-4 pb-3 shrink-0 bg-gradient-to-b from-sky-50/70 to-white">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-50/90 to-white transition-opacity duration-250 ease-out',
              isFullyConnected ? 'opacity-100' : 'opacity-0'
            )}
          />
          <div className="relative z-10">
          {/* Floating Corner Icon Controls */}
          <div className="flex items-center justify-between mb-1.5">
            {/* Baud Rate Picker (Icon Only) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowErrorPopup(false);
                  setShowBaudPicker((v) => !v);
                }}
                disabled={serialState.connected}
                aria-label="Baud Rate"
                className={cn(
                  'w-10 h-10 rounded-2xl flex items-center justify-center transition-all cursor-pointer',
                  serialState.connected
                    ? 'bg-slate-100/70 text-slate-300 cursor-not-allowed'
                    : showBaudPicker
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'bg-white hover:bg-slate-50 text-slate-500 border border-slate-200/80 shadow-2xs active:scale-95'
                )}
              >
                <Settings2 className="w-4.5 h-4.5" />
              </button>

              <AnimatePresence>
                {showBaudPicker && !serialState.connected && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -4 }}
                    className="absolute left-0 top-12 z-30 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 flex flex-col gap-1 min-w-[104px]"
                  >
                    {BAUD_OPTIONS.map((baud) => (
                      <button
                        key={baud}
                        type="button"
                        onClick={() => {
                          setSelectedBaud(baud);
                          setShowBaudPicker(false);
                        }}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-black text-center cursor-pointer transition-colors tabular-nums',
                          selectedBaud === baud
                            ? 'bg-sky-500 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        )}
                      >
                        {baud}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Controls: Single Red Error Icon (when error exists) + Close Button */}
            <div className="flex items-center gap-2">
              {activeErrorMessage && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBaudPicker(false);
                      setShowErrorPopup((v) => !v);
                    }}
                    title="View Error Details"
                    aria-label="Connection Error"
                    className={cn(
                      'w-10 h-10 rounded-2xl border-2 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-2xs',
                      showErrorPopup
                        ? 'bg-rose-500 border-rose-600 text-white'
                        : 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-500'
                    )}
                  >
                    <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <AnimatePresence>
                    {showErrorPopup && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -4 }}
                        className="absolute right-0 top-12 z-40 w-[460px] sm:w-[500px] max-w-[calc(100vw-4rem)] rounded-3xl bg-white border-2 border-rose-200 shadow-2xl p-5 text-left"
                      >
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2 text-rose-600">
                            <AlertTriangle className="w-5.5 h-5.5 stroke-[2.5] shrink-0" />
                            <span className="text-base font-black tracking-wide uppercase">
                              Error
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {serialState.supported && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (serialState.error) {
                                    setDismissedSerialErrorText(serialState.error);
                                  }
                                  setBleErrorDetail(null);
                                  setShowErrorPopup(false);
                                }}
                                aria-label="Clear Error"
                                className="px-3 py-1.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer transition-colors"
                              >
                                Clear
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setShowErrorPopup(false)}
                              aria-label="Close Error Window"
                              className="w-8 h-8 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <X className="w-4.5 h-4.5 stroke-[2.5]" />
                            </button>
                          </div>
                        </div>

                        <p className="text-base font-semibold text-slate-700 leading-relaxed break-words select-text max-h-56 overflow-y-auto pr-1">
                          {activeErrorMessage}
                        </p>

                        {serialState.iframeBlocked && typeof window !== 'undefined' && (
                          <a
                            href={window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                            <span>Open in new tab</span>
                          </a>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-10 h-10 rounded-2xl bg-white hover:bg-rose-50 hover:text-rose-500 text-slate-400 border border-slate-200/80 shadow-2xs flex items-center justify-center transition-all active:scale-90 cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* 3-Node Visual Relay Diagram */}
          <ConnectionLinkDiagram
            serialConnected={serialState.connected}
            bleScanning={isScanning}
            bleConnecting={isConnectingBle}
            bleConnected={visualBleConnected}
          />
          </div>
        </div>

        {/* Scrollable Pure-Icon Flow */}
        <div className="flex-1 min-h-0 overflow-y-auto px-8 pb-3 pt-1 space-y-3 kid-scrollbar">

          {/* STEP 1: USB Serial Dongle */}
          <div
            className={cn(
              'rounded-[28px] border-2 px-5 py-3.5 flex items-center justify-between gap-4 transition-[background-color,border-color] duration-250 ease-out',
              serialState.connected
                ? 'bg-emerald-50/60 border-emerald-200'
                : 'bg-sky-50/40 border-sky-200 shadow-xs'
            )}
          >
            <div className="flex items-center gap-3.5">
              {/* Step 1 Number / Check Badge */}
              <div
                className={cn(
                  'w-9 h-9 rounded-2xl flex items-center justify-center text-base font-black shrink-0 transition-colors',
                  serialState.connected
                    ? 'bg-emerald-500 text-white'
                    : 'bg-sky-500 text-white shadow-xs'
                )}
              >
                {serialState.connected ? <Check className="w-5 h-5 stroke-[3]" /> : '1'}
              </div>

              {/* USB Dongle Visual */}
              <div
                className={cn(
                  'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-colors duration-300 ease-out',
                  serialState.connected
                    ? 'bg-white border border-emerald-200'
                    : 'bg-white border border-sky-100 shadow-2xs'
                )}
              >
                <UsbDongleGraphic connected={serialState.connected} className="w-11 h-11" />
              </div>
            </div>

            {/* Step 1 Action Button */}
            <div className="h-14 flex items-center shrink-0">
              {!serialState.connected ? (
                <button
                  type="button"
                  onClick={handleConnectSerial}
                  disabled={!serialState.supported || serialState.connecting || isDisconnectingSerial}
                  aria-label="Connect USB"
                  className="min-w-[116px] h-14 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:border-b-0 active:translate-y-[3px] disabled:opacity-45 disabled:active:translate-y-0 text-white flex items-center justify-center shadow-sm cursor-pointer transition-[background-color,transform,opacity] duration-200"
                >
                  {serialState.connecting || isDisconnectingSerial ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <UsbPlugActionIcon className="w-10 h-8" />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearConnectionError();
                    setHideStaleScanDevices(true);
                    void bridge.disconnectSerial('用户断开串口');
                  }}
                  disabled={isDisconnectingSerial}
                  aria-label="Disconnect USB"
                  className="min-w-[88px] h-12 px-4 rounded-2xl bg-white hover:bg-rose-50 border-2 border-rose-200 active:scale-95 disabled:opacity-55 disabled:active:scale-100 text-rose-500 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] duration-200"
                >
                  {isDisconnectingSerial ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <UnplugActionIcon className="w-8 h-6" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* STEP 2: Bluetooth Robot Scan & Connect */}
          <div
            className={cn(
              'rounded-[28px] border-2 px-5 py-3.5 transition-[background-color,border-color,opacity] duration-250 ease-out',
              !serialState.connected
                ? 'bg-slate-50/80 border-slate-200/80 opacity-55 pointer-events-none'
                : visualBleConnected
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-indigo-50/35 border-indigo-200 shadow-xs'
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Step 2 Number / Lock / Check Badge */}
                <div
                  className={cn(
                    'w-9 h-9 rounded-2xl flex items-center justify-center text-base font-black shrink-0 transition-colors duration-250 ease-out',
                    visualBleConnected
                      ? 'bg-emerald-500 text-white'
                      : serialState.connected
                        ? 'bg-indigo-500 text-white shadow-xs'
                        : 'bg-slate-300 text-white'
                  )}
                >
                  {visualBleConnected ? (
                    <Check className="w-5 h-5 stroke-[3]" />
                  ) : !serialState.connected ? (
                    <Lock className="w-4.5 h-4.5 stroke-[2.5]" />
                  ) : (
                    '2'
                  )}
                </div>

                {/* Robot Visual */}
                <motion.div
                  animate={visualBleConnected ? { y: [0, -3, 0] } : { y: 0 }}
                  transition={
                    visualBleConnected ? { repeat: Infinity, duration: 2.2, ease: 'easeInOut' } : undefined
                  }
                  className={cn(
                    'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 transition-colors duration-250 ease-out',
                    visualBleConnected
                      ? 'bg-white border border-emerald-200'
                      : serialState.connected
                        ? 'bg-white border border-indigo-100 shadow-2xs'
                        : 'bg-slate-100 border border-slate-200'
                  )}
                >
                  <RobotCompanionGraphic
                    state={
                      !serialState.connected
                        ? 'locked'
                        : visualBleConnected
                          ? 'connected'
                          : isConnectingBle
                            ? 'connecting'
                            : 'idle'
                    }
                    className="w-11 h-11"
                  />
                </motion.div>

                {/* Connected Device Identifier Pill */}
                {visualBleConnected && (
                  <div className="flex items-center gap-1.5 min-w-0 px-3 py-1.5 rounded-2xl bg-white border border-emerald-200 shadow-2xs transition-opacity duration-200">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    {visualConnectedName && (
                      <span className="text-sm font-black text-emerald-700 truncate">
                        {visualConnectedName}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2 Action Button */}
              <div className="h-14 flex items-center shrink-0">
                {visualBleConnected ? (
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={isDisconnectingSerial}
                      onClick={() => {
                        clearConnectionError();
                        void bridge.rememberDevice(
                          visualConnectedAddr,
                          0,
                          visualConnectedName,
                          false
                        );
                      }}
                      title="Remember Device (Public Address)"
                      aria-label={isCurrentDeviceRemembered ? 'Remembered Device' : 'Remember Device'}
                      className={cn(
                        'w-12 h-12 rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-[background-color,border-color,transform,opacity] duration-200 active:scale-95 disabled:opacity-60',
                        isCurrentDeviceRemembered
                          ? 'bg-emerald-100/90 border-emerald-300 text-emerald-700'
                          : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-600'
                      )}
                    >
                      <RememberDeviceActionIcon remembered={isCurrentDeviceRemembered} className="w-6.5 h-6.5" />
                    </button>
                    {!visualChannelBound && (
                      <button
                        type="button"
                        disabled={isDisconnectingSerial}
                        onClick={() => bridge.setUuid('eee0', 'eee1', 'eee1')}
                        aria-label="Bind Channel"
                        className="w-12 h-12 rounded-2xl bg-amber-100 hover:bg-amber-200 border-b-3 border-amber-300 active:border-b-0 active:translate-y-[2px] text-amber-700 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] duration-200 disabled:opacity-60"
                      >
                        <Link2 className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isDisconnectingSerial}
                      onClick={() => bridge.disconnectBle()}
                      aria-label="Disconnect Bluetooth"
                      className="min-w-[84px] h-12 px-4 rounded-2xl bg-white hover:bg-rose-50 border-2 border-rose-200 active:scale-95 text-rose-500 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] duration-200 disabled:opacity-60"
                    >
                      <BleUnplugActionIcon className="w-7 h-7" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      clearConnectionError();
                      if (isScanning) {
                        void bridge.stopScan();
                      } else {
                        setHideStaleScanDevices(false);
                        void bridge.startScan(8);
                      }
                    }}
                    disabled={!serialState.connected || isConnectingBle || isDisconnectingSerial}
                    aria-label={isScanning ? 'Stop Scan' : 'Scan Bluetooth'}
                    className={cn(
                      'min-w-[124px] h-14 px-5 rounded-2xl text-white flex items-center justify-center shadow-sm cursor-pointer transition-[background-color,transform,opacity] duration-200 border-b-4 active:border-b-0 active:translate-y-[3px] disabled:opacity-40 disabled:active:translate-y-0',
                      isScanning
                        ? 'bg-amber-500 hover:bg-amber-400 border-amber-700'
                        : 'bg-indigo-500 hover:bg-indigo-400 border-indigo-700'
                    )}
                  >
                    <BleScanActionIcon scanning={isScanning} className="w-10 h-8" />
                  </button>
                )}
              </div>
            </div>

            {/* Remembered Device & Auto-Connect Status (Pure Icon Visual Bar) */}
            <div
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                serialState.connected && (hasSavedDevice || savedRowStatus !== 'idle')
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
              )}
              aria-hidden={!(serialState.connected && (hasSavedDevice || savedRowStatus !== 'idle'))}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="pt-3">
                  <div
                    title={
                      savedRowStatus === 'connecting'
                        ? 'Auto-connecting...'
                        : savedRowStatus === 'connected'
                          ? 'Connected'
                          : savedRowStatus === 'failed'
                            ? autoError || 'Auto-connect failed'
                            : 'Saved device'
                    }
                    className={cn(
                      'rounded-2xl border-2 px-3.5 py-2 flex items-center justify-between gap-3 transition-colors duration-250',
                      savedRowStatus === 'connecting'
                        ? 'bg-amber-50/90 border-amber-200 text-amber-700'
                        : savedRowStatus === 'connected'
                          ? 'bg-emerald-50/90 border-emerald-200 text-emerald-700'
                          : savedRowStatus === 'failed'
                            ? 'bg-rose-50/90 border-rose-200 text-rose-600'
                            : 'bg-white/90 border-indigo-200 text-indigo-600'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors duration-250',
                          savedRowStatus === 'connecting'
                            ? 'bg-amber-100/80 border-amber-200 text-amber-600'
                            : savedRowStatus === 'connected'
                              ? 'bg-emerald-100/80 border-emerald-200 text-emerald-600'
                              : savedRowStatus === 'failed'
                                ? 'bg-rose-100/80 border-rose-200 text-rose-500'
                                : 'bg-indigo-50 border-indigo-200 text-indigo-600'
                        )}
                      >
                        <AutoConnectStatusIcon status={savedRowStatus} className="w-8 h-6.5" />
                      </div>

                      {hasSavedDevice && (
                        <span
                          title={savedMac.toUpperCase()}
                          className="px-3 py-1 rounded-xl bg-white/90 border border-black/10 font-black text-slate-700 text-xs sm:text-sm truncate max-w-[260px]"
                        >
                          {savedName || savedMac.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!visualBleConnected && hasSavedDevice && (
                        <button
                          type="button"
                          onClick={() => {
                            clearConnectionError();
                            manualConnectRef.current = false;
                            void bridge.connectSavedDevice();
                          }}
                          disabled={isConnectingBle || isScanning || isDisconnectingSerial}
                          title="Connect saved device"
                          aria-label="Connect saved device"
                          className="w-10 h-10 rounded-xl bg-white hover:bg-indigo-50 border-2 border-indigo-200 text-indigo-600 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] active:scale-95 disabled:opacity-40"
                        >
                          {savedRowStatus === 'failed' ? (
                            <RotateCw className="w-4.5 h-4.5 stroke-[2.5]" />
                          ) : (
                            <BleConnectActionIcon className="w-6.5 h-5" />
                          )}
                        </button>
                      )}
                      {hasSavedDevice && (
                        <button
                          type="button"
                          disabled={isDisconnectingSerial}
                          onClick={() => {
                            clearConnectionError();
                            void bridge.forgetDevice();
                          }}
                          title="Forget saved device"
                          aria-label="Forget saved device"
                          className="w-10 h-10 rounded-xl bg-white hover:bg-rose-50 border-2 border-rose-200 text-rose-500 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] active:scale-95 disabled:opacity-40"
                        >
                          <ForgetDeviceActionIcon className="w-5.5 h-5.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Discovered Bluetooth Devices (Pure Visual Rows — 1st device always fits without scrolling; 2+ devices scroll inside list) */}
            <div
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                !visualBleConnected && serialState.connected
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
              )}
              aria-hidden={!(!visualBleConnected && serialState.connected)}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="pt-3 pb-0.5">
                  <div
                    className={cn(
                      'space-y-2 kid-scrollbar',
                      visibleScanDevices.length > 1
                        ? 'max-h-[168px] overflow-y-auto pr-1'
                        : 'overflow-visible'
                    )}
                  >
                    {visibleScanDevices.length === 0 ? (
                      <div
                        className={cn(
                          'py-2 rounded-2xl border-2 border-dashed flex items-center justify-center transition-colors duration-250',
                          isScanning
                            ? 'bg-indigo-50/60 border-indigo-200'
                            : 'bg-white/80 border-slate-200'
                        )}
                      >
                        <RadarEmptyGraphic scanning={isScanning} className="w-28 h-16" />
                      </div>
                    ) : (
                      visibleScanDevices.map((dev) => {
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
                        const displayId = dev.name || dev.addr.slice(-5).toUpperCase();

                        return (
                          <div
                            key={dev.addr}
                            className={cn(
                              'flex items-center justify-between gap-3 p-2.5 rounded-2xl border-2 transition-colors duration-200',
                              isLikelyIcqbot
                                ? 'bg-emerald-50/70 border-emerald-200'
                                : 'bg-white border-slate-200/80'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {isLikelyIcqbot ? (
                                <div className="w-11 h-11 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0">
                                  <RobotCompanionGraphic
                                    state={isThisConnecting ? 'connecting' : 'idle'}
                                    className="w-10 h-10"
                                  />
                                </div>
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-indigo-500 shrink-0">
                                  <Bluetooth className="w-5.5 h-5.5" />
                                </div>
                              )}

                              <SignalStrengthBars rssi={dev.rssi} className="w-6 h-5 shrink-0" />

                              {displayId && (
                                <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-200/80 font-black text-slate-700 text-sm truncate">
                                  {displayId}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                clearConnectionError();
                                manualConnectRef.current = true;
                                void bridge.connectBle(dev.addr, dev.addrType);
                              }}
                              disabled={isConnectingBle || isDisconnectingSerial}
                              aria-label={displayId}
                              className={cn(
                                'min-w-[80px] h-11 px-4 rounded-xl text-white shrink-0 flex items-center justify-center cursor-pointer transition-[background-color,transform,opacity] border-b-4 active:border-b-0 active:translate-y-[3px] disabled:opacity-45 disabled:active:translate-y-0',
                                isThisConnecting
                                  ? 'bg-amber-500 border-amber-700'
                                  : 'bg-indigo-500 hover:bg-indigo-400 border-indigo-700'
                              )}
                            >
                              {isThisConnecting ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                              ) : (
                                <BleConnectActionIcon className="w-8 h-6" />
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Confirm Button (Icon Only) */}
        <div className="px-8 pb-4 pt-1 flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Done"
            className={cn(
              'w-full max-w-[260px] h-11 rounded-2xl text-white flex items-center justify-center shadow-sm cursor-pointer transition-all border-b-4 active:border-b-0 active:translate-y-[3px]',
              isFullyConnected
                ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700'
                : 'bg-slate-600 hover:bg-slate-500 border-slate-800'
            )}
          >
            <Check className="w-6.5 h-6.5 stroke-[3]" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
