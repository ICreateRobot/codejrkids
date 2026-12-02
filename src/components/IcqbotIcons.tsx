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
import { MotorDirection } from '../lib/icqbotProtocol';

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
 * 单路电机图形图标（齿轮/马达 + 1或2标识点 + 旋转方向弧箭）
 */
export function SingleMotorGraphic({
  motorIndex,
  dir,
  className = 'w-12 h-12',
}: {
  motorIndex: 1 | 2;
  dir: MotorDirection;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className}>
      {/* 电机外壳轮廓 */}
      <rect x="11" y="13" width="34" height="30" rx="8" fill="#ffffff" stroke="#047857" strokeWidth="2.5" />
      {/* 中央转轴圆盘 */}
      <circle cx="28" cy="28" r="10" fill="#d1fae5" stroke="#059669" strokeWidth="2" />
      <circle cx="28" cy="28" r="3.2" fill="#047857" />

      {/* 端口指示圆点 (M1=1个点, M2=2个点) */}
      <circle cx="17" cy="19" r="2.4" fill="#059669" />
      {motorIndex === 2 && <circle cx="23" cy="19" r="2.4" fill="#059669" />}

      {/* 旋转方向圆弧箭头 */}
      {dir === 1 ? (
        <>
          <path
            d="M21 21 A 10 10 0 0 1 36 23"
            stroke="#0284c7"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path d="M36 18 L37 24 L31 24" stroke="#0284c7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path
            d="M35 21 A 10 10 0 0 0 20 23"
            stroke="#ea580c"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path d="M20 18 L19 24 L25 24" stroke="#ea580c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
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
