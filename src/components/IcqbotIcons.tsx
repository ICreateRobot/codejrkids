import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Home,
  OctagonX,
  RotateCcw,
  RotateCw,
  Mic,
} from 'lucide-react';
import { MotorAction, MotorDirection, RobotMoveDirection } from '../lib/icqbotProtocol';

/**
 * 语音指令图标（无文字，纯图形表达）
 */
export function VoiceCommandIcon({
  hex,
  className = 'w-5 h-5',
}: {
  hex: string;
  className?: string;
}) {
  const code = parseInt(hex, 16);
  switch (code) {
    case 0x1e:
      return <ArrowLeft className={className} />;
    case 0x1f:
      return <ArrowRight className={className} />;
    case 0x20:
      return <ArrowUp className={className} />;
    case 0x21:
      return <ArrowDown className={className} />;
    case 0x24:
      // 跳跃弧线图标
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M4 18 C 7 6, 17 6, 20 18" />
          <path d="M16 15 L20 18 L21 13" />
          <circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 0x25:
      return <Home className={className} />;
    case 0x26:
      return <OctagonX className={className} />;
    case 0x03:
      return <RotateCcw className={className} />;
    case 0x04:
      return <RotateCw className={className} />;
    case 0x31:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="2.6" />
        </svg>
      );
    case 0x32:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="9" cy="12" r="2.2" />
          <circle cx="15" cy="12" r="2.2" />
        </svg>
      );
    case 0x33:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="8" cy="13.5" r="1.9" />
          <circle cx="12" cy="9.5" r="1.9" />
          <circle cx="16" cy="13.5" r="1.9" />
        </svg>
      );
    default:
      return <Mic className={className} />;
  }
}

/**
 * 物理按键形象化图标（按键底座 + 按键帽 + 按下/松开箭头 + 1/2 圆点标识）
 */
export function PhysicalButtonIcon({
  buttonIndex,
  pressed,
  className = 'w-10 h-10',
}: {
  buttonIndex: 1 | 2;
  pressed: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}>
      {/* 按键序号指示点（左上角 1 个点或 2 个点） */}
      <circle cx="10" cy="10" r="3" fill={buttonIndex === 1 ? '#f59e0b' : '#3b82f6'} />
      {buttonIndex === 2 && <circle cx="18" cy="10" r="3" fill="#3b82f6" />}

      {/* 动作箭头（按下向下 / 松开向上） */}
      {pressed ? (
        <path
          d="M27 7 V17 M23 13 L27 17 L31 13"
          stroke="#059669"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M27 17 V7 M23 11 L27 7 L31 11"
          stroke="#e11d48"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 按键帽：按下时下沉，松开时抬起 */}
      <rect
        x="12"
        y={pressed ? 25 : 19}
        width="24"
        height={pressed ? 8 : 13}
        rx="4"
        fill={pressed ? '#10b981' : '#f8fafc'}
        stroke="#475569"
        strokeWidth="2.5"
      />

      {/* 按键底座 */}
      <rect x="7" y="32" width="34" height="9" rx="3.5" fill="#64748b" stroke="#334155" strokeWidth="2" />
    </svg>
  );
}

/**
 * 单路电机图形图标（电机轮廓 + 1/2 圆点 + 正转/反转/停止 图形）
 */
export function SingleMotorGraphic({
  motorIndex,
  action = 'fwd',
  className = 'w-12 h-12',
}: {
  motorIndex: 1 | 2;
  action?: MotorAction;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className}>
      {/* 电机外壳轮廓 */}
      <rect x="10" y="12" width="36" height="32" rx="8" fill="#ffffff" stroke="#047857" strokeWidth="2.5" />
      {/* 中央转轴圆盘 */}
      <circle
        cx="28"
        cy="30"
        r="10.5"
        fill={action === 'stop' ? '#ffe4e6' : action === 'rev' ? '#ffedd5' : '#d1fae5'}
        stroke={action === 'stop' ? '#e11d48' : action === 'rev' ? '#ea580c' : '#059669'}
        strokeWidth="2"
      />

      {/* 端口指示圆点 (M1=1个点, M2=2个点) */}
      <circle cx="16.5" cy="18" r="2.4" fill="#059669" />
      {motorIndex === 2 && <circle cx="23" cy="18" r="2.4" fill="#059669" />}

      {/* 动作图形：正转 / 反转 / 停止 */}
      {action === 'fwd' ? (
        <>
          <circle cx="28" cy="30" r="2.6" fill="#0284c7" />
          <path
            d="M21 25 A 9.5 9.5 0 1 1 25 39"
            stroke="#0284c7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M33 21 L37.5 24.5 L32.5 27.5"
            stroke="#0284c7"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : action === 'rev' ? (
        <>
          <circle cx="28" cy="30" r="2.6" fill="#ea580c" />
          <path
            d="M35 25 A 9.5 9.5 0 1 0 31 39"
            stroke="#ea580c"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M23 21 L18.5 24.5 L23.5 27.5"
            stroke="#ea580c"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <rect x="22.5" y="24.5" width="11" height="11" rx="2.5" fill="#e11d48" />
      )}
    </svg>
  );
}

