import {
  Esp32BleBridge,
  BleRxPacket,
  BridgeStatus,
  BleScanDevice,
  GattService,
  LogEntry,
  SerialConnectionState,
  bytesToHex,
} from '../sdk/Esp32BleBridge';

// ---------------------------------------------------------------------------
// ICQbot BLE Protocol Constants
// ---------------------------------------------------------------------------

// 仅用于蓝牙扫描过滤的广播服务 UUID（不用于连接后的 GATT 读写通道绑定）
export const ICQBOT_SCAN_FILTER_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';

// 连接后用于通信的 GATT 服务与特征 UUID
export const ICQBOT_SERVICE_UUID = '0000eee0-0000-1000-8000-00805f9b34fb';
export const ICQBOT_CHAR_UUID = '0000eee1-0000-1000-8000-00805f9b34fb';
export const ICQBOT_SERVICE_SHORT = 'eee0';
export const ICQBOT_CHAR_SHORT = 'eee1';

export const RX_HEADER_BYTE = 0x0b;
export const RX_PACKET_LENGTH = 8;

export const TX_HEADER_BYTE = 0x0a;
export const TX_PADDING_BYTE = 0x20;
export const TX_TAIL_BYTE = 0x0a;
export const TX_PACKET_LENGTH = 20;

export const PORT_TYPE = {
  IDLE: 0x00,
  PHOTOELECTRIC: 0x01,
  TILT: 0x02,
  RESERVED: 0x03,
  VOICE: 0x04,
} as const;

export type MotorDirection = 1 | 2; // 1: 逆时针 (CCW), 2: 顺时针 (CW)
export type MotorAction = 'fwd' | 'rev' | 'stop';
export type RobotMoveDirection = 'forward' | 'backward' | 'left' | 'right';

export interface TiltOptionDef {
  id: string;
  code: number;
  label: string;
  shortLabel: string;
  icon: string;
}

export const TILT_OPTIONS: TiltOptionDef[] = [
  { id: 'option_1', code: 2, label: '向后倾斜 (Tilt Back)', shortLabel: '向后', icon: '/icons/tilt-b.svg' },
  { id: 'option_2', code: 1, label: '向前倾斜 (Tilt Forward)', shortLabel: '向前', icon: '/icons/tilt-f.svg' },
  { id: 'option_3', code: 3, label: '向左倾斜 (Tilt Left)', shortLabel: '向左', icon: '/icons/tilt-l.svg' },
  { id: 'option_4', code: 0, label: '水平 (Level)', shortLabel: '水平', icon: '/icons/tilt-level.svg' },
  { id: 'option_5', code: 4, label: '向右倾斜 (Tilt Right)', shortLabel: '向右', icon: '/icons/tilt-r.svg' },
  { id: 'option_6', code: 9, label: '晃动 (Shake)', shortLabel: '晃动', icon: '/icons/tilt-shak.svg' },
];

export interface PhotoOptionDef {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  port?: 1 | 2;
  match: (port: 1 | 2, value: number) => boolean;
}

export const PHOTO_OPTIONS: PhotoOptionDef[] = [
  {
    id: 'near',
    label: '近距离 / 强反射 (Near)',
    shortLabel: '近',
    icon: '/icons/light-n.svg',
    match: (_port, v) => v === 1 || v >= 170,
  },
  {
    id: 'medium',
    label: '中距离 (Medium)',
    shortLabel: '中',
    icon: '/icons/light-m.svg',
    match: (_port, v) => v >= 80 && v < 170,
  },
  {
    id: 'far',
    label: '远距离 / 无遮挡 (Far)',
    shortLabel: '远',
    icon: '/icons/light-f.svg',
    match: (_port, v) => v === 0 || (v > 1 && v < 80),
  },
  {
    id: 'dark_1',
    label: '端口1 黑线/暗 (Port 1 Dark)',
    shortLabel: 'P1暗',
    icon: '/icons/light-b1.svg',
    port: 1,
    match: (port, v) => port === 1 && (v === 0 || (v > 1 && v < 100)),
  },
  {
    id: 'dark_2',
    label: '端口2 黑线/暗 (Port 2 Dark)',
    shortLabel: 'P2暗',
    icon: '/icons/light-b2.svg',
    port: 2,
    match: (port, v) => port === 2 && (v === 0 || (v > 1 && v < 100)),
  },
  {
    id: 'light_1',
    label: '端口1 白色/亮 (Port 1 Light)',
    shortLabel: 'P1亮',
    icon: '/icons/light-w1.svg',
    port: 1,
    match: (port, v) => port === 1 && (v === 1 || v >= 100),
  },
  {
    id: 'light_2',
    label: '端口2 白色/亮 (Port 2 Light)',
    shortLabel: 'P2亮',
    icon: '/icons/light-w2.svg',
    port: 2,
    match: (port, v) => port === 2 && (v === 1 || v >= 100),
  },
];

