import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Delete, Check, Rocket, Sparkles, Activity, Zap, Bell,
  Wand2, ChevronsUp, Megaphone, Disc, Smile, Flame, Mic,
  ArrowUp, ArrowDown, RotateCcw, RotateCw, OctagonX
} from 'lucide-react';
import { getAssetUrl } from '../utils/assets';
import { SceneThumbnail } from './SceneThumbnail';
import { SOUND_EFFECTS, playSoundEffect } from '../utils/soundEffects';
import { cn } from '../lib/utils';
import {
  TILT_OPTIONS,
  PHOTO_OPTIONS,
  VOICE_COMMANDS,
  BUTTON_OPTIONS,
  LED_COLORS,
  MotorDirection,
  parseSingleMotorParam,
  encodeSingleMotorParam,
  parseDualMotorParam,
  encodeDualMotorParam,
} from '../lib/icqbotProtocol';
import { PhysicalButtonIcon, VoiceCommandIcon } from './IcqbotIcons';

export type KeypadMode =
  | 'number'
  | 'text'
  | 'speed'
  | 'character'
  | 'message_color'
  | 'scene'
  | 'sound_effect'
  | 'TILT'
  | 'PHOTO'
  | 'voice_cmd'
  | 'hw_button'
  | 'motor_single'
  | 'motor_dual'
  | 'led_color';

interface KidKeypadProps {
  isOpen: boolean;
  mode: KeypadMode;
  title: string;
  initialValue: string;
  anchorRect?: DOMRect;
  onClose: () => void;
  onConfirm: (value: string) => void;
  characters?: { id: string; name: string; spriteUrl: string }[];
  activeCharacterId?: string;
  scenes?: any[];
}

const PRESET_PHRASES = [
  'Hello!',
  'Good morning!',
  'How fun!',
  'Yes!',
  'Goodbye!',
  'Go!'
];

function getKeypadDimensions(mode: KeypadMode): { width: number; height: number } {
  switch (mode) {
    case 'number': return { width: 150, height: 220 };
    case 'speed': return { width: 196, height: 76 };
    case 'character': return { width: 220, height: 200 };
    case 'message_color': return { width: 280, height: 200 };
    case 'scene': return { width: 320, height: 240 };
    case 'sound_effect': return { width: 300, height: 160 };
    case 'TILT': return { width: 215, height: 160 };
    case 'PHOTO': return { width: 245, height: 160 };
    case 'voice_cmd': return { width: 230, height: 185 };
    case 'hw_button': return { width: 230, height: 100 };
    case 'motor_single': return { width: 215, height: 175 };
    case 'motor_dual': return { width: 250, height: 230 };
    case 'led_color': return { width: 185, height: 185 };
    default: return { width: 210, height: 240 };
  }
}