/**
 * 通用速度设置图形（仪表盘 + 指针，无文字，不区分电机1/2）
 */
export function MotorSpeedDialGraphic({
  speed = 180,
  className = 'w-12 h-12',
}: {
  speed?: number;
  className?: string;
}) {
  const isReverse = speed < 0;
  const isStopped = speed === 0;
  const angleDeg = isStopped ? -90 : isReverse ? -145 : -35;

  return (
    <svg viewBox="0 0 56 56" fill="none" className={className}>
      {/* 白色仪表盘背景 */}
      <circle cx="28" cy="29" r="19" fill="#ffffff" stroke="#047857" strokeWidth="2.5" />
      {/* 彩色速度弧线 */}
      <path
        d="M14 35 A 15 15 0 0 1 42 35"
        stroke="#e2e8f0"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M14 35 A 15 15 0 0 1 28 14"
        stroke="#f59e0b"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M28 14 A 15 15 0 0 1 42 35"
        stroke="#10b981"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* 指针 */}
      <g transform={`rotate(${angleDeg} 28 32)`}>
        <line x1="28" y1="32" x2="40" y2="32" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
      </g>
      <circle cx="28" cy="32" r="3.8" fill="#047857" />
      {/* 方向辅助小指示（正/反/停） */}
      {isReverse ? (
        <path d="M23 42 L28 46 L33 42" stroke="#ea580c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      ) : !isStopped ? (
        <path d="M23 45 L28 41 L33 45" stroke="#059669" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </svg>
  );
}

/**
 * 机器人前进 / 后退 / 左转 / 右转 形象化图形（无文字）
 */
export function RobotMoveGraphic({
  direction,
  className = 'w-12 h-12',
}: {
  direction: RobotMoveDirection;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className}>
      {/* 底部小车剪影轮子与车身 */}
      <rect x="13" y="13" width="30" height="30" rx="9" fill="#ffffff" stroke="#047857" strokeWidth="2.4" />
      <rect x="8" y="18" width="5" height="10" rx="2.5" fill="#065f46" />
      <rect x="8" y="30" width="5" height="10" rx="2.5" fill="#065f46" />
      <rect x="43" y="18" width="5" height="10" rx="2.5" fill="#065f46" />
      <rect x="43" y="30" width="5" height="10" rx="2.5" fill="#065f46" />

      {/* 醒目方向箭头 */}
      {direction === 'forward' && (
        <path
          d="M28 38 V19 M20 26 L28 18 L36 26"
          stroke="#059669"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {direction === 'backward' && (
        <path
          d="M28 18 V37 M20 30 L28 38 L36 30"
          stroke="#ea580c"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {direction === 'left' && (
        <>
          <path
            d="M35 37 V27 C35 23 32 21 28 21 H20"
            stroke="#0284c7"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 16 L18 21 L24 26"
            stroke="#0284c7"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {direction === 'right' && (
        <>
          <path
            d="M21 37 V27 C21 23 24 21 28 21 H36"
            stroke="#0284c7"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32 16 L38 21 L32 26"
            stroke="#0284c7"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/**
 * 双路电机小车俯视图形图标（左右双轮 + 各自前进/后退/停止方向箭）
 */
export function DualMotorGraphic({
  m1Dir,
  m1Speed,
  m2Dir,
  m2Speed,
  className = 'w-12 h-12',
}: {
  m1Dir: MotorDirection;
  m1Speed: number;
  m2Dir: MotorDirection;
  m2Speed: number;
  className?: string;
}) {
  const renderWheelArrow = (cx: number, dir: MotorDirection, speed: number) => {
    if (speed === 0) {
      return <line x1={cx - 4} y1="28" x2={cx + 4} y2="28" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />;
    }
    if (dir === 1) {
      return (
        <path
          d={`M${cx} 36 V20 M${cx - 4.5} 24.5 L${cx} 20 L${cx + 4.5} 24.5`}
          stroke="#059669"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }
    return (
      <path
        d={`M${cx} 20 V36 M${cx - 4.5} 31.5 L${cx} 36 L${cx + 4.5} 31.5`}
        stroke="#ea580c"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  };

  return (
    <svg viewBox="0 0 56 56" fill="none" className={className}>
      {/* 底盘车身 */}
      <rect x="17" y="13" width="22" height="30" rx="6" fill="#ecfdf5" stroke="#047857" strokeWidth="2.2" />
      {/* 左轮 M1 */}
      <rect x="6" y="14" width="13" height="28" rx="4" fill="#ffffff" stroke="#047857" strokeWidth="2.2" />
      {/* 右轮 M2 */}
      <rect x="37" y="14" width="13" height="28" rx="4" fill="#ffffff" stroke="#047857" strokeWidth="2.2" />
      {/* 车头方向点 */}
      <circle cx="28" cy="19" r="2.2" fill="#059669" />
      {renderWheelArrow(12.5, m1Dir, m1Speed)}
      {renderWheelArrow(43.5, m2Dir, m2Speed)}
    </svg>
  );
}

/**
 * 发光 LED 灯泡图形（支持关闭状态斜杠）
 */
export function LedBulbGraphic({
  swatch,
  isOff,
  className = 'w-11 h-11',
}: {
  swatch: string;
  isOff?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}>
      {/* 光晕射线（非关闭时显示） */}
      {!isOff && (
        <g stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.9">
          <line x1="24" y1="3" x2="24" y2="7" />
          <line x1="9" y1="9" x2="12" y2="12" />
          <line x1="39" y1="9" x2="36" y2="12" />
          <line x1="4" y1="22" x2="8" y2="22" />
          <line x1="40" y1="22" x2="44" y2="22" />
        </g>
      )}
      {/* 灯罩球体 */}
      <path
        d="M14 22 A 10 10 0 1 1 34 22 C 34 27 30 30 30 34 H18 C18 30 14 27 14 22 Z"
        fill={swatch}
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* 灯座 */}
      <rect x="18" y="34" width="12" height="5" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.6" />
      <rect x="20" y="39" width="8" height="3" rx="1.5" fill="#64748b" />
      {/* 关闭斜杠 */}
      {isOff && (
        <line x1="12" y1="35" x2="36" y2="11" stroke="#f87171" strokeWidth="3.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

/**
 * 信号强度格数图形（1~4格，圆润彩色，替代晦涩的 dBm 数值）
 */
export function SignalStrengthBars({
  rssi,
  className = 'w-6 h-4',
}: {
  rssi: number;
  className?: string;
}) {
  const level = rssi >= -55 ? 4 : rssi >= -70 ? 3 : rssi >= -84 ? 2 : 1;
  const activeColor = level >= 3 ? '#10b981' : level === 2 ? '#f59e0b' : '#f43f5e';
  const heights = [4.5, 7.5, 11, 14.5];

  return (
    <svg viewBox="0 0 22 18" fill="none" className={className} aria-label={`信号 ${level}/4`}>
      {heights.map((h, idx) => {
        const barNum = idx + 1;
        const active = barNum <= level;
        return (
          <rect
            key={barNum}
            x={1.5 + idx * 5}
            y={16.5 - h}
            width="3.6"
            height={h}
            rx="1.8"
            fill={active ? activeColor : '#e2e8f0'}
          />
        );
      })}
    </svg>
  );
}

/**
 * 形象化的 ESP32-C3 USB 无线中继接收器图形
 */
export function UsbDongleGraphic({
  connected,
  className = 'w-14 h-14',
}: {
  connected: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className}>
      {/* 连接成功时的柔和外光晕 */}
      {connected && (
        <circle cx="32" cy="36" r="24" fill="#10b981" opacity="0.12" />
      )}

      {/* USB 金属插头 */}
      <rect
        x="21"
        y="5"
        width="22"
        height="15"
        rx="3"
        fill="#f1f5f9"
        stroke="#475569"
        strokeWidth="2.4"
      />
      {/* 金属高光与插孔 */}
      <rect x="25.5" y="9" width="4.2" height="4.5" rx="1.2" fill="#64748b" />
      <rect x="34.3" y="9" width="4.2" height="4.5" rx="1.2" fill="#64748b" />

      {/* 接收器主体外壳 */}
      <rect
        x="14"
        y="18"
        width="36"
        height="36"
        rx="10"
        fill={connected ? '#d1fae5' : '#e0f2fe'}
        stroke={connected ? '#059669' : '#0284c7'}
        strokeWidth="2.6"
      />
      {/* 外壳顶部高光条 */}
      <path
        d="M21 22 H43"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* 中央 ESP32 芯片区 + 无线中继电波纹 */}
      <rect
        x="21"
        y="25"
        width="22"
        height="17"
        rx="5"
        fill={connected ? '#10b981' : '#38bdf8'}
        stroke={connected ? '#047857' : '#0369a1'}
        strokeWidth="2"
      />
      {/* 芯片内无线发射弧 */}
      <path
        d="M28 35.5 A 5.2 5.2 0 0 1 36 35.5"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M25.5 32.5 A 8.8 8.8 0 0 1 38.5 32.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="32" cy="38.2" r="1.7" fill="#ffffff" />

      {/* 底部状态 LED 指示灯 */}
      {connected && <circle cx="32" cy="47.5" r="5" fill="#10b981" opacity="0.25" />}
      <circle cx="32" cy="47.5" r="2.8" fill={connected ? '#059669' : '#94a3b8'} />

      {/* 底部防滑尾巴 */}
      <path
        d="M26 54 V58 M32 54 V59 M38 54 V58"
        stroke={connected ? '#059669' : '#64748b'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 友好的 ICQbot 蓝牙小车机器人图形（支持锁定 / 待机 / 连接中 / 已连接开心表情）
 */
export function RobotCompanionGraphic({
  state,
  className = 'w-14 h-14',
}: {
  state: 'locked' | 'idle' | 'connecting' | 'connected';
  className?: string;
}) {
  const accent =
    state === 'connected'
      ? '#10b981'
      : state === 'connecting'
        ? '#f59e0b'
        : state === 'locked'
          ? '#94a3b8'
          : '#6366f1';
  const fillBg =
    state === 'connected'
      ? '#d1fae5'
      : state === 'connecting'
        ? '#fef3c7'
        : state === 'locked'
          ? '#f1f5f9'
          : '#e0e7ff';

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className}>
      {/* 连接成功时的光晕与小星星 */}
      {state === 'connected' && (
        <>
          <circle cx="32" cy="35" r="24" fill="#10b981" opacity="0.12" />
          <path
            d="M52 11 L53.3 14.2 L56.5 15.5 L53.3 16.8 L52 20 L50.7 16.8 L47.5 15.5 L50.7 14.2 Z"
            fill="#fbbf24"
          />
        </>
      )}

      {/* 连接中顶部信号小弧 */}
      {state === 'connecting' && (
        <>
          <path d="M24 9 A 10 10 0 0 1 40 9" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
        </>
      )}

      {/* 顶部天线 */}
      <line x1="32" y1="11" x2="32" y2="18" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="32" cy="9" r="3.8" fill={accent} />

      {/* 左右轮子 */}
      <rect x="7" y="28" width="8" height="21" rx="4" fill={state === 'locked' ? '#94a3b8' : '#334155'} />
      <rect x="49" y="28" width="8" height="21" rx="4" fill={state === 'locked' ? '#94a3b8' : '#334155'} />

      {/* 机器人圆润机身 */}
      <rect
        x="14"
        y="18"
        width="36"
        height="36"
        rx="12"
        fill={fillBg}
        stroke={accent}
        strokeWidth="2.8"
      />
      {/* 顶部高光 */}
      <path d="M22 21.5 H42" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />

      {/* 屏幕脸部 */}
      <rect x="19.5" y="24" width="25" height="16.5" rx="6.5" fill={state === 'locked' ? '#475569' : '#0f172a'} />

      {/* 表情眼睛 */}
      {state === 'connected' ? (
        <>
          <path d="M24 32.5 Q26.5 28 29 32.5" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M35 32.5 Q37.5 28 40 32.5" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />
          {/* 开心腮红 */}
          <circle cx="22.5" cy="36" r="1.5" fill="#fb7185" opacity="0.85" />
          <circle cx="41.5" cy="36" r="1.5" fill="#fb7185" opacity="0.85" />
        </>
      ) : state === 'connecting' ? (
        <>
          <circle cx="26.5" cy="32" r="2.6" fill="#fbbf24" />
          <circle cx="37.5" cy="32" r="2.6" fill="#fbbf24" />
        </>
      ) : state === 'locked' ? (
        <>
          <path d="M24 32.5 H29" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 32.5 H40" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="26.5" cy="32" r="2.6" fill="#60a5fa" />
          <circle cx="37.5" cy="32" r="2.6" fill="#60a5fa" />
          <circle cx="27.3" cy="31.1" r="0.9" fill="#ffffff" />
          <circle cx="38.3" cy="31.1" r="0.9" fill="#ffffff" />
        </>
      )}

      {/* 微笑/指示条 */}
      {state === 'connected' ? (
        <path d="M27.5 45.5 Q32 49.5 36.5 45.5" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" />
      ) : (
        <rect
          x="26"
          y="45"
          width="12"
          height="3.6"
          rx="1.8"
          fill={state === 'connecting' ? '#f59e0b' : '#cbd5e1'}
        />
      )}
    </svg>
  );
}

/**
 * 顶部全景图解连线图：电脑 ──(USB串口)──> ESP32-C3中继器 ──(蓝牙波纹)──> 蓝牙机器人
 * 纯图标、动态反馈当前所处步骤与链路状态
 */
export function ConnectionLinkDiagram({
  serialConnected,
  bleScanning = false,
  bleConnecting,
  bleConnected,
}: {
  serialConnected: boolean;
  bleScanning?: boolean;
  bleConnecting: boolean;
  bleConnected: boolean;
}) {
  return (
    <div className="w-full flex items-center justify-center gap-1.5 sm:gap-3 py-1.5 select-none" aria-hidden="true">
      {/* 节点 1：电脑 / 编程软件 */}
      <div className="relative flex flex-col items-center">
        <div
          className={`w-15 h-14 sm:w-16 sm:h-15 rounded-2xl border-2 flex items-center justify-center shadow-xs transition-all duration-300 ease-out ${
            serialConnected
              ? 'bg-white border-emerald-300 shadow-emerald-100'
              : 'bg-white border-sky-200 shadow-sky-100'
          }`}
        >
          <svg viewBox="0 0 46 38" fill="none" className="w-11 h-9">
            {/* 屏幕外框 */}
            <rect x="5" y="4" width="36" height="24" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="2.5" />
            {/* 屏幕画面：彩色小积木块 */}
            <rect x="9" y="8" width="28" height="16" rx="2" fill="#e0f2fe" />
            <rect x="12" y="13" width="7" height="6" rx="1.5" fill="#f59e0b" />
            <rect x="20" y="13" width="7" height="6" rx="1.5" fill="#3b82f6" />
            <rect x="28" y="13" width="6" height="6" rx="1.5" fill="#10b981" />
            {/* 键盘底座 */}
            <path d="M2 31.5 H44" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="18" y="30" width="10" height="2" rx="1" fill="#94a3b8" />
          </svg>
        </div>
      </div>

      {/* 连线 1：USB 串口有线连接 */}
      <div className="flex items-center gap-1.5 flex-1 max-w-[112px]">
        <div className="relative flex-1 h-2 rounded-full overflow-hidden bg-slate-200/80 transition-colors duration-300">
          <div
            className={`absolute inset-0 border-t-2 border-dashed border-sky-400/80 top-[3px] transition-opacity duration-300 ${
              serialConnected ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <div
            className={`absolute inset-0 bg-emerald-400 rounded-full transition-opacity duration-300 ${
              serialConnected ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-300 ease-out shrink-0 shadow-xs ${
            serialConnected
              ? 'bg-emerald-500 border-emerald-600 text-white'
              : 'bg-sky-50 border-sky-400 text-sky-600'
          }`}
        >
          {serialConnected ? (
            <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
              <path d="M3.5 8.5 L6.5 11.5 L12.5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            /* 迷你 USB 插头符号 */
            <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
              <path d="M8 13 V3.5 M6 5.5 L8 3.5 L10 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8 10 L5 7.5 V6 M8 9 L11 6.5 V5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="13" r="1.4" fill="currentColor" />
            </svg>
          )}
        </div>
        <div className="relative flex-1 h-2 rounded-full overflow-hidden bg-slate-200/80 transition-colors duration-300">
          <div
            className={`absolute inset-0 border-t-2 border-dashed border-sky-400/80 top-[3px] transition-opacity duration-300 ${
              serialConnected ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <div
            className={`absolute inset-0 bg-emerald-400 rounded-full transition-opacity duration-300 ${
              serialConnected ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </div>

      {/* 节点 2：ESP32-C3 USB 中继器 */}
      <div
        className={`relative w-15 h-14 sm:w-16 sm:h-15 rounded-2xl border-2 flex items-center justify-center transition-all duration-300 ease-out shadow-xs ${
          serialConnected
            ? 'bg-emerald-50/90 border-emerald-400 shadow-emerald-100'
            : 'bg-sky-50/90 border-sky-300'
        }`}
      >
        <UsbDongleGraphic connected={serialConnected} className="w-12 h-12" />
      </div>

      {/* 连线 2：蓝牙无线中继链路 */}
      <div className="flex items-center gap-1.5 flex-1 max-w-[112px]">
        <div className="relative flex-1 h-2 rounded-full overflow-hidden bg-slate-200/80 transition-colors duration-300">
          <div
            className={`absolute inset-0 border-t-2 border-dashed border-indigo-400/80 top-[3px] transition-opacity duration-300 ${
              serialConnected && !bleConnected && !bleConnecting && !bleScanning ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            className={`absolute inset-0 bg-amber-400/90 rounded-full transition-opacity duration-300 ${
              !bleConnected && (bleConnecting || bleScanning) ? 'opacity-100 animate-pulse' : 'opacity-0'
            }`}
          />
          <div
            className={`absolute inset-0 bg-emerald-400 rounded-full transition-opacity duration-300 ${
              bleConnected ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-300 ease-out shrink-0 shadow-xs ${
            bleConnected
              ? 'bg-emerald-500 border-emerald-600 text-white'
              : bleConnecting || bleScanning
                ? 'bg-amber-400 border-amber-500 text-white animate-pulse'
                : serialConnected
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-600'
                  : 'bg-slate-100 border-slate-300 text-slate-400'
          }`}
        >
          {bleConnected ? (
            <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4">
              <path d="M3.5 8.5 L6.5 11.5 L12.5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            /* 迷你蓝牙符号 */
            <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
              <path
                d="M7.5 2.5 V13.5 L11.5 10.2 L4.5 5.8 M4.5 10.2 L11.5 5.8 L7.5 2.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
        <div className="relative flex-1 h-2 rounded-full overflow-hidden bg-slate-200/80 transition-colors duration-300">
          <div
            className={`absolute inset-0 border-t-2 border-dashed border-indigo-400/80 top-[3px] transition-opacity duration-300 ${
              serialConnected && !bleConnected && !bleConnecting && !bleScanning ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            className={`absolute inset-0 bg-amber-400/90 rounded-full transition-opacity duration-300 ${
              !bleConnected && (bleConnecting || bleScanning) ? 'opacity-100 animate-pulse' : 'opacity-0'
            }`}
          />
          <div
            className={`absolute inset-0 bg-emerald-400 rounded-full transition-opacity duration-300 ${
              bleConnected ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </div>

      {/* 节点 3：蓝牙机器人 */}
      <div
        className={`relative w-15 h-14 sm:w-16 sm:h-15 rounded-2xl border-2 flex items-center justify-center transition-all duration-300 ease-out shadow-xs ${
          bleConnected
            ? 'bg-emerald-50/90 border-emerald-400 shadow-emerald-100'
            : bleConnecting
              ? 'bg-amber-50 border-amber-400'
              : serialConnected
                ? 'bg-indigo-50/90 border-indigo-300'
                : 'bg-slate-50 border-slate-200 opacity-65'
        }`}
      >
        <RobotCompanionGraphic
          state={bleConnected ? 'connected' : bleConnecting ? 'connecting' : !serialConnected ? 'locked' : 'idle'}
          className="w-12 h-12"
        />
      </div>
    </div>
  );
}

/**
 * 纯图标：USB 插入连接动作（插头 + 向右箭头 + 插座）
 */
export function UsbPlugActionIcon({ className = 'w-9 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 32" fill="none" className={className}>
      {/* 左侧插头主体 */}
      <rect x="3" y="9" width="12" height="14" rx="3.5" fill="currentColor" />
      <rect x="15" y="12.5" width="4.5" height="2.4" rx="1" fill="currentColor" />
      <rect x="15" y="17.1" width="4.5" height="2.4" rx="1" fill="currentColor" />
      {/* 插入方向箭头 */}
      <path
        d="M21 16 H29.5 M26 12 L30 16 L26 20"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 右侧接口插座 */}
      <rect x="32" y="7.5" width="9" height="17" rx="3" stroke="currentColor" strokeWidth="2.6" fill="none" />
      <line x1="36.5" y1="12" x2="36.5" y2="20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

/**
 * 纯图标：USB 断开连接动作（插头分离 + 断开斜线）
 */
export function UnplugActionIcon({ className = 'w-7 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 32" fill="none" className={className}>
      <rect x="2.5" y="10.5" width="9.5" height="11" rx="2.8" fill="currentColor" opacity="0.92" />
      <path d="M12 13.8 H15.5 M12 18.2 H15.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="26" y="10.5" width="9.5" height="11" rx="2.8" stroke="currentColor" strokeWidth="2.4" />
      <path d="M22.5 13.8 H26 M22.5 18.2 H26" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14.5 26 L23.5 6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 纯图标：蓝牙雷达搜索 / 停止搜索动作
 */
export function BleScanActionIcon({
  scanning,
  className = 'w-9 h-7',
}: {
  scanning: boolean;
  className?: string;
}) {
  if (scanning) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className}>
        <circle
          cx="18"
          cy="18"
          r="13.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeDasharray="6 4.5"
          opacity="0.85"
          className="origin-center animate-spin"
          style={{ animationDuration: '3s' }}
        />
        <rect x="12.5" y="12.5" width="11" height="11" rx="2.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 42 32" fill="none" className={className}>
      {/* 放大镜 */}
      <circle cx="15" cy="14" r="9.5" stroke="currentColor" strokeWidth="2.6" />
      <path d="M21.8 20.8 L27.5 26.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      {/* 镜内蓝牙符 */}
      <path
        d="M14.5 8.8 V19.2 L18.4 16 L11.4 11.7 M11.4 16.3 L18.4 12 L14.5 8.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 右侧无线搜索弧 */}
      <path d="M31 11 A 5.2 5.2 0 0 1 31 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M35.5 7.5 A 9.8 9.8 0 0 1 35.5 22.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

/**
 * 纯图标：连接蓝牙设备动作（蓝牙符 + 指向连接箭头）
 */
export function BleConnectActionIcon({ className = 'w-7 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 28" fill="none" className={className}>
      {/* 左侧蓝牙符 */}
      <path
        d="M10 5 V23 L16 18 L6.5 11 M6.5 17 L16 10 L10 5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 右侧连接箭头 */}
      <path
        d="M19.5 14 H28.5 M24.8 10 L29 14 L24.8 18"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 纯图标：断开蓝牙连接动作（蓝牙符 + 断开斜杠）
 */
export function BleUnplugActionIcon({ className = 'w-7 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <path
        d="M15.5 6 V26 L22 20.5 L10 12 M10 20 L22 11.5 L15.5 6"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path d="M6 26 L26 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 纯图标：蓝牙扫描空状态雷达插画（无文字，纯视觉引导）
 */
export function RadarEmptyGraphic({
  scanning,
  className = 'w-28 h-20',
}: {
  scanning: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className}>
      {scanning ? (
        <>
          <circle cx="60" cy="42" r="36" stroke="#818cf8" strokeWidth="2" strokeDasharray="6 6" opacity="0.35" />
          <circle cx="60" cy="42" r="25" stroke="#6366f1" strokeWidth="2.2" opacity="0.55" className="animate-pulse" />
          <circle cx="60" cy="42" r="15" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="2.2" />
          {/* 中心蓝牙符号 */}
          <path
            d="M59.5 34.5 V49.5 L64.8 45 L55.2 39 M55.2 45 L64.8 39 L59.5 34.5"
            stroke="#4f46e5"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 雷达扫描亮点 */}
          <circle cx="84" cy="24" r="3.5" fill="#f59e0b" className="animate-ping" />
          <circle cx="84" cy="24" r="3.5" fill="#f59e0b" />
          <circle cx="34" cy="54" r="2.8" fill="#10b981" opacity="0.8" />
        </>
      ) : (
        <>
          {/* 待机时柔和虚线圈 + 无线波纹与迷你蓝牙 */}
          <circle cx="60" cy="42" r="30" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 5" />
          <circle cx="60" cy="42" r="17" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <path
            d="M59.5 34.5 V49.5 L64.8 45 L55.2 39 M55.2 45 L64.8 39 L59.5 34.5"
            stroke="#94a3b8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M84 35 A 12 12 0 0 1 84 49" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 35 A 12 12 0 0 0 36 49" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * 纯图标：记住 / 已记住蓝牙设备动作（书签 + 加号 / 书签 + 对勾）
 */
export function RememberDeviceActionIcon({
  remembered,
  className = 'w-7 h-7',
}: {
  remembered: boolean;
  className?: string;
}) {
  if (remembered) {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className}>
        <path
          d="M8 5.5C8 4.1 9.1 3 10.5 3H21.5C22.9 3 24 4.1 24 5.5V27.2C24 28.1 22.9 28.6 22.2 28L16 23L9.8 28C9.1 28.6 8 28.1 8 27.2V5.5Z"
          fill="currentColor"
          opacity="0.18"
        />
        <path
          d="M8 5.5C8 4.1 9.1 3 10.5 3H21.5C22.9 3 24 4.1 24 5.5V27.2C24 28.1 22.9 28.6 22.2 28L16 23L9.8 28C9.1 28.6 8 28.1 8 27.2V5.5Z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 13.5L15 16.3L20.2 10.8"
          stroke="currentColor"
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <path
        d="M8 5.5C8 4.1 9.1 3 10.5 3H21.5C22.9 3 24 4.1 24 5.5V27.2C24 28.1 22.9 28.6 22.2 28L16 23L9.8 28C9.1 28.6 8 28.1 8 27.2V5.5Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M16 9.5V17.5M12 13.5H20"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 纯图标：忘记已保存蓝牙设备动作（书签 + 叉号）
 */
export function ForgetDeviceActionIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <path
        d="M8 5.5C8 4.1 9.1 3 10.5 3H21.5C22.9 3 24 4.1 24 5.5V27.2C24 28.1 22.9 28.6 22.2 28L16 23L9.8 28C9.1 28.6 8 28.1 8 27.2V5.5Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 10.2L19.5 17.2M19.5 10.2L12.5 17.2"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 纯图标：自动连接状态指示（蓝牙 + 书签 + 状态徽标：connecting / connected / failed / idle）
 */
export function AutoConnectStatusIcon({
  status,
  className = 'w-9 h-8',
}: {
  status: 'idle' | 'connecting' | 'connected' | 'failed';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 40 32" fill="none" className={className}>
      {/* 左侧蓝牙符号 */}
      <path
        d="M13 5.5V26.5L19.5 20.8L8 12.2M8 19.8L19.5 11.2L13 5.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={status === 'failed' ? 0.55 : 0.95}
      />

      {/* 右下状态徽标 */}
      {status === 'connecting' && (
        <g>
          <circle cx="29" cy="19" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.2" />
          <path
            d="M29 14 A 5 5 0 1 1 24.5 21.2"
            stroke="#d97706"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="origin-[29px_19px] animate-spin"
          />
        </g>
      )}
      {status === 'connected' && (
        <g>
          <circle cx="29" cy="19" r="8" fill="#10b981" />
          <path
            d="M25.5 19.2L27.9 21.6L32.8 16.5"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {status === 'failed' && (
        <g>
          <circle cx="29" cy="19" r="8" fill="#f43f5e" />
          <path
            d="M26 16L32 22M32 16L26 22"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}
      {status === 'idle' && (
        <g>
          <path
            d="M24.5 11.5C24.5 10.7 25.1 10 26 10H32C32.9 10 33.5 10.7 33.5 11.5V25.5L29 22.3L24.5 25.5V11.5Z"
            fill="#6366f1"
          />
          <path
            d="M26.8 16.2L28.5 17.9L31.4 14.8"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}