export interface VoiceCommandDef {
  code: number;
  hex: string;
  label: string;
  shortLabel: string;
  icon: string;
}

export const VOICE_COMMANDS: VoiceCommandDef[] = [
  { code: 0x1e, hex: '0x1E', label: '向左 (Left)', shortLabel: '向左', icon: '/icons/voice-left.svg' },
  { code: 0x1f, hex: '0x1F', label: '向右 (Right)', shortLabel: '向右', icon: '/icons/voice-right.svg' },
  { code: 0x20, hex: '0x20', label: '向上 (Up)', shortLabel: '向上', icon: '/icons/voice-up.svg' },
  { code: 0x21, hex: '0x21', label: '向下 (Down)', shortLabel: '向下', icon: '/icons/voice-down.svg' },
  { code: 0x24, hex: '0x24', label: '跳跃 (Jump)', shortLabel: '跳跃', icon: '/icons/voice-jump.svg' },
  { code: 0x25, hex: '0x25', label: '回家 (Home)', shortLabel: '回家', icon: '/icons/voice-home.svg' },
  { code: 0x26, hex: '0x26', label: '停止 (Stop)', shortLabel: '停止', icon: '/icons/voice-stop.svg' },
  { code: 0x03, hex: '0x03', label: '左转 (Turn Left)', shortLabel: '左转', icon: '/icons/voice-turn-left.svg' },
  { code: 0x04, hex: '0x04', label: '右转 (Turn Right)', shortLabel: '右转', icon: '/icons/voice-turn-right.svg' },
  { code: 0x31, hex: '0x31', label: '自学习命令词一', shortLabel: '词一', icon: '/icons/voice-word-1.svg' },
  { code: 0x32, hex: '0x32', label: '自学习命令词二', shortLabel: '词二', icon: '/icons/voice-word-2.svg' },
  { code: 0x33, hex: '0x33', label: '自学习命令词三', shortLabel: '词三', icon: '/icons/voice-word-3.svg' },
];

export interface ButtonOptionDef {
  id: string; // e.g. "1:0"
  buttonIndex: 1 | 2;
  state: 0 | 1; // 0: 按下, 1: 松开
  label: string;
  shortLabel: string;
}

export const BUTTON_OPTIONS: ButtonOptionDef[] = [
  { id: '1:0', buttonIndex: 1, state: 0, label: '按键 1 按下 (Key 1 Press)', shortLabel: 'K1按下' },
  { id: '1:1', buttonIndex: 1, state: 1, label: '按键 1 松开 (Key 1 Release)', shortLabel: 'K1松开' },
  { id: '2:0', buttonIndex: 2, state: 0, label: '按键 2 按下 (Key 2 Press)', shortLabel: 'K2按下' },
  { id: '2:1', buttonIndex: 2, state: 1, label: '按键 2 松开 (Key 2 Release)', shortLabel: 'K2松开' },
];

export interface LedColorDef {
  code: number;
  hexCode: string;
  name: string;
  enName: string;
  swatch: string;
  icon: string;
}

export const LED_COLORS: LedColorDef[] = [
  { code: 0x00, hexCode: '0x00', name: '关闭 (黑)', enName: 'Off', swatch: '#1e293b', icon: '/icons/led-black.svg' },
  { code: 0x01, hexCode: '0x01', name: '白色', enName: 'White', swatch: '#ffffff', icon: '/icons/led-white.svg' },
  { code: 0x02, hexCode: '0x02', name: '红色', enName: 'Red', swatch: '#ef4444', icon: '/icons/led-red.svg' },
  { code: 0x03, hexCode: '0x03', name: '橙色', enName: 'Orange', swatch: '#f97316', icon: '/icons/led-orange.svg' },
  { code: 0x04, hexCode: '0x04', name: '黄色', enName: 'Yellow', swatch: '#eab308', icon: '/icons/led-yellow.svg' },
  { code: 0x05, hexCode: '0x05', name: '绿色', enName: 'Green', swatch: '#22c55e', icon: '/icons/led-green.svg' },
  { code: 0x06, hexCode: '0x06', name: '青色', enName: 'Cyan', swatch: '#06b6d4', icon: '/icons/led-cyan.svg' },
  { code: 0x07, hexCode: '0x07', name: '蓝色', enName: 'Blue', swatch: '#3b82f6', icon: '/icons/led-blue.svg' },
  { code: 0x08, hexCode: '0x08', name: '紫色', enName: 'Purple', swatch: '#a855f7', icon: '/icons/led-purple.svg' },
];

