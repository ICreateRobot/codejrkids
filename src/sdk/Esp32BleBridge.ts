/**
 * Esp32BleBridge - 独立的 ESP32-C3 BLE 串口中继通信 SDK（单文件零依赖版）
 *
 * 适用场景：
 *   可将本文件直接复制到任何 Web 前端项目（React / Vue / Svelte / Next.js / 原生 Vite TS）中引入使用，
 *   完整封装 Web Serial 连接、ESP32-C3 扫描/连接 BK3432、记忆 Public Address 与连串口自动连接、
 *   忘记已保存设备、GATT 绑定、HEX/UTF-8 双向收发、RAW 透传模式及日志管理等全部可用固件功能。
 *
 * 快速示例：
 *   import { Esp32BleBridge } from './Esp32BleBridge';
 *
 *   const bridge = new Esp32BleBridge();
 *   bridge.on('data', (pkt) => console.log('收到蓝牙数据:', pkt.hex, pkt.text));
 *   bridge.on('autoConnectState', (s) => console.log('自动连接状态:', s));
 *   await bridge.connectSerial(115200);
 *   // 若 ESP32-C3 已记住设备 Public Address，连上串口后会自动连接并通过 autoConnectState 返回结果；
 *   // 首次连接可调用：
 *   // await bridge.connectBleAndWait('AA:BB:CC:DD:EE:FF', 0);
 *   // await bridge.rememberDevice(); // 记住当前蓝牙设备的 Public Address
 */

// ---------------------------------------------------------------------------
// 1. 类型定义
// ---------------------------------------------------------------------------

export type BleState = 'IDLE' | 'SCANNING' | 'CONNECTING' | 'CONNECTED';
export type WriteMode = 'auto' | 'resp' | 'noresp';
export type LineEnding = '' | '\r\n' | '\n' | '\r';
export type LogDirection = 'TX_BLE' | 'RX_BLE' | 'CMD' | 'EVT' | 'ERR' | 'SYS';
export type AutoConnectStatus = 'idle' | 'connecting' | 'connected' | 'failed';

export interface BleScanDevice {
  addr: string;
  addrType: number; // 0 = Public, 1 = Random
  name: string;
  rssi: number;
  uuids: string[];
  mfg: string;
  lastSeen: number;
}

export interface GattCharacteristic {
  uuid: string;
  props: string[];
}

export interface GattService {
  uuid: string;
  chars: GattCharacteristic[];
}

export interface BridgeStatus {
  fwVersion: string;
  bleState: BleState;
  connectingAddr: string;
  connectedAddr: string;
  connectedName: string;
  connectedAddrType: number;
  mtu: number;
  boundSvc: string;
  boundTx: string;
  boundRx: string;
  writeMode: WriteMode;
  rawMode: boolean;
  txBytes: number;
  rxBytes: number;
  savedMac: string;
  savedAddrType: number;
  savedName: string;
  autoConnectStatus: AutoConnectStatus;
  autoConnectError: string;
  autoDisc: boolean;
  autoReconn: boolean;
}

export interface AutoConnectStateInfo {
  status: AutoConnectStatus;
  mac: string;
  addrType: number;
  name: string;
  code?: string;
  error?: string;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  direction: LogDirection;
  hex?: string;
  text?: string;
  length?: number;
  charUuid?: string;
  summary: string;
}

export interface BleRxPacket {
  bytes: Uint8Array;
  hex: string;
  hexCompact: string;
  text: string;
  length: number;
  charUuid: string;
  rawMode: boolean;
  timestamp: string;
}

export interface SerialConnectionState {
  supported: boolean;
  connected: boolean;
  connecting: boolean;
  disconnecting?: boolean;
  baudRate: number;
  error: string;
  iframeBlocked: boolean;
}

export interface Esp32BleBridgeOptions {
  /** 默认串口波特率，默认 115200 */
  defaultBaudRate?: number;
  /** 内存日志最大保留条数，默认 300 */
  maxLogs?: number;
  /** 串口连接期间是否拦截页面意外刷新/关闭，默认 true */
  preventReloadWhenConnected?: boolean;
  /** 打开串口后是否自动查询 STATUS，默认 true */
  autoStatusOnConnect?: boolean;
  /** 高频数据流下日志与字节计数 UI 批量刷新间隔（毫秒），默认 60 */
  uiFlushIntervalMs?: number;
}

export interface Esp32BleBridgeEventMap {
  serialState: SerialConnectionState;
  state: BridgeStatus;
  scanStarted: { duration: number };
  scanResult: { device: BleScanDevice; devices: BleScanDevice[] };
  scanDone: { count: number; devices: BleScanDevice[] };
  connecting: { addr: string; auto?: boolean };
  connected: { addr: string; name: string; addrType: number; mtu: number };
  gatt: GattService[];
  ready: { svc: string; tx: string; rx: string; writeMode: WriteMode; subOk: boolean };
  autoConnectState: AutoConnectStateInfo;
  targetSaved: { mac: string; addrType: number; name: string; autoRaw: boolean };
  targetCleared: void;
  data: BleRxPacket;
  txOk: { len: number };
  disconnected: { reason?: number; reconnecting: boolean };
  error: { code: string; message: string };
  log: LogEntry;
  logs: LogEntry[];
  rawEvent: Record<string, unknown>;
}

interface SerialPortOptions {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: 'none' | 'even' | 'odd';
  flowControl?: 'none' | 'hardware';
}

interface SerialPortLike {
  open(options: SerialPortOptions): Promise<void>;
  close(): Promise<void>;
  setSignals?(signals: { dataTerminalReady?: boolean; requestToSend?: boolean }): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  addEventListener?(type: string, listener: EventListener): void;
  removeEventListener?(type: string, listener: EventListener): void;
}

interface SerialNavigatorLike {
  requestPort(options?: { filters?: Array<{ usbVendorId?: number; usbProductId?: number }> }): Promise<SerialPortLike>;
}

// ---------------------------------------------------------------------------
// 2. 独立工具函数（可在外部项目按需直接调用）
// ---------------------------------------------------------------------------

export function getWebSerialApi(): SerialNavigatorLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as { serial?: SerialNavigatorLike };
  return nav.serial ?? null;
}

export function isWebSerialSupported(): boolean {
  return getWebSerialApi() !== null;
}

export function formatTimestamp(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function parseHexInput(input: string): { bytes: Uint8Array; normalized: string } | { error: string } {
  const cleaned = input.replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
  if (cleaned.length === 0) {
    return { error: '请输入十六进制字节数据' };
  }
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    return { error: '包含非十六进制字符（仅支持 0-9, A-F 及空格分隔）' };
  }
  if (cleaned.length % 2 !== 0) {
    return { error: '十六进制字符数量必须为偶数（每字节 2 位）' };
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  const parts: string[] = [];
  for (let i = 0; i < cleaned.length; i += 2) {
    const byte = parseInt(cleaned.slice(i, i + 2), 16);
    bytes[i / 2] = byte;
    parts.push(cleaned.slice(i, i + 2).toUpperCase());
  }
  return { bytes, normalized: parts.join(' ') };
}

export function formatHexSpaced(hex: string): string {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  const pairs: string[] = [];
  for (let i = 0; i < clean.length; i += 2) {
    pairs.push(clean.slice(i, i + 2));
  }
  return pairs.join(' ');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, '');
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array, spaced = true): string {
  const arr: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    arr.push(bytes[i].toString(16).padStart(2, '0').toUpperCase());
  }
  return spaced ? arr.join(' ') : arr.join('');
}

export function bytesToPrintableText(bytes: Uint8Array): string {
  try {
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return decoded.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '.');
  } catch {
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      s += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.';
    }
    return s;
  }
}