export function KidKeypad({ isOpen, mode, title, initialValue, anchorRect, onClose, onConfirm, characters, activeCharacterId, scenes = [] }: KidKeypadProps) {
  const [value, setValue] = useState(initialValue);
  const [coords, setCoords] = useState({ top: 0, left: 0, arrowLeft: 0, placement: 'bottom', isReady: false });
  const [hoveredSound, setHoveredSound] = useState<{ id: string; name: string; x: number; y: number } | null>(null);

  // Sync state value when opened
  useEffect(() => {
    if (isOpen) {
      if (mode === 'number' || mode === 'text') {
        setValue('');
      } else {
        setValue(initialValue);
      }
      setHoveredSound(null);
    }
  }, [isOpen, initialValue, mode]);

  // Handle live window positioning
  useEffect(() => {
    if (isOpen) {
      const updatePosition = () => {
        const { width: keypadWidth, height: keypadHeight } = getKeypadDimensions(mode);

        if (anchorRect) {
          let left = anchorRect.left + anchorRect.width / 2 - keypadWidth / 2;
          left = Math.max(8, Math.min(left, window.innerWidth - keypadWidth - 8));

          let top = anchorRect.bottom + 10 + window.scrollY;
          let placement = 'bottom';

          if (anchorRect.bottom + keypadHeight + 24 > window.innerHeight) {
            top = Math.max(8 + window.scrollY, anchorRect.top - keypadHeight - 10 + window.scrollY);
            placement = 'top';
          }

          const arrowLeft = anchorRect.left + anchorRect.width / 2 - left;
          setCoords({ top, left, arrowLeft, placement, isReady: true });
        } else {
          const top = window.innerHeight / 2 - keypadHeight / 2 + window.scrollY;
          const left = window.innerWidth / 2 - keypadWidth / 2;
          setCoords({ top, left, arrowLeft: keypadWidth / 2, placement: 'center', isReady: true });
        }
      };

      updatePosition();
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition);
      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition);
      };
    } else {
      setCoords(prev => ({ ...prev, isReady: false }));
    }
  }, [isOpen, anchorRect, mode]);

  if (!isOpen) return null;

  const renderSoundIcon = (iconName: string, className?: string) => {
    switch (iconName) {
      case 'Sparkles': return <Sparkles className={className} />;
      case 'Activity': return <Activity className={className} />;
      case 'Zap': return <Zap className={className} />;
      case 'Bell': return <Bell className={className} />;
      case 'Wand2': return <Wand2 className={className} />;
      case 'ChevronsUp': return <ChevronsUp className={className} />;
      case 'Megaphone': return <Megaphone className={className} />;
      case 'Disc': return <Disc className={className} />;
      case 'Smile': return <Smile className={className} />;
      case 'Flame': return <Flame className={className} />;
      default: return <Sparkles className={className} />;
    }
  };

  const handleNumberClick = (num: string) => {
    if (value === '0') {
      setValue(num);
    } else {
      if (value.length < 3) {
        setValue(prev => prev + num);
      }
    }
  };

  const handleDelete = () => {
    if (value.length > 0) {
      setValue(prev => prev.slice(0, -1));
    }
  };

  const handleConfirm = () => {
    if (mode === 'number') {
      const parsed = parseInt(value);
      if (isNaN(parsed) || parsed < 1) {
        onConfirm('1');
      } else {
        onConfirm(String(parsed));
      }
    } else {
      onConfirm(value || (mode === 'speed' ? '2' : 'Hello!'));
    }
    onClose();
  };

  const keyColors = [
    'bg-pink-400 hover:bg-pink-500 text-white border-pink-500/20 shadow-sm',
    'bg-purple-400 hover:bg-purple-500 text-white border-purple-500/20 shadow-sm',
    'bg-sky-400 hover:bg-sky-500 text-white border-sky-500/20 shadow-sm',
    'bg-emerald-400 hover:bg-emerald-500 text-white border-emerald-500/20 shadow-sm',
    'bg-amber-400 hover:bg-amber-500 text-white border-amber-500/20 shadow-sm',
    'bg-indigo-400 hover:bg-indigo-500 text-white border-indigo-500/20 shadow-sm',
    'bg-teal-400 hover:bg-teal-500 text-white border-teal-500/20 shadow-sm',
    'bg-rose-400 hover:bg-rose-500 text-white border-rose-500/20 shadow-sm',
    'bg-orange-400 hover:bg-orange-500 text-white border-orange-500/20 shadow-sm',
  ];

  const isHardwareMotorMode = mode === 'motor_single' || mode === 'motor_dual' || mode === 'led_color';
  const isYellowSensorMode = mode === 'character' || mode === 'message_color' || mode === 'scene' || mode === 'TILT' || mode === 'PHOTO' || mode === 'voice_cmd' || mode === 'hw_button';
  const dims = getKeypadDimensions(mode);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 pointer-events-none">
        {/* Transparent Backdrop that handles click dismiss */}
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/10 backdrop-blur-[0.5px] pointer-events-auto"
        />

        {/* Floating Mini Keypad Panel */}
        {coords.isReady && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: coords.placement === 'bottom' ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: coords.placement === 'bottom' ? -6 : 6 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            style={{ 
              position: 'absolute', 
              top: coords.top, 
              left: coords.left,
              width: mode === 'character' ? 'auto' : dims.width
            }}
            className={`pointer-events-auto shadow-2xl z-50 overflow-hidden select-none ${
              mode === 'speed'
                ? "bg-[#ff9900] border-2 border-[#e68a00] p-2 rounded-2xl flex gap-1.5"
                : mode === 'sound_effect'
                  ? "bg-[#f0fdf4] rounded-[24px] border-[4px] border-[#4cc14d] p-3 flex flex-col gap-2 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.15),0_8px_16px_-6px_rgba(0,0,0,0.15)]"
                  : isHardwareMotorMode
                    ? "bg-[#e6fcf5] rounded-[24px] border-[4px] border-[#0ca678] p-3 flex flex-col gap-2 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.15),0_8px_16px_-6px_rgba(0,0,0,0.15)]"
                    : isYellowSensorMode
                      ? "bg-[#eef2f6] rounded-[24px] border-[4px] border-[#ffc600] p-3 flex flex-col gap-2 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.15),0_8px_16px_-6px_rgba(0,0,0,0.15)]"
                      : "bg-white rounded-2xl border-2 border-slate-200/90 p-2.5 flex flex-col gap-2"
            }`}
          >
            {/* Triangular bubble arrow pointing at the center of the bubble */}
            {coords.placement === 'bottom' && (
              <div 
                className={`absolute -top-2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[8px] ${
                  mode === 'speed' 
                    ? 'border-b-[#e68a00]' 
                    : mode === 'sound_effect'
                      ? 'border-b-[#4cc14d]'
                      : isHardwareMotorMode
                        ? 'border-b-[#0ca678]'
                        : isYellowSensorMode
                          ? 'border-b-[#ffc600]'
                          : 'border-b-slate-200'
                }`} 
                style={{ left: coords.arrowLeft - 7 }}
              >
                <div className={`absolute top-[1.5px] -left-[6px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[7px] ${
                  mode === 'speed' 
                    ? 'border-b-[#ff9900]' 
                    : mode === 'sound_effect'
                      ? 'border-b-[#f0fdf4]'
                      : isHardwareMotorMode
                        ? 'border-b-[#e6fcf5]'
                        : isYellowSensorMode
                          ? 'border-b-[#eef2f6]'
                          : 'border-b-white'
                }`} />
              </div>
            )}
            {coords.placement === 'top' && (
              <div 
                className={`absolute -bottom-2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[8px] ${
                  mode === 'speed' 
                    ? 'border-t-[#e68a00]' 
                    : mode === 'sound_effect'
                      ? 'border-t-[#4cc14d]'
                      : isHardwareMotorMode
                        ? 'border-t-[#0ca678]'
                        : isYellowSensorMode
                          ? 'border-t-[#ffc600]'
                          : 'border-t-slate-200'
                }`} 
                style={{ left: coords.arrowLeft - 7 }}
              >
                <div className={`absolute bottom-[1.5px] -left-[6px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] ${
                  mode === 'speed' 
                    ? 'border-t-[#ff9900]' 
                    : mode === 'sound_effect'
                      ? 'border-t-[#f0fdf4]'
                      : isHardwareMotorMode
                        ? 'border-t-[#e6fcf5]'
                        : isYellowSensorMode
                          ? 'border-t-[#eef2f6]'
                          : 'border-t-white'
                }`} />
              </div>
            )}

            {mode === 'sound_effect' ? (
              <div className="flex flex-col gap-2 w-full relative">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-black text-emerald-900 uppercase tracking-wider">
                    Sound Effects
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600">
                    10 Sounds
                  </span>
                </div>

                {/* 5x2 matrix of 10 sound effects */}
                <div className="grid grid-cols-5 gap-2 p-1.5 bg-emerald-100/60 rounded-2xl border border-emerald-300 shadow-inner">
                  {SOUND_EFFECTS.map((sound) => {
                    const isSelected = (value || 'pop') === sound.id;
                    return (
                      <div key={sound.id} className="relative flex items-center justify-center">
                        <motion.button
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredSound({
                              id: sound.id,
                              name: sound.name,
                              x: rect.left + rect.width / 2,
                              y: rect.top
                            });
                          }}
                          onMouseLeave={() => setHoveredSound(null)}
                          onClick={() => {
                            playSoundEffect(sound.id);
                            setValue(sound.id);
                            onConfirm(sound.id);
                            setHoveredSound(null);
                            onClose();
                          }}
                          className={`w-[46px] h-[46px] rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer border-2 relative ${
                            isSelected
                              ? 'bg-emerald-500 text-white border-emerald-700 shadow-lg ring-2 ring-emerald-400 scale-105'
                              : `${sound.bgColor} ${sound.borderColor} shadow-sm hover:shadow-md`
                          }`}
                          title={sound.name}
                        >
                          {renderSoundIcon(
                            sound.iconName, 
                            `w-6 h-6 stroke-[2.5] ${isSelected ? 'text-white' : sound.textColor}`
                          )}
                        </motion.button>
                      </div>
                    );
                  })}
                </div>

                {/* Floating Hover Tooltip positioned right above the hovered sound button */}
                {hoveredSound && (
                  <div 
                    className="fixed pointer-events-none z-[999999] whitespace-nowrap text-[12px] font-black px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white shadow-2xl flex items-center gap-1 animate-in fade-in zoom-in-95 duration-100"
                    style={{
                      left: `${hoveredSound.x}px`,
                      top: `${hoveredSound.y - 8}px`,
                      transform: 'translate(-50%, -100%)',
                    }}
                  >
                    <span>{hoveredSound.name}</span>
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45" />
                  </div>
                )}
              </div>
            ) : mode === 'character' ? (
              <div className="flex flex-col gap-1 w-full min-w-[200px]">
                <div className="flex flex-wrap gap-2.5 p-1 max-w-[280px] justify-center">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setValue('any');
                      onConfirm('any');
                      onClose();
                    }}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-[16px] border-2 transition-all text-center w-20 h-20 shrink-0 ${
                      value === 'any'
                        ? 'bg-white border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/20'
                        : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-sm'
                    }`}
                  >
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center mb-1 text-orange-500">
                      <Rocket className="w-6 h-6" />
                    </div>
                    <div className="text-[10px] font-black text-slate-700 truncate w-full">
                      All characters
                    </div>
                  </motion.button>

                  {characters?.filter(c => c.id !== activeCharacterId).map((char) => (
                    <motion.button
                      key={char.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setValue(char.id);
                        onConfirm(char.id);
                        onClose();
                      }}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-[16px] border-2 transition-all text-center w-20 h-20 shrink-0 ${
                        value === char.id
                          ? 'bg-white border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/20'
                          : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-sm'
                      }`}
                    >
                      <div className="w-10 h-10 p-0.5 flex items-center justify-center mb-1 overflow-hidden shrink-0">
                        {char.spriteUrl ? (
                          <img src={char.spriteUrl} alt={char.name} className="max-w-full max-h-full object-contain pointer-events-none select-none" />
                        ) : (
                          <Rocket className="w-6 h-6 text-sky-500" />
                        )}
                      </div>
                      <div className="text-[10px] font-black text-slate-700 truncate w-full">
                        {char.name}
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : mode === 'message_color' ? (
              <div className="bg-[#ffcc00] p-3 rounded-[32px] shadow-inner border-2 border-[#e6b800]">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'orange', cap: 'Orange' },
                    { val: 'red', cap: 'Red' },
                    { val: 'yellow', cap: 'Yellow' },
                    { val: 'green', cap: 'Green' },
                    { val: 'blue', cap: 'Blue' },
                    { val: 'purple', cap: 'Purple' },
                  ].map((item) => {
                    const isSelected = value === item.val;
                    return (
                      <motion.button
                        key={item.val}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setValue(item.val);
                          onConfirm(item.val);
                          onClose();
                        }}
                        className={`flex items-center justify-center p-1 rounded-[18px] transition-all w-[76px] h-[76px] shrink-0 ${
                          isSelected
                            ? 'bg-[#ffe066] border-2 border-white shadow-md scale-105'
                            : 'bg-[#ffdb4d] border-2 border-[#e6b800] hover:bg-[#ffe066]'
                        }`}
                      >
                        <div className="w-14 h-14 flex items-center justify-center overflow-hidden shrink-0">
                          <img 
                            src={getAssetUrl(`/icons/LetterGet_${item.cap}.svg`)} 
                            alt={item.val} 
                            className="max-w-full max-h-full object-contain pointer-events-none select-none drop-shadow-sm" 
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'scene' ? (
              <div className="flex flex-col gap-2 w-full">
                <div className="text-xs font-black text-slate-500 uppercase tracking-wider mb-1 px-1">
                  Select Target Scene
                </div>
                <div className="grid grid-cols-3 gap-3 p-1 max-h-[300px] overflow-y-auto kid-scrollbar">
                  {scenes.map((scene, index) => {
                    const sceneNumber = index + 1;
                    const isSelected = value === String(sceneNumber);
                    return (
                      <motion.button
                        key={scene.id}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setValue(String(sceneNumber));
                          onConfirm(String(sceneNumber));
                          onClose();
                        }}
                        className={`flex flex-col items-center p-1.5 rounded-[16px] border-2 transition-all ${
                          isSelected
                            ? 'bg-white border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/20'
                            : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-sm'
                        }`}
                      >
                        <SceneThumbnail 
                          scene={scene} 
                          sceneNumber={sceneNumber}
                          size="small"
                          className="mb-1"
                        />
                        <div className="text-[10px] font-black text-slate-700">
                          Scene {sceneNumber}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'speed' ? (
              <div className="flex gap-1.5 w-full justify-between items-center">
                {[
                  { val: '1', icon: getAssetUrl('/icons/speed0.svg'), label: 'Slow' },
                  { val: '2', icon: getAssetUrl('/icons/speed1.svg'), label: 'Normal' },
                  { val: '3', icon: getAssetUrl('/icons/speed2.svg'), label: 'Fast' }
                ].map((speed) => {
                  const isSelected = value === speed.val;
                  return (
                    <motion.button
                      key={speed.val}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setValue(speed.val);
                        onConfirm(speed.val);
                        onClose();
                      }}
                      className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all ${
                        isSelected 
                          ? 'bg-[#ffb330] border-2 border-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.15)] scale-105' 
                          : 'bg-[#e68a00]/40 hover:bg-[#e68a00]/60 border-2 border-transparent'
                      }`}
                      title={speed.label}
                    >
                      <img src={speed.icon} alt={speed.label} className="w-11 h-11 pointer-events-none select-none filter drop-shadow-sm" />
                    </motion.button>
                  );
                })}
              </div>
            ) : mode === 'TILT' ? (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="text-[11px] font-bold text-amber-800 px-0.5 leading-none">
                  倾斜
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {TILT_OPTIONS.map((option) => {
                    const isSelected = value === option.id;
                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        title={option.shortLabel}
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setValue(option.id);
                          onConfirm(option.id);
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-center p-1.5 rounded-xl border-2 transition-all cursor-pointer h-14",
                          isSelected
                            ? "bg-white border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/25"
                            : "bg-white hover:bg-orange-50 border-slate-200"
                        )}
                      >
                        <img
                          src={getAssetUrl(option.icon)}
                          alt={option.shortLabel}
                          className="w-11 h-11 object-contain pointer-events-none select-none"
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'PHOTO' ? (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="text-[11px] font-bold text-amber-800 px-0.5 leading-none">
                  光电
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {PHOTO_OPTIONS.map((option) => {
                    const isSelected = (value || 'near') === option.id;
                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        title={option.shortLabel}
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setValue(option.id);
                          onConfirm(option.id);
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-center p-1 rounded-xl border-2 transition-all cursor-pointer h-13",
                          isSelected
                            ? "bg-white border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/25"
                            : "bg-white hover:bg-orange-50 border-slate-200"
                        )}
                      >
                        <img
                          src={getAssetUrl(option.icon)}
                          alt={option.shortLabel}
                          className="w-10 h-10 object-contain pointer-events-none select-none"
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'voice_cmd' ? (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="flex items-center gap-1 text-[11px] font-bold text-amber-800 px-0.5 leading-none">
                  <Mic className="w-3 h-3" />
                  <span>语音</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {VOICE_COMMANDS.map((cmd) => {
                    const isSelected = (value || '0x24').toLowerCase() === cmd.hex.toLowerCase();
                    return (
                      <motion.button
                        key={cmd.hex}
                        type="button"
                        title={cmd.shortLabel}
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setValue(cmd.hex);
                          onConfirm(cmd.hex);
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-center h-11 rounded-xl border-2 transition-all cursor-pointer",
                          isSelected
                            ? "bg-amber-400 text-white border-amber-600 shadow-md"
                            : "bg-white hover:bg-amber-50 text-slate-700 border-slate-200"
                        )}
                      >
                        <VoiceCommandIcon hex={cmd.hex} className="w-5 h-5" />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'hw_button' ? (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="text-[11px] font-bold text-amber-800 px-0.5 leading-none">
                  按键
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BUTTON_OPTIONS.map((opt) => {
                    const isSelected = (value || '1:0') === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        title={opt.shortLabel}
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setValue(opt.id);
                          onConfirm(opt.id);
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-center p-1 h-12 rounded-xl border-2 transition-all cursor-pointer",
                          isSelected
                            ? "bg-amber-100 border-[#ff9900] shadow-md ring-2 ring-[#ff9900]/25"
                            : "bg-white hover:bg-amber-50 border-slate-200"
                        )}
                      >
                        <PhysicalButtonIcon
                          buttonIndex={opt.buttonIndex}
                          pressed={opt.state === 0}
                          className="w-9 h-9"
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : mode === 'motor_single' ? (
              (() => {
                const parsed = parseSingleMotorParam(value);
                const updateMotor = (dir: MotorDirection, speed: number) => {
                  setValue(encodeSingleMotorParam(dir, speed));
                };
                return (
                  <div className="flex flex-col gap-2 w-full">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[11px] font-bold text-emerald-900 leading-none">
                        {title || '电机'}
                      </span>
                      <span className="font-mono font-black text-emerald-700 text-xs leading-none">
                        {parsed.speed}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateMotor(1, parsed.speed)}
                        className={cn(
                          "py-1.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center",
                          parsed.dir === 1
                            ? "bg-emerald-500 text-white border-emerald-700 shadow"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50"
                        )}
                      >
                        <RotateCw className="w-4 h-4 stroke-[2.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMotor(2, parsed.speed)}
                        className={cn(
                          "py-1.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center",
                          parsed.dir === 2
                            ? "bg-emerald-500 text-white border-emerald-700 shadow"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50"
                        )}
                      >
                        <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>

                    <div className="bg-white rounded-xl p-2 border border-emerald-200 flex flex-col gap-1.5">
                      <input
                        type="range"
                        min={0}
                        max={255}
                        value={parsed.speed}
                        onChange={(e) => updateMotor(parsed.dir, parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                      <div className="flex gap-1">
                        {[0, 100, 180, 255].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateMotor(parsed.dir, preset)}
                            className={cn(
                              "flex-1 py-0.5 rounded-md text-[10px] font-black border cursor-pointer",
                              parsed.speed === preset
                                ? "bg-emerald-500 text-white border-emerald-600"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50"
                            )}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onConfirm(encodeSingleMotorParam(parsed.dir, parsed.speed));
                        onClose();
                      }}
                      className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow cursor-pointer"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                );
              })()
            ) : mode === 'motor_dual' ? (
              (() => {
                const parsed = parseDualMotorParam(value);
                const updateDual = (m1Dir: MotorDirection, m1Speed: number, m2Dir: MotorDirection, m2Speed: number) => {
                  setValue(encodeDualMotorParam(m1Dir, m1Speed, m2Dir, m2Speed));
                };
                return (
                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="text-[11px] font-bold text-emerald-900 px-0.5 leading-none">
                      双电机
                    </div>

                    {/* 图标化快捷预设 */}
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { key: 'fwd', icon: <ArrowUp className="w-4 h-4 stroke-[2.5]" />, d1: 1 as MotorDirection, s1: 180, d2: 1 as MotorDirection, s2: 180 },
                        { key: 'bwd', icon: <ArrowDown className="w-4 h-4 stroke-[2.5]" />, d1: 2 as MotorDirection, s1: 180, d2: 2 as MotorDirection, s2: 180 },
                        { key: 'left', icon: <RotateCcw className="w-4 h-4 stroke-[2.5]" />, d1: 2 as MotorDirection, s1: 150, d2: 1 as MotorDirection, s2: 150 },
                        { key: 'right', icon: <RotateCw className="w-4 h-4 stroke-[2.5]" />, d1: 1 as MotorDirection, s1: 150, d2: 2 as MotorDirection, s2: 150 },
                        { key: 'stop', icon: <OctagonX className="w-4 h-4 stroke-[2.5] text-rose-500" />, d1: 1 as MotorDirection, s1: 0, d2: 1 as MotorDirection, s2: 0 },
                      ].map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => updateDual(p.d1, p.s1, p.d2, p.s2)}
                          className="py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center cursor-pointer shadow-xs"
                        >
                          {p.icon}
                        </button>
                      ))}
                    </div>

                    {/* M1 */}
                    <div className="bg-white rounded-xl px-2 py-1.5 border border-emerald-200 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-emerald-800">M1</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateDual(1, parsed.m1Speed, parsed.m2Dir, parsed.m2Speed)}
                            className={cn(
                              "p-1 rounded cursor-pointer",
                              parsed.m1Dir === 1 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            <RotateCw className="w-3 h-3 stroke-[2.6]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDual(2, parsed.m1Speed, parsed.m2Dir, parsed.m2Speed)}
                            className={cn(
                              "p-1 rounded cursor-pointer",
                              parsed.m1Dir === 2 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            <RotateCcw className="w-3 h-3 stroke-[2.6]" />
                          </button>
                          <span className="font-mono font-black text-emerald-700 w-7 text-right">{parsed.m1Speed}</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={255}
                        value={parsed.m1Speed}
                        onChange={(e) => updateDual(parsed.m1Dir, parseInt(e.target.value, 10), parsed.m2Dir, parsed.m2Speed)}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>

                    {/* M2 */}
                    <div className="bg-white rounded-xl px-2 py-1.5 border border-emerald-200 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-emerald-800">M2</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateDual(parsed.m1Dir, parsed.m1Speed, 1, parsed.m2Speed)}
                            className={cn(
                              "p-1 rounded cursor-pointer",
                              parsed.m2Dir === 1 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            <RotateCw className="w-3 h-3 stroke-[2.6]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDual(parsed.m1Dir, parsed.m1Speed, 2, parsed.m2Speed)}
                            className={cn(
                              "p-1 rounded cursor-pointer",
                              parsed.m2Dir === 2 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
                            )}
                          >
                            <RotateCcw className="w-3 h-3 stroke-[2.6]" />
                          </button>
                          <span className="font-mono font-black text-emerald-700 w-7 text-right">{parsed.m2Speed}</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={255}
                        value={parsed.m2Speed}
                        onChange={(e) => updateDual(parsed.m1Dir, parsed.m1Speed, parsed.m2Dir, parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onConfirm(encodeDualMotorParam(parsed.m1Dir, parsed.m1Speed, parsed.m2Dir, parsed.m2Speed));
                        onClose();
                      }}
                      className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow cursor-pointer"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                );
              })()
            ) : mode === 'led_color' ? (
              <div className="flex flex-col gap-1.5 w-full">
                <div className="text-[11px] font-bold text-emerald-900 px-0.5 leading-none">
                  灯光
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {LED_COLORS.map((c) => {
                    const isSelected = String(c.code) === (value || '2');
                    return (
                      <motion.button
                        key={c.code}
                        type="button"
                        title={c.name}
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          setValue(String(c.code));
                          onConfirm(String(c.code));
                          onClose();
                        }}
                        className={cn(
                          "flex items-center justify-center h-11 rounded-xl border-2 transition-all cursor-pointer bg-white",
                          isSelected
                            ? "border-emerald-600 shadow-md ring-2 ring-emerald-400/40 scale-105"
                            : "hover:bg-emerald-50 border-slate-200"
                        )}
                      >
                        <div
                          className="w-7 h-7 rounded-full border-2 border-slate-300 shadow-inner relative flex items-center justify-center"
                          style={{ backgroundColor: c.swatch }}
                        >
                          {c.code === 0x00 && (
                            <span className="w-5 h-0.5 bg-rose-400 rotate-45 block rounded-full" />
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* Compact Display input screen */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 flex items-center justify-center min-h-[40px] relative shadow-inner">
                  {mode === 'number' && (
                    <span className="text-2xl font-extrabold text-slate-700 tracking-wider">
                      {value}
                    </span>
                  )}
                  {mode === 'text' && (
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full text-center bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-700 focus:outline-none focus:border-orange-400 transition-colors"
                      placeholder="Type message..."
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleConfirm();
                      }}
                    />
                  )}
                </div>

                {/* Custom Grid / Elements for Keypads */}
                {mode === 'number' && (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num, i) => (
                        <motion.button
                          key={num}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleNumberClick(String(num))}
                          className={`h-9 rounded-lg font-extrabold text-lg flex items-center justify-center border-b-2 active:border-b-0 ${keyColors[i]}`}
                        >
                          {num}
                        </motion.button>
                      ))}

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleDelete}
                        className="h-9 rounded-lg bg-rose-400 hover:bg-rose-500 text-white border-b-2 border-rose-500/20 flex items-center justify-center active:border-b-0"
                      >
                        <Delete className="w-5 h-5" />
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleNumberClick('0')}
                        className="h-9 rounded-lg bg-amber-400 hover:bg-amber-500 text-white border-b-2 border-amber-500/20 flex items-center justify-center active:border-b-0 font-extrabold text-lg"
                      >
                        0
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleConfirm}
                        className="h-9 rounded-lg bg-emerald-400 hover:bg-emerald-500 text-white border-b-2 border-emerald-500/20 flex items-center justify-center active:border-b-0"
                      >
                        <Check className="w-5 h-5 stroke-[3]" />
                      </motion.button>
                    </div>
                  </div>
                )}

                {mode === 'text' && (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-1 max-h-[105px] overflow-y-auto p-1 bg-slate-50 rounded-lg border border-slate-100">
                      {PRESET_PHRASES.map((phrase) => (
                        <motion.button
                          key={phrase}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setValue(phrase)}
                          className="py-1 px-1.5 bg-white hover:bg-orange-50 border border-slate-200 hover:border-orange-200 rounded-md font-bold text-[11px] text-slate-700 shadow-xs transition-colors text-center truncate"
                        >
                          {phrase}
                        </motion.button>
                      ))}
                    </div>

                    <div className="flex gap-1.5 pt-1.5 border-t border-slate-100">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={handleConfirm}
                        className="flex-1 py-2 bg-gradient-to-r from-orange-400 to-amber-400 text-white font-extrabold text-xs rounded-lg flex items-center justify-center gap-1 shadow-sm"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        OK
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={onClose}
                        className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-lg flex items-center justify-center"
                      >
                        Cancel
                      </motion.button>
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </div>
    </AnimatePresence>
  );
}