// ---------------------------------------------------------------------------
// State & Telemetry Types
// ---------------------------------------------------------------------------

export interface IcqbotControlState {
  motor1Dir: MotorDirection;
  motor1Speed: number; // 0 - 255
  motor2Dir: MotorDirection;
  motor2Speed: number; // 0 - 255
  ledColor: number; // 0x00 - 0x08
}

export interface IcqbotTelemetry {
  port1Type: number;
  port1Value: number;
  port2Type: number;
  port2Value: number;
  button1: number; // 0 = pressed, 1 = released
  button2: number; // 0 = pressed, 1 = released
  checksum: number;
  checksumValid: boolean;
  rawHex: string;
  timestamp: number;
}

export interface IcqbotSensorEvent {
  kind: 'tilt' | 'photo' | 'voice' | 'button';
  port?: 1 | 2;
  value: number;
  buttonIndex?: 1 | 2;
  telemetry: IcqbotTelemetry;
}

export interface IcqbotSnapshot {
  serialState: SerialConnectionState;
  bridgeStatus: BridgeStatus;
  scanDevices: BleScanDevice[];
  gattServices: GattService[];
  logs: LogEntry[];
  controlState: IcqbotControlState;
  lastTxHex: string;
  telemetry: IcqbotTelemetry | null;
  rxPacketCount: number;
  txPacketCount: number;
  isIcqbotChannelBound: boolean;
  presetSpeed: number;
}

// ---------------------------------------------------------------------------
// Helper Encoders / Decoders
// ---------------------------------------------------------------------------

export function normalizeBleUuid(uuid: string): string {
  const clean = uuid.trim().toLowerCase().replace(/^0x/, '');
  if (/^[0-9a-f]{4}$/.test(clean)) {
    return `0000${clean}-0000-1000-8000-00805f9b34fb`;
  }
  return clean;
}

export function matchesBleScanFilter(device: BleScanDevice): boolean {
  return device.uuids.some((u) => normalizeBleUuid(u) === ICQBOT_SCAN_FILTER_UUID);
}