export function shortUuid(uuid: string): string {
  const lower = uuid.toLowerCase();
  if (lower.startsWith('0000') && lower.endsWith('-0000-1000-8000-00805f9b34fb') && lower.length === 36) {
    return '0x' + lower.slice(4, 8).toUpperCase();
  }
  return uuid;
}

export function formatDisconnectReason(reason?: number): string {
  if (reason === undefined || Number.isNaN(reason)) return '';
  const hex = '0x' + reason.toString(16).toUpperCase();
  if (reason === 520) return ` · 原因: 连接超时 (${reason}/${hex})`;
  if (reason === 531) return ` · 原因: 蓝牙设备主动断开 (${reason}/${hex})`;
  if (reason === 534) return ` · 原因: 本机主动断开 (${reason}/${hex})`;
  if (reason === 574) return ` · 原因: 链路建立失败 (${reason}/${hex})`;
  return ` · 错误码: ${reason} (${hex})`;
}

// ---------------------------------------------------------------------------
// 3. Esp32BleBridge 核心客户端类
// ---------------------------------------------------------------------------

function createInitialStatus(): BridgeStatus {
  return {
    fwVersion: '',
    bleState: 'IDLE',
    connectingAddr: '',
    connectedAddr: '',
    connectedName: '',
    connectedAddrType: 0,
    mtu: 23,
    boundSvc: '',
    boundTx: '',
    boundRx: '',
    writeMode: 'auto',
    rawMode: false,
    txBytes: 0,
    rxBytes: 0,
    savedMac: '',
    savedAddrType: 0,
    savedName: '',
    autoConnectStatus: 'idle',
    autoConnectError: '',
    autoDisc: true,
    autoReconn: false,
  };
}

function normalizeAutoConnectStatus(raw: unknown): AutoConnectStatus {
  const s = String(raw ?? 'idle').toLowerCase();
  if (s === 'connecting' || s === 'connected' || s === 'failed') {
    return s;
  }
  return 'idle';
}

export class Esp32BleBridge {
  private readonly maxLogs: number;
  private readonly preventReloadWhenConnected: boolean;
  private readonly autoStatusOnConnect: boolean;
  private readonly uiFlushIntervalMs: number;

  private _isSupported: boolean;
  private _isIframeBlocked = false;
  private _serialConnected = false;
  private _isConnectingSerial = false;
  private _isDisconnectingSerial = false;
  private _baudRate: number;
  private _serialError = '';

  private _status: BridgeStatus = createInitialStatus();
  private _scanDevices: BleScanDevice[] = [];
  private _gattServices: GattService[] = [];
  private _logs: LogEntry[] = [];
  private _acceptScanResults = false;

  private port: SerialPortLike | null = null;
  private portDisconnectHandler: EventListener | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private readingActive = false;
  private rawModeActive = false;
  private logIdSeq = 1;
  private writeChain: Promise<void> = Promise.resolve();
  private textDecoder = new TextDecoder();
  private textEncoder = new TextEncoder();
  private lineBuffer = '';
  private disconnectPromise: Promise<void> | null = null;
  private hasCheckedInitialSerialStatus = false;

  // 批量刷新缓存，防止高频 BLE 通知阻塞页面渲染
  private pendingLogs: LogEntry[] = [];
  private pendingRxBytes = 0;
  private pendingTxBytes = 0;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private serialStatusTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingSerialAutoConnect = false;
  private serialAutoConnectFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  private beforeUnloadHandler: ((e: BeforeUnloadEvent) => void) | null = null;
  private pageHideHandler: (() => void) | null = null;
  private listeners: { [K in keyof Esp32BleBridgeEventMap]?: Set<(payload: Esp32BleBridgeEventMap[K]) => void> } = {};
  private anyListeners = new Set<() => void>();

  constructor(options: Esp32BleBridgeOptions = {}) {
    this._isSupported = isWebSerialSupported();
    this._baudRate = options.defaultBaudRate ?? 115200;
    this.maxLogs = options.maxLogs ?? 300;
    this.preventReloadWhenConnected = options.preventReloadWhenConnected ?? true;
    this.autoStatusOnConnect = options.autoStatusOnConnect ?? true;
    this.uiFlushIntervalMs = options.uiFlushIntervalMs ?? 60;
  }

  // ---- 只读状态属性 ----

  get isSupported(): boolean {
    return this._isSupported;
  }

  get isIframeBlocked(): boolean {
    return this._isIframeBlocked;
  }

  get serialConnected(): boolean {
    return this._serialConnected;
  }

  get isConnectingSerial(): boolean {
    return this._isConnectingSerial;
  }

  get isDisconnectingSerial(): boolean {
    return this._isDisconnectingSerial;
  }

  get baudRate(): number {
    return this._baudRate;
  }

  get serialError(): string {
    return this._serialError;
  }

  get status(): BridgeStatus {
    return this._status;
  }

  get scanDevices(): BleScanDevice[] {
    return this._scanDevices;
  }

  clearScanDevices(): void {
    this._acceptScanResults = false;
    if (this._scanDevices.length > 0) {
      this._scanDevices = [];
      this.notifyAny();
    }
  }

  get gattServices(): GattService[] {
    return this._gattServices;
  }

  get logs(): LogEntry[] {
    return this._logs;
  }

  getSerialState(): SerialConnectionState {
    return {
      supported: this._isSupported,
      connected: this._serialConnected,
      connecting: this._isConnectingSerial,
      disconnecting: this._isDisconnectingSerial,
      baudRate: this._baudRate,
      error: this._serialError,
      iframeBlocked: this._isIframeBlocked,
    };
  }

  getAutoConnectState(): AutoConnectStateInfo {
    return {
      status: this._status.autoConnectStatus,
      mac: this._status.savedMac,
      addrType: this._status.savedAddrType,
      name: this._status.savedName,
      error: this._status.autoConnectError || undefined,
    };
  }

  // ---- 事件订阅 API ----

  on<K extends keyof Esp32BleBridgeEventMap>(
    event: K,
    listener: (payload: Esp32BleBridgeEventMap[K]) => void
  ): () => void {
    let set = this.listeners[event] as Set<(payload: Esp32BleBridgeEventMap[K]) => void> | undefined;
    if (!set) {
      set = new Set();
      this.listeners[event] = set as never;
    }
    set.add(listener);
    return () => this.off(event, listener);
  }

  off<K extends keyof Esp32BleBridgeEventMap>(
    event: K,
    listener: (payload: Esp32BleBridgeEventMap[K]) => void
  ): void {
    const set = this.listeners[event] as Set<(payload: Esp32BleBridgeEventMap[K]) => void> | undefined;
    set?.delete(listener);
  }

  /** 订阅任意状态变更（适合 React / Vue 响应式同步） */
  subscribe(listener: () => void): () => void {
    this.anyListeners.add(listener);
    return () => {
      this.anyListeners.delete(listener);
    };
  }

  private emit<K extends keyof Esp32BleBridgeEventMap>(event: K, payload: Esp32BleBridgeEventMap[K]): void {
    const set = this.listeners[event] as Set<(payload: Esp32BleBridgeEventMap[K]) => void> | undefined;
    if (set) {
      for (const fn of set) {
        try {
          fn(payload);
        } catch {
          // 防止外部回调异常中断读循环
        }
      }
    }
  }

  private notifyAny(): void {
    for (const fn of this.anyListeners) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
  }

  // ---- 内部日志与批量刷新 ----