export function clampByte(val: number, min = 0, max = 255): number {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function getPortTypeName(type: number): string {
  switch (type) {
    case PORT_TYPE.IDLE:
      return '空闲 (0x00)';
    case PORT_TYPE.PHOTOELECTRIC:
      return '光电传感器 (0x01)';
    case PORT_TYPE.TILT:
      return '倾斜传感器 (0x02)';
    case PORT_TYPE.RESERVED:
      return '保留 (0x03)';
    case PORT_TYPE.VOICE:
      return '语音模块 (0x04)';
    default:
      return `未知 (0x${type.toString(16).padStart(2, '0').toUpperCase()})`;
  }
}

export function getTiltLabel(val: number): string {
  return TILT_OPTIONS.find((t) => t.code === val)?.shortLabel ?? `未知(${val})`;
}

export function getVoiceLabel(val: number): string {
  return VOICE_COMMANDS.find((v) => v.code === val)?.shortLabel ?? `0x${val.toString(16).toUpperCase()}`;
}

export function parseSingleMotorParam(text?: string, fallbackTimes?: number): { dir: MotorDirection; speed: number } {
  if (text && text.includes(':')) {
    const [dStr, sStr] = text.split(':');
    const dir: MotorDirection = dStr === '2' ? 2 : 1;
    const speed = clampByte(parseInt(sStr, 10) || 0, 0, 255);
    return { dir, speed };
  }
  const speed = clampByte(fallbackTimes ?? 180, 0, 255);
  return { dir: 1, speed };
}

export function encodeSingleMotorParam(dir: MotorDirection, speed: number): string {
  return `${dir}:${clampByte(speed, 0, 255)}`;
}

export function parseDualMotorParam(
  text?: string,
  fallbackTimes?: number
): { m1Dir: MotorDirection; m1Speed: number; m2Dir: MotorDirection; m2Speed: number } {
  if (text && text.includes(':')) {
    const parts = text.split(':');
    if (parts.length >= 4) {
      return {
        m1Dir: parts[0] === '2' ? 2 : 1,
        m1Speed: clampByte(parseInt(parts[1], 10) || 0, 0, 255),
        m2Dir: parts[2] === '2' ? 2 : 1,
        m2Speed: clampByte(parseInt(parts[3], 10) || 0, 0, 255),
      };
    }
  }
  const speed = clampByte(fallbackTimes ?? 150, 0, 255);
  return { m1Dir: 1, m1Speed: speed, m2Dir: 1, m2Speed: speed };
}

export function encodeDualMotorParam(
  m1Dir: MotorDirection,
  m1Speed: number,
  m2Dir: MotorDirection,
  m2Speed: number
): string {
  return `${m1Dir}:${clampByte(m1Speed, 0, 255)}:${m2Dir}:${clampByte(m2Speed, 0, 255)}`;
}

export function clampSignedSpeed(val: number): number {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return 0;
  return Math.max(-255, Math.min(255, n));
}

// ---------------------------------------------------------------------------
// 电机速度档位映射 (1-9 档，0 为停止)
// ---------------------------------------------------------------------------
export const DEFAULT_MOTOR_SPEED_LEVEL = 5;

export function clampMotorSpeedLevel(val: number): number {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return DEFAULT_MOTOR_SPEED_LEVEL;
  return Math.max(0, Math.min(9, n));
}

export function mapMotorSpeedLevel(level: number): number {
  const clamped = clampMotorSpeedLevel(level);
  if (clamped === 0) return 0;
  // 1-9 档映射到 100 - 255 PWM 速度
  const speedTable: Record<number, number> = {
    1: 159,
    2: 171,
    3: 183,
    4: 195,
    5: 207,
    6: 219,
    7: 231,
    8: 243,
    9: 255,
  };
  return speedTable[clamped] ?? 180;
}

export function parseMotorAction(text?: string): MotorAction {
  if (!text) return 'fwd';
  const raw = text.trim().toLowerCase();
  if (raw === 'fwd' || raw === '1') return 'fwd';
  if (raw === 'rev' || raw === '2') return 'rev';
  if (raw === 'stop' || raw === '0') return 'stop';
  if (raw.includes(':')) {
    const [dStr, sStr] = raw.split(':');
    const speed = parseInt(sStr, 10);
    if (!Number.isNaN(speed) && speed === 0) return 'stop';
    return dStr === '2' ? 'rev' : 'fwd';
  }
  return 'fwd';
}

/**
 * 组装 20 字节 ICQbot 控制协议数据包（Client -> Device）
 * Byte 1: 0x0A (包头)
 * Byte 2: 电机1转向 (1正转 / 2反转)
 * Byte 3: 电机1转速 (0-255)
 * Byte 4: 电机2转向 (1正转 / 2反转)
 * Byte 5: 电机2转速 (0-255)
 * Byte 6: 按键灯颜色 (0x00-0x08)
 * Byte 7: 保留 0x00
 * Byte 8-19: 填充 0x20 (12字节)
 * Byte 20: 0x0A (包尾)
 */
export function buildIcqbotControlPacket(state: IcqbotControlState): Uint8Array {
  const pkt = new Uint8Array(TX_PACKET_LENGTH);
  pkt[0] = TX_HEADER_BYTE;
  pkt[1] = state.motor1Dir === 2 ? 2 : 1;
  pkt[2] = clampByte(state.motor1Speed, 0, 255);
  pkt[3] = state.motor2Dir === 2 ? 2 : 1;
  pkt[4] = clampByte(state.motor2Speed, 0, 255);
  pkt[5] = clampByte(state.ledColor, 0, 8);
  pkt[6] = 0x00;
  for (let i = 7; i <= 18; i++) {
    pkt[i] = TX_PADDING_BYTE;
  }
  pkt[19] = TX_TAIL_BYTE;
  return pkt;
}

/**
 * 解析 8 字节 ICQbot 状态上报数据包（Device -> Client）
 */
export function parseIcqbotTelemetryPacket(bytes: Uint8Array): IcqbotTelemetry | null {
  if (bytes.length < RX_PACKET_LENGTH || bytes[0] !== RX_HEADER_BYTE) {
    return null;
  }
  const frame = bytes.slice(0, RX_PACKET_LENGTH);
  let sumWithHeader = 0;
  let sumWithoutHeader = 0;
  for (let i = 0; i < 7; i++) {
    sumWithHeader += frame[i];
    if (i >= 1) sumWithoutHeader += frame[i];
  }
  const checksum = frame[7];
  const checksumValid = (sumWithHeader & 0xff) === checksum || (sumWithoutHeader & 0xff) === checksum;

  return {
    port1Type: frame[1],
    port1Value: frame[2],
    port2Type: frame[3],
    port2Value: frame[4],
    button1: frame[5],
    button2: frame[6],
    checksum,
    checksumValid,
    rawHex: bytesToHex(frame, true),
    timestamp: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// IcqbotController Singleton (wraps Esp32BleBridge)
// ---------------------------------------------------------------------------

class IcqbotController {
  public readonly bridge: Esp32BleBridge;

  private _controlState: IcqbotControlState = {
    motor1Dir: 1,
    motor1Speed: 0,
    motor2Dir: 1,
    motor2Speed: 0,
    ledColor: 0x00,
  };

  private _lastTxHex = bytesToHex(buildIcqbotControlPacket(this._controlState), true);
  private _telemetry: IcqbotTelemetry | null = null;
  private _rxPacketCount = 0;
  private _txPacketCount = 0;
  private _rxBuffer: number[] = [];
  private _uuidBindAttemptedForAddr = '';
  private _presetSpeed = 180; // -255 ~ 255，负号表示反向运动

  // Edge detection caches for sensor triggers
  private prevPort1Type = -1;
  private prevPort1Value = -1;
  private prevPort2Type = -1;
  private prevPort2Value = -1;
  private prevButton1 = 1; // default released
  private prevButton2 = 1; // default released

  private snapshotListeners = new Set<() => void>();
  private sensorListeners = new Set<(evt: IcqbotSensorEvent) => void>();

  constructor() {
    this.bridge = new Esp32BleBridge({
      defaultBaudRate: 115200,
      maxLogs: 300,
      preventReloadWhenConnected: true,
      autoStatusOnConnect: true,
      uiFlushIntervalMs: 60,
    });

    this.bridge.subscribe(() => {
      this.notifySnapshot();
    });

    // Auto-bind ICQbot EEE0 / EEE1 when GATT services are discovered
    this.bridge.on('gatt', (services) => {
      this.tryAutoBindIcqbotUuid(services);
    });

    this.bridge.on('ready', () => {
      this.tryAutoBindIcqbotUuid(this.bridge.gattServices);
      this.notifySnapshot();
    });

    this.bridge.on('rawEvent', (obj) => {
      if (obj?.evt === 'status') {
        this.tryAutoBindIcqbotUuid(this.bridge.gattServices);
      }
    });

    this.bridge.on('serialState', (state) => {
      if (!state.connected) {
        this._uuidBindAttemptedForAddr = '';
        this._rxBuffer = [];
        this._telemetry = null;
        this.resetEdgeCaches();
        this.notifySnapshot();
      }
    });

    this.bridge.on('disconnected', () => {
      this._uuidBindAttemptedForAddr = '';
      this._rxBuffer = [];
      this._telemetry = null;
      this.resetEdgeCaches();
      this.notifySnapshot();
    });

    this.bridge.on('data', (pkt: BleRxPacket) => {
      this.handleIncomingBlePacket(pkt);
    });
  }

  private resetEdgeCaches() {
    this.prevPort1Type = -1;
    this.prevPort1Value = -1;
    this.prevPort2Type = -1;
    this.prevPort2Value = -1;
    this.prevButton1 = 1;
    this.prevButton2 = 1;
  }

  private tryAutoBindIcqbotUuid(services: GattService[]) {
    const status = this.bridge.status;
    if (status.bleState !== 'CONNECTED') return;

    const hasEee0 =
      services.some((s) => s.uuid.toLowerCase().includes('eee0')) ||
      status.boundSvc.toLowerCase().includes('eee0');
    const alreadyEee1 =
      status.boundTx.toLowerCase().includes('eee1') && status.boundRx.toLowerCase().includes('eee1');

    if (hasEee0 && !alreadyEee1 && this._uuidBindAttemptedForAddr !== status.connectedAddr) {
      this._uuidBindAttemptedForAddr = status.connectedAddr || 'bound';
      void this.bridge.setUuid(ICQBOT_SERVICE_SHORT, ICQBOT_CHAR_SHORT, ICQBOT_CHAR_SHORT);
    }
  }

  get isIcqbotChannelBound(): boolean {
    const s = this.bridge.status;
    return (
      s.bleState === 'CONNECTED' &&
      s.boundTx.toLowerCase().includes('eee1') &&
      s.boundRx.toLowerCase().includes('eee1')
    );
  }

  get isBleConnected(): boolean {
    return this.bridge.status.bleState === 'CONNECTED' && Boolean(this.bridge.status.boundTx);
  }

  get controlState(): IcqbotControlState {
    return { ...this._controlState };
  }

  get presetSpeed(): number {
    return this._presetSpeed;
  }

  public setPresetSpeed(speed: number): void {
    this._presetSpeed = clampSignedSpeed(speed);
    this.notifySnapshot();
  }

  getSnapshot(): IcqbotSnapshot {
    return {
      serialState: this.bridge.getSerialState(),
      bridgeStatus: this.bridge.status,
      scanDevices: this.bridge.scanDevices.filter(matchesBleScanFilter),
      gattServices: this.bridge.gattServices,
      logs: this.bridge.logs,
      controlState: { ...this._controlState },
      lastTxHex: this._lastTxHex,
      telemetry: this._telemetry,
      rxPacketCount: this._rxPacketCount,
      txPacketCount: this._txPacketCount,
      isIcqbotChannelBound: this.isIcqbotChannelBound,
      presetSpeed: this._presetSpeed,
    };
  }

  subscribeSnapshot(listener: () => void): () => void {
    this.snapshotListeners.add(listener);
    return () => {
      this.snapshotListeners.delete(listener);
    };
  }

  onSensorEvent(listener: (evt: IcqbotSensorEvent) => void): () => void {
    this.sensorListeners.add(listener);
    return () => {
      this.sensorListeners.delete(listener);
    };
  }

  private notifySnapshot() {
    for (const fn of this.snapshotListeners) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
  }

  private emitSensorEvent(evt: IcqbotSensorEvent) {
    for (const fn of this.sensorListeners) {
      try {
        fn(evt);
      } catch {
        // ignore
      }
    }
  }

  // ---- Incoming Telemetry (Device -> Client, 8 Bytes) ----

  private handleIncomingBlePacket(pkt: BleRxPacket) {
    // Fast-path exact 8-byte frame starting with 0x0B
    if (pkt.bytes.length === RX_PACKET_LENGTH && pkt.bytes[0] === RX_HEADER_BYTE) {
      const parsed = parseIcqbotTelemetryPacket(pkt.bytes);
      if (parsed) {
        this.applyTelemetry(parsed);
        return;
      }
    }

    // Stream buffer fallback for split/coalesced notifications
    for (let i = 0; i < pkt.bytes.length; i++) {
      this._rxBuffer.push(pkt.bytes[i]);
    }
    if (this._rxBuffer.length > 64) {
      this._rxBuffer = this._rxBuffer.slice(-64);
    }

    while (this._rxBuffer.length >= RX_PACKET_LENGTH) {
      const headerIdx = this._rxBuffer.indexOf(RX_HEADER_BYTE);
      if (headerIdx === -1) {
        this._rxBuffer = [];
        break;
      }
      if (headerIdx > 0) {
        this._rxBuffer = this._rxBuffer.slice(headerIdx);
      }
      if (this._rxBuffer.length < RX_PACKET_LENGTH) {
        break;
      }
      const candidate = new Uint8Array(this._rxBuffer.slice(0, RX_PACKET_LENGTH));
      const parsed = parseIcqbotTelemetryPacket(candidate);
      if (parsed && parsed.checksumValid) {
        this._rxBuffer = this._rxBuffer.slice(RX_PACKET_LENGTH);
        this.applyTelemetry(parsed);
      } else {
        // Shift by 1 byte to re-sync on next 0x0B
        this._rxBuffer = this._rxBuffer.slice(1);
      }
    }
  }

  /** 允许真实 BLE Notify 或硬件模拟器注入标准 8 字节遥测数据 */
  public injectRawTelemetryBytes(bytes: Uint8Array) {
    const parsed = parseIcqbotTelemetryPacket(bytes);
    if (parsed) {
      this.applyTelemetry(parsed);
    }
  }

  private applyTelemetry(t: IcqbotTelemetry) {
    this._telemetry = t;
    this._rxPacketCount++;

    // Detect port 1 sensor state (level-triggered: emits while condition holds)
    this.processPortSensor(1, t.port1Type, t.port1Value, t);
    this.prevPort1Type = t.port1Type;
    this.prevPort1Value = t.port1Value;

    // Detect port 2 sensor state
    this.processPortSensor(2, t.port2Type, t.port2Value, t);
    this.prevPort2Type = t.port2Type;
    this.prevPort2Value = t.port2Value;

    // Physical button 1 state (Byte 6: 0=按下, 1=松开) - continuous while state matches
    if (t.button1 === 0 || t.button1 === 1) {
      this.emitSensorEvent({
        kind: 'button',
        buttonIndex: 1,
        value: t.button1,
        telemetry: t,
      });
    }
    this.prevButton1 = t.button1;

    // Physical button 2 state (Byte 7: 0=按下, 1=松开) - continuous while state matches
    if (t.button2 === 0 || t.button2 === 1) {
      this.emitSensorEvent({
        kind: 'button',
        buttonIndex: 2,
        value: t.button2,
        telemetry: t,
      });
    }
    this.prevButton2 = t.button2;

    this.notifySnapshot();
  }

  private processPortSensor(
    port: 1 | 2,
    type: number,
    value: number,
    telemetry: IcqbotTelemetry
  ) {
    if (type === PORT_TYPE.IDLE) return;

    if (type === PORT_TYPE.TILT) {
      // 倾斜传感器: 持续上报当前倾斜状态以支持持续触发
      this.emitSensorEvent({ kind: 'tilt', port, value, telemetry });
    } else if (type === PORT_TYPE.PHOTOELECTRIC) {
      // 光电传感器: 持续上报当前光电值以支持持续触发
      this.emitSensorEvent({ kind: 'photo', port, value, telemetry });
    } else if (type === PORT_TYPE.VOICE) {
      // 语音模块: 非 0 指令码持续符合时持续触发
      if (value !== 0) {
        this.emitSensorEvent({ kind: 'voice', port, value, telemetry });
      }
    }
  }

  // ---- Outgoing Control Commands (Client -> Device, 20 Bytes) ----
  // Per Section 4.4: Always maintain complete control state and re-assemble full 20-byte packet!

  public async updateAndSendControl(patch: Partial<IcqbotControlState>): Promise<void> {
    this._controlState = {
      motor1Dir: patch.motor1Dir ?? this._controlState.motor1Dir,
      motor1Speed: clampByte(patch.motor1Speed ?? this._controlState.motor1Speed, 0, 255),
      motor2Dir: patch.motor2Dir ?? this._controlState.motor2Dir,
      motor2Speed: clampByte(patch.motor2Speed ?? this._controlState.motor2Speed, 0, 255),
      ledColor: clampByte(patch.ledColor ?? this._controlState.ledColor, 0, 8),
    };

    const packet = buildIcqbotControlPacket(this._controlState);
    this._lastTxHex = bytesToHex(packet, true);
    this.notifySnapshot();

    if (this.bridge.serialConnected && this.bridge.status.bleState === 'CONNECTED') {
      this._txPacketCount++;
      await this.bridge.sendBytes(packet);
      this.notifySnapshot();
    }
  }

  public setMotor1(dir: MotorDirection, speed: number): Promise<void> {
    return this.updateAndSendControl({ motor1Dir: dir, motor1Speed: speed });
  }

  public setMotor2(dir: MotorDirection, speed: number): Promise<void> {
    return this.updateAndSendControl({ motor2Dir: dir, motor2Speed: speed });
  }

  public setBothMotors(
    motor1Dir: MotorDirection,
    motor1Speed: number,
    motor2Dir: MotorDirection,
    motor2Speed: number
  ): Promise<void> {
    return this.updateAndSendControl({ motor1Dir, motor1Speed, motor2Dir, motor2Speed });
  }

  public stopMotors(): Promise<void> {
    // 停止两个电机时必须保留当前的 ledColor（遵循协议 4.4 节）
    return this.updateAndSendControl({ motor1Speed: 0, motor2Speed: 0 });
  }

  private resolveActionCommand(action: MotorAction): { dir: MotorDirection; speed: number } {
    if (action === 'stop') {
      return { dir: 1, speed: 0 };
    }
    // 硬件实际转向定义: 2 = 顺时针(fwd图标), 1 = 逆时针(rev图标)
    const baseDir: MotorDirection = action === 'rev' ? 1 : 2;
    const isNeg = this._presetSpeed < 0;
    const dir: MotorDirection = isNeg ? (baseDir === 1 ? 2 : 1) : baseDir;
    return { dir, speed: Math.abs(this._presetSpeed) };
  }

  public runMotor1Action(action: MotorAction): Promise<void> {
    const { dir, speed } = this.resolveActionCommand(action);
    return this.setMotor1(dir, speed);
  }

  public runMotor2Action(action: MotorAction): Promise<void> {
    const { dir, speed } = this.resolveActionCommand(action);
    return this.setMotor2(dir, speed);
  }

  public moveRobot(direction: RobotMoveDirection): Promise<void> {
    const absSpeed = Math.abs(this._presetSpeed);
    const isNeg = this._presetSpeed < 0;
    const flip = (d: MotorDirection): MotorDirection => (isNeg ? (d === 1 ? 2 : 1) : d);

    // M1(左轮): 前进=逆时针(1), 后退=顺时针(2)
    // M2(右轮): 前进=顺时针(2), 后退=逆时针(1)
    switch (direction) {
      case 'forward':
        return this.setBothMotors(flip(1), absSpeed, flip(2), absSpeed);
      case 'backward':
        return this.setBothMotors(flip(2), absSpeed, flip(1), absSpeed);
      case 'left':
        return this.setBothMotors(flip(2), absSpeed, flip(2), absSpeed);
      case 'right':
        return this.setBothMotors(flip(1), absSpeed, flip(1), absSpeed);
    }
  }

  public setLedColor(ledColor: number): Promise<void> {
    // 修改按键 LED 颜色时必须保留当前两个电机的转向和转速（遵循协议 4.4 节）
    return this.updateAndSendControl({ ledColor });
  }

  public resetAllOutputs(): Promise<void> {
    return this.updateAndSendControl({
      motor1Dir: 1,
      motor1Speed: 0,
      motor2Dir: 1,
      motor2Speed: 0,
      ledColor: 0x00,
    });
  }
}

export function matchesHardwareSensorTrigger(
  blockType: string,
  blockText: string | undefined,
  t: IcqbotTelemetry
): boolean {
  if (blockType === 'TILT_BACK') {
    const tiltOpt = TILT_OPTIONS.find((o) => o.id === (blockText || 'option_1'));
    if (!tiltOpt) return false;
    return (
      (t.port1Type === PORT_TYPE.TILT && t.port1Value === tiltOpt.code) ||
      (t.port2Type === PORT_TYPE.TILT && t.port2Value === tiltOpt.code)
    );
  }
  if (blockType === 'DIS_SENSOR') {
    const photoOpt = PHOTO_OPTIONS.find((o) => o.id === (blockText || 'near'));
    if (!photoOpt) return false;
    return (
      (t.port1Type === PORT_TYPE.PHOTOELECTRIC && photoOpt.match(1, t.port1Value)) ||
      (t.port2Type === PORT_TYPE.PHOTOELECTRIC && photoOpt.match(2, t.port2Value))
    );
  }
  if (blockType === 'START_VOICE') {
    const targetCode = parseInt(blockText || '0x24', 16);
    if (Number.isNaN(targetCode)) return false;
    return (
      (t.port1Type === PORT_TYPE.VOICE && t.port1Value !== 0 && t.port1Value === targetCode) ||
      (t.port2Type === PORT_TYPE.VOICE && t.port2Value !== 0 && t.port2Value === targetCode)
    );
  }
  if (blockType === 'START_BUTTON') {
    const expected = blockText || '1:0';
    const [btnStr, valStr] = expected.split(':');
    const expectedVal = parseInt(valStr, 10);
    if (Number.isNaN(expectedVal)) return false;
    if (btnStr === '1') return t.button1 === expectedVal;
    if (btnStr === '2') return t.button2 === expectedVal;
    return false;
  }
  return false;
}

export const icqbotController = new IcqbotController();