  private flushPendingUi = (): void => {
    this.flushTimer = null;
    const batchLogs = this.pendingLogs;
    const addRx = this.pendingRxBytes;
    const addTx = this.pendingTxBytes;
    let changed = false;

    if (batchLogs.length > 0) {
      this.pendingLogs = [];
      const combined = [...this._logs, ...batchLogs];
      this._logs = combined.length > this.maxLogs ? combined.slice(combined.length - this.maxLogs) : combined;
      this.emit('logs', this._logs);
      changed = true;
    }

    if (addRx > 0 || addTx > 0) {
      this.pendingRxBytes = 0;
      this.pendingTxBytes = 0;
      this._status = {
        ...this._status,
        rxBytes: this._status.rxBytes + addRx,
        txBytes: this._status.txBytes + addTx,
      };
      this.emit('state', this._status);
      changed = true;
    }

    if (changed) {
      this.notifyAny();
    }
  };

  private scheduleFlush(): void {
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(this.flushPendingUi, this.uiFlushIntervalMs);
    }
  }

  private appendLog(
    direction: LogDirection,
    summary: string,
    extra?: { hex?: string; text?: string; length?: number; charUuid?: string }
  ): void {
    const entry: LogEntry = {
      id: this.logIdSeq++,
      timestamp: formatTimestamp(),
      direction,
      summary,
      ...extra,
    };
    this.emit('log', entry);
    this.pendingLogs.push(entry);
    if (this.pendingLogs.length > this.maxLogs) {
      this.pendingLogs = this.pendingLogs.slice(-this.maxLogs);
    }
    this.scheduleFlush();
  }

  private updateStatus(updater: (prev: BridgeStatus) => BridgeStatus): void {
    this._status = updater(this._status);
    this.emit('state', this._status);
    this.notifyAny();
  }

  private emitSerialState(): void {
    this.emit('serialState', this.getSerialState());
    this.notifyAny();
  }

  private updateReloadGuard(active: boolean): void {
    if (typeof window === 'undefined') return;
    if (active) {
      if (this.preventReloadWhenConnected && !this.beforeUnloadHandler) {
        this.beforeUnloadHandler = (e: BeforeUnloadEvent) => {
          e.preventDefault();
          e.returnValue = '';
        };
        window.addEventListener('beforeunload', this.beforeUnloadHandler);
      }
      if (!this.pageHideHandler) {
        this.pageHideHandler = () => {
          if (
            this._serialConnected &&
            this.port?.writable &&
            !this.rawModeActive &&
            (this._status.bleState === 'CONNECTED' ||
              this._status.bleState === 'CONNECTING' ||
              this._status.autoConnectStatus === 'connecting')
          ) {
            try {
              const writer = this.port.writable.getWriter();
              void writer.write(this.textEncoder.encode('DISCONNECT\n')).finally(() => {
                try {
                  writer.releaseLock();
                } catch {
                  // ignore
                }
              });
            } catch {
              // ignore on page unload
            }
          }
        };
        window.addEventListener('pagehide', this.pageHideHandler);
      }
    } else {
      if (this.beforeUnloadHandler) {
        window.removeEventListener('beforeunload', this.beforeUnloadHandler);
        this.beforeUnloadHandler = null;
      }
      if (this.pageHideHandler) {
        window.removeEventListener('pagehide', this.pageHideHandler);
        this.pageHideHandler = null;
      }
    }
  }

  private clearSerialAutoConnectFallback(): void {
    if (this.serialAutoConnectFallbackTimer !== null) {
      clearTimeout(this.serialAutoConnectFallbackTimer);
      this.serialAutoConnectFallbackTimer = null;
    }
  }

  private scheduleSerialAutoConnectFallback(
    savedMac: string,
    bleState: BleState,
    autoConnectStatus: AutoConnectStatus
  ): void {
    if (!this.pendingSerialAutoConnect) return;
    if (!savedMac || bleState !== 'IDLE' || autoConnectStatus !== 'idle') {
      this.pendingSerialAutoConnect = false;
      this.clearSerialAutoConnectFallback();
      return;
    }
    this.clearSerialAutoConnectFallback();
    this.serialAutoConnectFallbackTimer = setTimeout(() => {
      this.serialAutoConnectFallbackTimer = null;
      if (!this.pendingSerialAutoConnect) return;
      this.pendingSerialAutoConnect = false;
      if (
        this._serialConnected &&
        this._status.savedMac &&
        this._status.bleState === 'IDLE' &&
        this._status.autoConnectStatus === 'idle'
      ) {
        void this.connectSavedDevice();
      }
    }, 260);
  }

  // ---- 串口生命周期 ----

  setBaudRate(baudRate: number): void {
    if (this._serialConnected) return;
    this._baudRate = baudRate;
    this.emitSerialState();
  }

  async connectSerial(selectedBaud?: number): Promise<boolean> {
    if (this.disconnectPromise) {
      await this.disconnectPromise;
    }
    if (this._isConnectingSerial || this._serialConnected) {
      return this._serialConnected;
    }

    const api = getWebSerialApi();
    if (!api) {
      this._serialError = '当前浏览器不支持 Web Serial API，请使用桌面版 Chrome 或 Edge（89+）。';
      this.emitSerialState();
      return false;
    }

    this._serialError = '';
    this._isIframeBlocked = false;
    this._isConnectingSerial = true;
    this.clearScanDevices();
    this.emitSerialState();

    try {
      const port = await api.requestPort();
      const rate = selectedBaud ?? this._baudRate;
      if (selectedBaud !== undefined) {
        this._baudRate = selectedBaud;
      }
      await port.open({ baudRate: rate, dataBits: 8, stopBits: 1, parity: 'none' });

      // 保持 DTR 拉高且不触发 RTS 复位
      if (port.setSignals) {
        try {
          await port.setSignals({ dataTerminalReady: true, requestToSend: false });
        } catch {
          // 部分 USB-UART 转换芯片忽略 setSignals
        }
      }

      this.port = port;
      this.lineBuffer = '';
      this._acceptScanResults = false;
      this._scanDevices = [];
      this._gattServices = [];
      this._status = createInitialStatus();
      this._serialConnected = true;
      this._isConnectingSerial = false;
      this.hasCheckedInitialSerialStatus = false;
      this.pendingSerialAutoConnect = true;
      this.clearSerialAutoConnectFallback();
      this.updateReloadGuard(true);
      this.emit('state', this._status);
      this.emit('gatt', this._gattServices);
      this.emitSerialState();
      this.appendLog('SYS', `已打开串口 (${rate} bps, 8N1)`);

      const onDisconnect: EventListener = () => {
        void this.disconnectSerial('USB 串口设备已拔出或断开');
      };
      this.portDisconnectHandler = onDisconnect;
      port.addEventListener?.('disconnect', onDisconnect);

      void this.startReadLoop(port);

      if (this.serialStatusTimer !== null) {
        clearTimeout(this.serialStatusTimer);
        this.serialStatusTimer = null;
      }
      if (this.autoStatusOnConnect) {
        this.serialStatusTimer = setTimeout(() => {
          this.serialStatusTimer = null;
          if (this._serialConnected) {
            void this.sendCommand('AUTO_RECONN 0', true);
            void this.sendCommand('STATUS', true);
          }
        }, 180);
      }

      return true;
    } catch (err) {
      const e = err as { name?: string; message?: string };
      if (e?.name === 'NotFoundError') {
        // 用户取消选择串口对话框
      } else if (e?.name === 'SecurityError' || (e?.message && e.message.toLowerCase().includes('permissions policy'))) {
        this._isIframeBlocked = true;
        this._serialError = '当前预览容器限制了 Web Serial 权限，请点击右上角或下方链接在新标签页中打开本工具以授权串口访问。';
      } else {
        this._serialError = `无法打开串口: ${e?.message ?? String(err)}`;
      }
      this._isConnectingSerial = false;
      this.emitSerialState();
      return false;
    }
  }

  private waitForBleDisconnectDuringSerialTeardown(timeoutMs: number): {
    promise: Promise<boolean>;
    cancel: () => void;
  } {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let unsubDisc: (() => void) | null = null;
    let unsubState: (() => void) | null = null;
    let unsubRaw: (() => void) | null = null;
    let resolveFn: (confirmed: boolean) => void = () => {};

    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      unsubDisc?.();
      unsubState?.();
      unsubRaw?.();
      unsubDisc = null;
      unsubState = null;
      unsubRaw = null;
    };

    const finish = (confirmed: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolveFn(confirmed);
    };

    const promise = new Promise<boolean>((resolve) => {
      resolveFn = resolve;
      unsubDisc = this.on('disconnected', () => {
        finish(true);
      });
      unsubState = this.on('state', (s) => {
        if (s.bleState === 'IDLE') {
          finish(false);
        }
      });
      unsubRaw = this.on('rawEvent', (obj) => {
        if (
          obj?.evt === 'error' &&
          (this._status.bleState === 'CONNECTING' || this._status.autoConnectStatus === 'connecting')
        ) {
          finish(false);
        }
      });
      timer = setTimeout(() => {
        finish(false);
      }, timeoutMs);
    });

    return {
      promise,
      cancel: () => finish(false),
    };
  }

  async disconnectSerial(reason = '已主动关闭串口连接'): Promise<void> {
    if (this.disconnectPromise) {
      return this.disconnectPromise;
    }

    const run = async () => {
      const wasBleActive =
        this._status.bleState === 'CONNECTED' ||
        this._status.bleState === 'CONNECTING' ||
        this._status.autoConnectStatus === 'connecting';
      let bleDisconnectedDuringTeardown = false;

      if (this._serialConnected) {
        this._isDisconnectingSerial = true;
        this.emitSerialState();
      }

      this._acceptScanResults = false;
      this.pendingSerialAutoConnect = false;
      this.clearSerialAutoConnectFallback();
      if (this.serialStatusTimer !== null) {
        clearTimeout(this.serialStatusTimer);
        this.serialStatusTimer = null;
      }

      try {
        // 主动断开串口前，先立即终止扫描并向固件发送 DISCONNECT，等待蓝牙断开确认，
        // 避免固件 2.5 秒串口断开防抖期间重连串口导致旧蓝牙连接残留
        if (
          this._serialConnected &&
          this.port?.writable &&
          reason !== 'USB 串口设备已拔出或断开'
        ) {
          if (this._status.bleState === 'SCANNING') {
            try {
              await this.writeRawBytesInternal(this.textEncoder.encode('SCAN_STOP\n'));
            } catch {
              // ignore write error on disconnect
            }
          }

          if (wasBleActive) {
            if (this.rawModeActive) {
              try {
                await new Promise((r) => setTimeout(r, 250));
                await this.writeRawBytesInternal(this.textEncoder.encode('+++'));
                await new Promise<void>((resolve) => {
                  const t = setTimeout(resolve, 300);
                  const unsub = this.on('state', (s) => {
                    if (!s.rawMode) {
                      clearTimeout(t);
                      unsub();
                      resolve();
                    }
                  });
                });
              } catch {
                // ignore raw mode exit failure on disconnect
              }
            }

            const waiter = this.waitForBleDisconnectDuringSerialTeardown(500);
            try {
              await this.writeRawBytesInternal(this.textEncoder.encode('DISCONNECT\n'));
              bleDisconnectedDuringTeardown = await waiter.promise;
            } catch {
              waiter.cancel();
            }
          }
        }

        this.readingActive = false;
        this.rawModeActive = false;
        this.updateReloadGuard(false);

        if (this.flushTimer !== null) {
          clearTimeout(this.flushTimer);
          this.flushTimer = null;
        }
        this.pendingLogs = [];
        this.pendingRxBytes = 0;
        this.pendingTxBytes = 0;

        if (this.reader) {
          try {
            await this.reader.cancel();
          } catch {
            // ignore cancel error
          }
          try {
            this.reader.releaseLock();
          } catch {
            // ignore
          }
          this.reader = null;
        }

        if (this.port) {
          if (this.portDisconnectHandler) {
            this.port.removeEventListener?.('disconnect', this.portDisconnectHandler);
            this.portDisconnectHandler = null;
          }
          try {
            await this.port.setSignals?.({ dataTerminalReady: false, requestToSend: false });
          } catch {
            // ignore signal error
          }
          try {
            await this.port.close();
          } catch {
            // ignore close error
          }
          this.port = null;
        }
      } finally {
        this.lineBuffer = '';
        this._serialConnected = false;
        this._isConnectingSerial = false;
        this._isDisconnectingSerial = false;
        this.hasCheckedInitialSerialStatus = false;
        this._status = createInitialStatus();
        this._scanDevices = [];
        this._gattServices = [];

        this.emit('state', this._status);
        this.emit('gatt', this._gattServices);
        if (wasBleActive && !bleDisconnectedDuringTeardown) {
          this.emit('disconnected', { reason: undefined, reconnecting: false });
        }
        this.emitSerialState();

        if (reason) {
          this.appendLog('SYS', reason);
        }
      }
    };

    const p = run().finally(() => {
      if (this.disconnectPromise === p) {
        this.disconnectPromise = null;
      }
    });
    this.disconnectPromise = p;
    return p;
  }

  async destroy(): Promise<void> {
    await this.disconnectSerial('');
    this.anyListeners.clear();
    this.listeners = {};
  }

  // ---- 串口读写内部实现 ----

  private async writeRawBytesInternal(data: Uint8Array): Promise<void> {
    const port = this.port;
    if (!port || !port.writable) {
      throw new Error('串口未打开或不可写');
    }
    const run = async () => {
      if (!port.writable) return;
      const writer = port.writable.getWriter();
      try {
        await writer.write(data);
      } finally {
        writer.releaseLock();
      }
    };
    const next = this.writeChain.then(run, run);
    this.writeChain = next;
    return next;
  }

  private async startReadLoop(port: SerialPortLike): Promise<void> {
    this.readingActive = true;
    while (this.readingActive && port.readable) {
      const reader = port.readable.getReader();
      this.reader = reader;
      try {
        while (this.readingActive) {
          const { value, done } = await reader.read();
          if (done) break;
          if (!value || value.length === 0) continue;

          if (this.rawModeActive) {
            const maybeText = this.textDecoder.decode(value, { stream: false });
            if (maybeText.includes('{"evt":"raw_mode","enabled":false}')) {
              this.rawModeActive = false;
              this.updateStatus((prev) => ({ ...prev, rawMode: false }));
              this.appendLog('EVT', '已退出 RAW 透传模式，恢复指令模式');
              continue;
            }
            const hex = bytesToHex(value, true);
            const hexCompact = bytesToHex(value, false);
            const text = bytesToPrintableText(value);
            this.pendingRxBytes += value.length;
            this.emit('data', {
              bytes: value,
              hex,
              hexCompact,
              text,
              length: value.length,
              charUuid: this._status.boundRx,
              rawMode: true,
              timestamp: formatTimestamp(),
            });
            this.appendLog('RX_BLE', `RAW 收到 (${value.length} B)`, {
              hex,
              text,
              length: value.length,
            });
          } else {
            const chunk = this.textDecoder.decode(value, { stream: true });
            this.lineBuffer += chunk;
            const lines = this.lineBuffer.split(/\r?\n/);
            this.lineBuffer = lines.pop() ?? '';
            for (const line of lines) {
              this.handleParsedEvent(line);
            }
          }
        }
      } catch (err) {
        if (this.readingActive) {
          const msg = err instanceof Error ? err.message : String(err);
          this.appendLog('ERR', `串口读取中断: ${msg}`);
          this.emit('error', { code: 'SERIAL_READ_ERR', message: msg });
        }
      } finally {
        try {
          reader.releaseLock();
        } catch {
          // ignore
        }
        this.reader = null;
      }
    }
  }

  private handleParsedEvent(rawLine: string): void {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith('{')) {
      this.appendLog('SYS', trimmed);
      return;
    }

    let obj: Record<string, unknown>;
    try {
      obj = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      this.appendLog('SYS', trimmed);
      return;
    }

    this.emit('rawEvent', obj);

    const evt = String(obj.evt ?? '');
    switch (evt) {
      case 'boot': {
        this.hasCheckedInitialSerialStatus = true;
        const fw = String(obj.fw ?? '1.0.0');
        const savedMac = String(obj.saved_mac ?? '').toLowerCase();
        const savedAddrType = Number(obj.saved_addr_type ?? 0);
        const savedName = String(obj.saved_name ?? '');
        const autoConnectStatus = normalizeAutoConnectStatus(obj.auto_connect_status);
        this._acceptScanResults = false;
        this._scanDevices = [];
        this.updateStatus((prev) => ({
          ...prev,
          fwVersion: fw,
          savedMac,
          savedAddrType,
          savedName,
          autoConnectStatus,
          autoConnectError: '',
          bleState: 'IDLE',
          autoReconn: false,
        }));
        void this.sendCommand('AUTO_RECONN 0', true);
        this.appendLog(
          'EVT',
          `ESP32-C3 固件就绪 (v${fw})${savedMac ? ` · 已记住蓝牙 ${savedMac} (Public)` : ''}`
        );
        this.scheduleSerialAutoConnectFallback(savedMac, 'IDLE', autoConnectStatus);
        break;
      }
      case 'pong': {
        const fw = String(obj.fw ?? '1.0.0');
        const bleState = String(obj.ble_state ?? 'IDLE') as BleState;
        this.updateStatus((prev) => ({ ...prev, fwVersion: fw, bleState }));
        this.appendLog('EVT', `心跳响应 PONG · 固件 v${fw} · BLE 状态 ${bleState}`);
        break;
      }
      case 'status': {
        const isInitialStatus = !this.hasCheckedInitialSerialStatus;
        this.hasCheckedInitialSerialStatus = true;
        const rawMode = Boolean(obj.raw_mode);
        const savedMac = String(obj.saved_mac ?? '').toLowerCase();
        const savedAddrType = Number(obj.saved_addr_type ?? 0);
        const savedName = String(obj.saved_name ?? '');
        const autoConnectStatus = normalizeAutoConnectStatus(obj.auto_connect_status);
        const autoConnectError = String(obj.auto_connect_error ?? '');
        const firmwareAutoReconn = obj.auto_reconn !== undefined ? Boolean(obj.auto_reconn) : false;
        const nextBleState = String(obj.ble_state ?? 'IDLE') as BleState;
        const connectedAddr = String(obj.addr ?? '');
        this.rawModeActive = rawMode;
        if (firmwareAutoReconn) {
          void this.sendCommand('AUTO_RECONN 0', true);
        }
        if (nextBleState === 'SCANNING' && !this._acceptScanResults) {
          this._scanDevices = [];
          void this.sendCommand('SCAN_STOP', true);
        } else if (nextBleState !== 'SCANNING') {
          this._acceptScanResults = false;
        }
        this.updateStatus((prev) => ({
          fwVersion: String(obj.fw ?? ''),
          bleState: nextBleState,
          connectingAddr: nextBleState === 'CONNECTING' ? prev.connectingAddr : '',
          connectedAddr,
          connectedName: String(obj.name ?? ''),
          connectedAddrType: 0,
          mtu: Number(obj.mtu ?? 23),
          boundSvc: String(obj.svc ?? ''),
          boundTx: String(obj.tx ?? ''),
          boundRx: String(obj.rx ?? ''),
          writeMode: String(obj.write_mode ?? 'auto') as WriteMode,
          rawMode,
          txBytes: Number(obj.tx_bytes ?? 0),
          rxBytes: Number(obj.rx_bytes ?? 0),
          savedMac,
          savedAddrType,
          savedName,
          autoConnectStatus,
          autoConnectError,
          autoDisc: obj.auto_disc !== undefined ? Boolean(obj.auto_disc) : true,
          autoReconn: false,
        }));
        if (savedMac) {
          this.emit('autoConnectState', {
            status: autoConnectStatus,
            mac: savedMac,
            addrType: savedAddrType,
            name: savedName,
            error: autoConnectError || undefined,
          });
        }
        this.appendLog('EVT', `同步状态: BLE=${String(obj.ble_state)} · MTU=${String(obj.mtu)}`);

        // 若刚重连串口且固件因 2.5s 防抖仍保留着未记住设备的残留连接，立即主动断开清理
        if (
          isInitialStatus &&
          !savedMac &&
          (nextBleState === 'CONNECTED' || nextBleState === 'CONNECTING')
        ) {
          this.pendingSerialAutoConnect = false;
          this.clearSerialAutoConnectFallback();
          void this.disconnectBle();
        } else {
          this.scheduleSerialAutoConnectFallback(savedMac, nextBleState, autoConnectStatus);
        }
        break;
      }
      case 'auto_connect': {
        this.pendingSerialAutoConnect = false;
        this.clearSerialAutoConnectFallback();
        const acStatus = normalizeAutoConnectStatus(obj.status);
        const mac = String(obj.mac ?? this._status.savedMac).toLowerCase();
        const addrType = Number(obj.addr_type ?? this._status.savedAddrType);
        const name = String(obj.name ?? this._status.savedName);
        const code = obj.code ? String(obj.code) : undefined;
        const msg = obj.msg ? String(obj.msg) : '';

        this.updateStatus((prev) => ({
          ...prev,
          savedMac: mac || prev.savedMac,
          savedAddrType: addrType,
          savedName: name || prev.savedName,
          autoConnectStatus: acStatus,
          autoConnectError: acStatus === 'failed' ? msg || '自动连接失败' : '',
        }));

        const info: AutoConnectStateInfo = {
          status: acStatus,
          mac: mac || this._status.savedMac,
          addrType,
          name: name || this._status.savedName,
          code,
          error: acStatus === 'failed' ? msg || '自动连接失败' : undefined,
        };
        this.emit('autoConnectState', info);

        if (acStatus === 'connecting') {
          this.appendLog('EVT', `正在自动连接已记住蓝牙设备 ${name ? `${name} (${mac})` : mac} [Public]...`);
        } else if (acStatus === 'connected') {
          this.appendLog('EVT', `自动连接成功: ${name ? `${name} (${mac})` : mac}`);
        } else if (acStatus === 'failed') {
          this.appendLog('ERR', `自动连接失败 (${mac}): ${msg || '目标设备无响应或未开机'}`);
        }
        break;
      }
      case 'scan_started': {
        const duration = Number(obj.duration ?? 6);
        this._acceptScanResults = true;
        this._scanDevices = [];
        this.updateStatus((prev) => ({ ...prev, bleState: 'SCANNING', connectingAddr: '' }));
        this.emit('scanStarted', { duration });
        this.appendLog('EVT', `开始扫描附近 BLE 设备（时长 ${duration}s）`);
        break;
      }
      case 'scan_result': {
        if (!this._acceptScanResults) break;
        const addr = String(obj.addr ?? '').toLowerCase();
        if (!addr) break;
        const addrType = Number(obj.addr_type ?? 0);
        const name = String(obj.name ?? '');
        const rssi = Number(obj.rssi ?? -99);
        const uuids = Array.isArray(obj.uuids)
          ? obj.uuids.map((u) => String(u).trim()).filter(Boolean)
          : String(obj.uuids ?? '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
        const mfg = String(obj.mfg ?? '');

        const prev = this._scanDevices;
        const idx = prev.findIndex((d) => d.addr === addr);
        const prevUuids = idx >= 0 ? prev[idx].uuids : [];
        const mergedUuids = Array.from(new Set([...prevUuids, ...uuids]));
        const updated: BleScanDevice = {
          addr,
          addrType,
          name: name || (idx >= 0 ? prev[idx].name : ''),
          rssi,
          uuids: mergedUuids,
          mfg: mfg || (idx >= 0 ? prev[idx].mfg : ''),
          lastSeen: Date.now(),
        };
        const next = idx >= 0 ? prev.map((item, i) => (i === idx ? updated : item)) : [...prev, updated];
        next.sort((a, b) => b.rssi - a.rssi);
        this._scanDevices = next;
        this.emit('scanResult', { device: updated, devices: next });
        this.notifyAny();
        break;
      }
      case 'scan_done': {
        const wasExpecting = this._acceptScanResults;
        this._acceptScanResults = false;
        if (!wasExpecting) {
          this._scanDevices = [];
        }
        const count = wasExpecting ? Number(obj.count ?? 0) : 0;
        this.updateStatus((prev) => ({
          ...prev,
          bleState: prev.bleState === 'SCANNING' ? 'IDLE' : prev.bleState,
        }));
        this.emit('scanDone', { count, devices: this._scanDevices });
        this.appendLog('EVT', `扫描结束，共发现 ${count} 台 BLE 设备`);
        break;
      }
      case 'connecting': {
        this.pendingSerialAutoConnect = false;
        this.clearSerialAutoConnectFallback();
        const addr = String(obj.addr ?? '');
        const isAuto = Boolean(obj.auto);
        this.updateStatus((prev) => ({
          ...prev,
          bleState: 'CONNECTING',
          connectingAddr: addr ? addr.toLowerCase() : prev.connectingAddr,
        }));
        this.emit('connecting', { addr, auto: isAuto });
        this.appendLog('EVT', `正在连接 BLE 设备 ${addr}...`);
        break;
      }
      case 'connected': {
        this.pendingSerialAutoConnect = false;
        this.clearSerialAutoConnectFallback();
        const addr = String(obj.addr ?? '');
        const name = String(obj.name ?? '');
        const mtu = Number(obj.mtu ?? 23);
        const addrType = Number(obj.addr_type ?? 0);
        const wasAutoConnectingToSaved =
          this._status.autoConnectStatus === 'connecting' &&
          Boolean(this._status.savedMac) &&
          this._status.savedMac === addr.toLowerCase();
        this._gattServices = [];
        this.emit('gatt', []);
        this.updateStatus((prev) => ({
          ...prev,
          bleState: 'CONNECTED',
          connectingAddr: '',
          connectedAddr: addr,
          connectedName: name,
          connectedAddrType: addrType,
          mtu,
          txBytes: 0,
          rxBytes: 0,
          autoConnectStatus: wasAutoConnectingToSaved ? 'connected' : prev.autoConnectStatus,
          autoConnectError: wasAutoConnectingToSaved ? '' : prev.autoConnectError,
        }));
        if (wasAutoConnectingToSaved) {
          this.emit('autoConnectState', {
            status: 'connected',
            mac: this._status.savedMac,
            addrType: this._status.savedAddrType,
            name: name || this._status.savedName,
          });
        }
        this.emit('connected', { addr, name, addrType, mtu });
        this.appendLog('EVT', `已连接 ${name || addr} (${addrType === 1 ? 'Random' : 'Public'}) · 协商 MTU=${mtu}`);
        break;
      }
      case 'gatt': {
        const services = Array.isArray(obj.services) ? (obj.services as GattService[]) : [];
        this._gattServices = services;
        this.emit('gatt', services);
        this.notifyAny();
        this.appendLog('EVT', `已发现 ${services.length} 个 GATT 服务`);
        break;
      }
      case 'ready': {
        const svc = String(obj.svc ?? '');
        const tx = String(obj.tx ?? '');
        const rx = String(obj.rx ?? '');
        const writeMode = String(obj.write_mode ?? 'auto') as WriteMode;
        const subOk = Boolean(obj.sub_ok);
        this.updateStatus((prev) => ({
          ...prev,
          boundSvc: svc,
          boundTx: tx,
          boundRx: rx,
          writeMode,
        }));
        this.emit('ready', { svc, tx, rx, writeMode, subOk });
        this.appendLog(
          subOk ? 'EVT' : 'ERR',
          `通道绑定完成 · TX=${tx || '未找到'} · RX=${rx || '未找到'} · 订阅${subOk ? '成功' : '失败'}`
        );
        break;
      }
      case 'ble_rx': {
        const hexRaw = String(obj.hex ?? '');
        const bytes = hexToBytes(hexRaw);
        const spaced = formatHexSpaced(hexRaw);
        const text = bytesToPrintableText(bytes);
        const len = Number(obj.len ?? bytes.length);
        const charUuid = String(obj.char ?? '');
        this.pendingRxBytes += len;
        this.emit('data', {
          bytes,
          hex: spaced,
          hexCompact: hexRaw.toUpperCase(),
          text,
          length: len,
          charUuid,
          rawMode: false,
          timestamp: formatTimestamp(),
        });
        this.appendLog('RX_BLE', `收到蓝牙返回 (${len} B)`, {
          hex: spaced,
          text,
          length: len,
          charUuid,
        });
        break;
      }
      case 'ble_tx_ok': {
        const len = Number(obj.len ?? 0);
        this.pendingTxBytes += len;
        this.emit('txOk', { len });
        this.scheduleFlush();
        break;
      }
      case 'write_mode': {
        const mode = String(obj.mode ?? 'auto') as WriteMode;
        this.updateStatus((prev) => ({ ...prev, writeMode: mode }));
        this.appendLog('EVT', `写入模式已切换为 ${mode}`);
        break;
      }
      case 'raw_mode': {
        const enabled = Boolean(obj.enabled);
        this.rawModeActive = enabled;
        this.updateStatus((prev) => ({ ...prev, rawMode: enabled }));
        this.appendLog('EVT', enabled ? '已进入 RAW 透传模式（发送 +++ 退出）' : '已退出 RAW 透传模式，恢复指令模式');
        break;
      }
      case 'target_saved': {
        const mac = String(obj.mac ?? this._status.connectedAddr).toLowerCase();
        const addrType = Number(obj.addr_type ?? 0);
        const name = String(obj.name ?? '');
        const autoRaw = Boolean(obj.auto_raw);
        this.updateStatus((prev) => ({
          ...prev,
          savedMac: mac,
          savedAddrType: addrType,
          savedName: name,
          autoConnectError: '',
          autoConnectStatus:
            prev.bleState === 'CONNECTED' && prev.connectedAddr.toLowerCase() === mac ? 'connected' : 'idle',
        }));
        this.emit('targetSaved', { mac, addrType, name, autoRaw });
        this.appendLog(
          'EVT',
          `已记住蓝牙设备 ${mac} (${addrType === 1 ? 'Random' : 'Public Address'})，下次连接串口将自动连接`
        );
        break;
      }
      case 'target_cleared': {
        this.pendingSerialAutoConnect = false;
        this.clearSerialAutoConnectFallback();
        this.updateStatus((prev) => ({
          ...prev,
          savedMac: '',
          savedAddrType: 0,
          savedName: '',
          autoConnectStatus: 'idle',
          autoConnectError: '',
        }));
        this.emit('targetCleared', undefined);
        this.appendLog('EVT', '已忘记保存的蓝牙设备，下次连接串口不会自动连接');
        break;
      }
      case 'auto_disc': {
        const enabled = Boolean(obj.enabled);
        this.updateStatus((prev) => ({ ...prev, autoDisc: enabled }));
        this.appendLog('EVT', `串口断开自动断蓝牙: ${enabled ? '已开启' : '已关闭'}`);
        break;
      }
      case 'auto_reconn': {
        const enabled = Boolean(obj.enabled);
        if (enabled) {
          void this.sendCommand('AUTO_RECONN 0', true);
        }
        this.updateStatus((prev) => ({ ...prev, autoReconn: false }));
        this.appendLog('EVT', 'BLE 断线自动重连已禁用');
        break;
      }
      case 'disconnected': {
        this.rawModeActive = false;
        this._acceptScanResults = false;
        this._scanDevices = [];
        this._gattServices = [];
        this.emit('gatt', []);
        const firmwareReconnecting = Boolean(obj.reconnecting);
        const reasonNum = obj.reason !== undefined ? Number(obj.reason) : undefined;
        if (firmwareReconnecting) {
          void this.sendCommand('AUTO_RECONN 0', true);
        }
        this.updateStatus((prev) => ({
          ...prev,
          bleState: 'IDLE',
          connectingAddr: '',
          connectedAddr: '',
          connectedName: '',
          boundSvc: '',
          boundTx: '',
          boundRx: '',
          rawMode: false,
          autoReconn: false,
          autoConnectStatus: prev.autoConnectStatus === 'connected' ? 'idle' : prev.autoConnectStatus,
        }));
        this.emit('disconnected', { reason: reasonNum, reconnecting: false });
        this.appendLog('EVT', `BLE 连接已断开${formatDisconnectReason(reasonNum)}`);
        break;
      }
      case 'error': {
        const code = String(obj.code ?? 'ERR');
        const message = String(obj.msg ?? '未知错误');
        if (this._status.bleState === 'CONNECTING') {
          this.updateStatus((prev) => ({
            ...prev,
            bleState: 'IDLE',
            connectingAddr: '',
            connectedAddr: '',
            connectedName: '',
          }));
        }
        if (!this._isDisconnectingSerial) {
          this.emit('error', { code, message });
        }
        this.appendLog('ERR', `[${code}] ${message}`);
        break;
      }
      default: {
        this.appendLog('EVT', trimmed);
        break;
      }
    }
  }

  // ---- 业务控制指令 API ----

  async sendCommand(cmd: string, silent = false): Promise<void> {
    try {
      const payload = this.textEncoder.encode(cmd + '\n');
      await this.writeRawBytesInternal(payload);
      if (!silent) {
        this.appendLog('CMD', cmd);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (this._status.bleState === 'CONNECTING') {
        this.updateStatus((prev) => ({
          ...prev,
          bleState: 'IDLE',
          connectingAddr: '',
        }));
      }
      this.appendLog('ERR', `串口发送失败: ${msg}`);
      if (!this._isDisconnectingSerial) {
        this.emit('error', { code: 'SERIAL_WRITE_ERR', message: msg });
      }
    }
  }

  ping(): Promise<void> {
    return this.sendCommand('PING');
  }

  refreshStatus(): Promise<void> {
    return this.sendCommand('STATUS');
  }

  startScan(durationSec = 8): Promise<void> {
    this.pendingSerialAutoConnect = false;
    this.clearSerialAutoConnectFallback();
    this._acceptScanResults = true;
    this._scanDevices = [];
    this.notifyAny();
    return this.sendCommand(`SCAN ${durationSec}`);
  }

  stopScan(): Promise<void> {
    this._acceptScanResults = false;
    return this.sendCommand('SCAN_STOP');
  }

  /** 启动扫描并异步等待扫描完成后直接返回发现的设备列表 */
  scanAndWait(durationSec = 8): Promise<BleScanDevice[]> {
    return new Promise((resolve, reject) => {
      if (!this._serialConnected) {
        reject(new Error('串口未连接'));
        return;
      }
      const timeoutMs = Math.max(2, durationSec + 3) * 1000;
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        unsubDone();
        unsubErr();
      };

      const unsubDone = this.on('scanDone', ({ devices }) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(devices);
      });

      const unsubErr = this.on('error', ({ code, message }) => {
        if (settled || code !== 'BUSY') return;
        settled = true;
        cleanup();
        reject(new Error(message));
      });

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(this._scanDevices);
      }, timeoutMs);

      void this.startScan(durationSec);
    });
  }

  async connectBle(macOrName: string, addrType?: number): Promise<void> {
    if (!this._serialConnected) {
      this.emit('error', { code: 'SERIAL_NOT_CONNECTED', message: '串口未连接，请先连接 ESP32-C3 串口' });
      return;
    }
    this.pendingSerialAutoConnect = false;
    this.clearSerialAutoConnectFallback();
    const wasScanning = this._status.bleState === 'SCANNING';
    this.updateStatus((prev) => ({
      ...prev,
      bleState: 'CONNECTING',
      connectingAddr: macOrName.toLowerCase(),
      autoConnectStatus: prev.autoConnectStatus === 'connecting' ? 'idle' : prev.autoConnectStatus,
    }));
    if (wasScanning) {
      await this.stopScan();
      await new Promise((r) => setTimeout(r, 60));
    }
    const cmd = addrType === 0 || addrType === 1 ? `CONNECT ${macOrName} ${addrType}` : `CONNECT ${macOrName}`;
    return this.sendCommand(cmd);
  }

  /** 连接指定蓝牙设备并等待 GATT 通道绑定就绪（适合业务代码直接 await 连接） */
  connectBleAndWait(macOrName: string, addrType?: number, timeoutMs = 15000): Promise<BridgeStatus> {
    return new Promise((resolve, reject) => {
      if (!this._serialConnected) {
        reject(new Error('串口未连接'));
        return;
      }
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        unsubReady();
        unsubErr();
      };

      const unsubReady = this.on('ready', () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(this._status);
      });

      const unsubErr = this.on('error', ({ code, message }) => {
        if (settled) return;
        if (code === 'CONN_FAIL' || code === 'NOT_FOUND') {
          settled = true;
          cleanup();
          reject(new Error(`[${code}] ${message}`));
        }
      });

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('BLE 连接超时'));
      }, timeoutMs);

      void this.connectBle(macOrName, addrType);
    });
  }

  /**
   * 记住蓝牙设备的 Public Address（默认 addrType = 0），写入 ESP32-C3 NVS。
   * 下次打开串口后 ESP32-C3 将自动直接连接该地址，无需扫描选择。
   * 若不传 mac，默认使用当前已连接的蓝牙设备地址。
   */
  async rememberDevice(mac?: string, addrType = 0, name?: string, autoRaw = false): Promise<void> {
    const targetMac = (mac ?? this._status.connectedAddr).trim().toLowerCase();
    if (!targetMac) {
      this.emit('error', { code: 'BAD_ARG', message: '请先连接蓝牙设备或传入有效的 MAC 地址' });
      return;
    }
    const targetName = (name ?? (targetMac === this._status.connectedAddr.toLowerCase() ? this._status.connectedName : '')).trim();
    const safeType = addrType === 1 ? 1 : 0;
    const rawFlag = autoRaw ? 1 : 0;
    const cmd = targetName
      ? `SAVE_TARGET ${targetMac} ${safeType} ${rawFlag} ${targetName}`
      : `SAVE_TARGET ${targetMac} ${safeType} ${rawFlag}`;
    await this.sendCommand(cmd);
  }

  /** 忘记 ESP32-C3 已记录的蓝牙设备，清除 NVS 后下次连串口不再自动连接 */
  forgetDevice(): Promise<void> {
    this.pendingSerialAutoConnect = false;
    this.clearSerialAutoConnectFallback();
    return this.sendCommand('FORGET_TARGET');
  }

  /** 直接连接 ESP32-C3 已记住的 Public Address 蓝牙设备（无需扫描） */
  connectSavedDevice(): Promise<void> {
    if (!this._serialConnected) {
      this.emit('error', { code: 'SERIAL_NOT_CONNECTED', message: '串口未连接，请先连接 ESP32-C3 串口' });
      return Promise.resolve();
    }
    this.pendingSerialAutoConnect = false;
    this.clearSerialAutoConnectFallback();
    this.updateStatus((prev) => ({
      ...prev,
      bleState: 'CONNECTING',
      connectingAddr: prev.savedMac || prev.connectingAddr,
      autoConnectStatus: 'connecting',
      autoConnectError: '',
    }));
    return this.sendCommand('CONNECT_SAVED');
  }

  /** 直接连接已记住的蓝牙设备并等待就绪（或返回失败原因） */
  connectSavedDeviceAndWait(timeoutMs = 15000): Promise<BridgeStatus> {
    return new Promise((resolve, reject) => {
      if (!this._serialConnected) {
        reject(new Error('串口未连接'));
        return;
      }
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        unsubReady();
        unsubAuto();
        unsubErr();
      };

      const unsubReady = this.on('ready', () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(this._status);
      });

      const unsubAuto = this.on('autoConnectState', (info) => {
        if (settled) return;
        if (info.status === 'failed') {
          settled = true;
          cleanup();
          reject(new Error(info.error || '自动连接失败'));
        }
      });

      const unsubErr = this.on('error', ({ code, message }) => {
        if (settled) return;
        if (code === 'CONN_FAIL' || code === 'NOT_FOUND' || code === 'NO_SAVED_TARGET') {
          settled = true;
          cleanup();
          reject(new Error(`[${code}] ${message}`));
        }
      });

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('自动连接已记住设备超时'));
      }, timeoutMs);

      void this.connectSavedDevice();
    });
  }

  disconnectBle(): Promise<void> {
    this._acceptScanResults = false;
    if (this._scanDevices.length > 0) {
      this._scanDevices = [];
      this.notifyAny();
    }
    return this.sendCommand('DISCONNECT');
  }

  setUuid(svc: string, tx: string, rx: string): Promise<void> {
    return this.sendCommand(`SET_UUID ${svc || '*'} ${tx || '*'} ${rx || '*'}`);
  }

  setWriteMode(mode: WriteMode): Promise<void> {
    return this.sendCommand(`SET_WRITE_MODE ${mode}`);
  }

  /** 发送十六进制数据（支持 Uint8Array、字节数组或十六进制字符串如 "AA 55 01"） */
  async sendHex(input: Uint8Array | number[] | string): Promise<void> {
    let bytes: Uint8Array;
    if (typeof input === 'string') {
      const parsed = parseHexInput(input);
      if ('error' in parsed) {
        this.appendLog('ERR', parsed.error);
        this.emit('error', { code: 'BAD_HEX', message: parsed.error });
        return;
      }
      bytes = parsed.bytes;
    } else if (Array.isArray(input)) {
      bytes = new Uint8Array(input);
    } else {
      bytes = input;
    }

    const spaced = bytesToHex(bytes, true);
    const compact = bytesToHex(bytes, false);
    const text = bytesToPrintableText(bytes);

    if (this.rawModeActive) {
      try {
        await this.writeRawBytesInternal(bytes);
        this.updateStatus((prev) => ({ ...prev, txBytes: prev.txBytes + bytes.length }));
        this.appendLog('TX_BLE', `RAW 发送 (${bytes.length} B)`, {
          hex: spaced,
          text,
          length: bytes.length,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.appendLog('ERR', `发送失败: ${msg}`);
      }
      return;
    }

    try {
      const cmd = `SEND_HEX ${compact}\n`;
      await this.writeRawBytesInternal(this.textEncoder.encode(cmd));
      this.appendLog('TX_BLE', `发送至蓝牙 (${bytes.length} B)`, {
        hex: spaced,
        text,
        length: bytes.length,
        charUuid: this._status.boundTx,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.appendLog('ERR', `发送失败: ${msg}`);
    }
  }

  /** 发送原始二进制字节（sendHex 的语义化别名） */
  sendBytes(bytes: Uint8Array): Promise<void> {
    return this.sendHex(bytes);
  }

  async sendText(text: string, lineEnding: LineEnding = ''): Promise<void> {
    const full = text + lineEnding;
    const bytes = this.textEncoder.encode(full);
    const spaced = bytesToHex(bytes, true);

    if (this.rawModeActive) {
      try {
        await this.writeRawBytesInternal(bytes);
        this.updateStatus((prev) => ({ ...prev, txBytes: prev.txBytes + bytes.length }));
        this.appendLog('TX_BLE', `RAW 发送文本 (${bytes.length} B)`, {
          hex: spaced,
          text: full,
          length: bytes.length,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.appendLog('ERR', `发送失败: ${msg}`);
      }
      return;
    }

    // 包含换行符或控制字符时走 SEND_HEX 保证无损透传
    if (lineEnding !== '' || /[\r\n]/.test(full)) {
      const compact = bytesToHex(bytes, false);
      try {
        await this.writeRawBytesInternal(this.textEncoder.encode(`SEND_HEX ${compact}\n`));
        this.appendLog('TX_BLE', `发送文本至蓝牙 (${bytes.length} B)`, {
          hex: spaced,
          text: full,
          length: bytes.length,
          charUuid: this._status.boundTx,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.appendLog('ERR', `发送失败: ${msg}`);
      }
    } else {
      try {
        await this.writeRawBytesInternal(this.textEncoder.encode(`SEND_TEXT ${full}\n`));
        this.appendLog('TX_BLE', `发送文本至蓝牙 (${bytes.length} B)`, {
          hex: spaced,
          text: full,
          length: bytes.length,
          charUuid: this._status.boundTx,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.appendLog('ERR', `发送失败: ${msg}`);
      }
    }
  }

  async setRawMode(enabled: boolean): Promise<void> {
    if (enabled) {
      await this.sendCommand('RAW_MODE 1');
    } else {
      try {
        await new Promise((r) => setTimeout(r, 400));
        await this.writeRawBytesInternal(this.textEncoder.encode('+++'));
        this.appendLog('CMD', '+++ (请求退出 RAW 透传模式)');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.appendLog('ERR', `退出失败: ${msg}`);
      }
    }
  }

  /** @deprecated 推荐使用 rememberDevice(mac, 0, name, autoRaw) */
  saveTarget(mac: string, addrType = 0, autoRaw = false, name = ''): Promise<void> {
    return this.rememberDevice(mac, addrType, name, autoRaw);
  }

  /** @deprecated 推荐使用 forgetDevice() */
  clearTarget(): Promise<void> {
    return this.forgetDevice();
  }

  setAutoDisc(enabled: boolean): Promise<void> {
    return this.sendCommand(`AUTO_DISC ${enabled ? 1 : 0}`);
  }

  setAutoReconn(enabled: boolean): Promise<void> {
    return this.sendCommand(`AUTO_RECONN ${enabled ? 1 : 0}`);
  }

  clearLogs(): void {
    this.pendingLogs = [];
    this._logs = [];
    this.emit('logs', this._logs);
    this.notifyAny();
  }

  exportLogsText(): string {
    return this._logs
      .map((l) => {
        const parts = [`[${l.timestamp}]`, l.direction.padEnd(6, ' '), l.summary];
        if (l.hex) parts.push(`HEX: ${l.hex}`);
        if (l.text) parts.push(`TXT: ${l.text}`);
        return parts.join(' | ');
      })
      .join('\n');
  }
}

export default Esp32BleBridge;
