import React from 'react';
import { BLOCK_DEFS, BlockType, BlockCategory, isTriggerBlock } from '../blocks';
import { cn } from '../lib/utils';
import { ArrowUp } from 'lucide-react';
import { getAssetUrl } from '../utils/assets';
import { ANIMAL_SOUNDS, VEHICLE_SOUNDS, SPECIAL_SOUNDS } from '../utils/soundEffects';
import { SceneThumbnail } from './SceneThumbnail';
import {
  LED_COLORS,
  PHOTO_OPTIONS,
  TILT_OPTIONS,
  VOICE_COMMANDS,
  parseMotorAction,
} from '../lib/icqbotProtocol';

const CATEGORY_COLORS: Record<BlockCategory, { bgStart: string; bgEnd: string; border: string; glow: string }> = {
  EVENTS: { bgStart: '#ffe57f', bgEnd: '#ffb300', border: '#fff5cc', glow: 'rgba(255, 198, 0, 0.3)' },
  MOTION: { bgStart: '#6699ff', bgEnd: '#225eb2', border: '#b3ccff', glow: 'rgba(51, 115, 204, 0.3)' },
  LOOKS: { bgStart: '#be9eff', bgEnd: '#6633cc', border: '#e5d9ff', glow: 'rgba(153, 102, 255, 0.3)' },
  SOUND: { bgStart: '#7ee382', bgEnd: '#29912b', border: '#c3f5c5', glow: 'rgba(76, 193, 77, 0.3)' },
  CONTROL: { bgStart: '#ffb347', bgEnd: '#cc6600', border: '#ffe5bf', glow: 'rgba(255, 153, 0, 0.3)' },
  END: { bgStart: '#ff8080', bgEnd: '#cc2222', border: '#ffd9d9', glow: 'rgba(255, 77, 77, 0.3)' },
  MOTOR: {
    bgStart: '#38d9a9',
    bgEnd: '#099268',
    border: '#c3fae8',
    glow: 'rgba(12, 166, 120, 0.35)',
  },
};

interface VisualBlockProps {
  key?: React.Key;
  type: BlockType;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
  times?: number;
  text?: string;
  isWorkspace?: boolean;
  scene?: any;
}

export function VisualBlock({ type, isActive, onClick, className, times, text, isWorkspace, scene }: VisualBlockProps) {
  const def = BLOCK_DEFS[type];
  const colors = CATEGORY_COLORS[def.category] || { bgStart: '#ffe57f', bgEnd: '#ffb300', border: '#fff5cc', glow: 'rgba(255, 198, 0, 0.55)' };

  const isMotion = def.category === 'MOTION';
  const isMotor = def.category === 'MOTOR';
  const isPresetAudioIcon = type === 'PLAY_ANIMAL' || type === 'PLAY_VEHICLE' || type === 'PLAY_SPECIAL_SFX';
  const iconSizeClass = isMotion
    ? "w-[44px] h-[44px]"
    : isMotor
      ? "w-[62px] h-[54px] object-contain"
      : isPresetAudioIcon
        ? "w-[58px] h-[50px] object-contain"
        : "w-[52px] h-[52px]";
  let iconSrc = def.icon ? getAssetUrl(def.icon) : '';

  //根据选择来切换模块的显示图标
  if (type === 'START_GET_MESSAGE') {
    const color = text || 'orange';
    const cap = color.charAt(0).toUpperCase() + color.slice(1);
    iconSrc = getAssetUrl(`/icons/LetterGet_${cap}.svg`);
  } else if (type === 'SEND_MESSAGE') {
    const color = text || 'orange';
    const cap = color.charAt(0).toUpperCase() + color.slice(1);
    iconSrc = getAssetUrl(`/icons/LetterSend_${cap}.svg`);
  } else if (type === 'SET_SPEED') {
    const speedLevel = typeof times === 'number' ? times : (typeof times === 'string' ? parseInt(times) : 2);
    const speedIconIndex = Math.max(0, Math.min(2, speedLevel - 1));
    iconSrc = getAssetUrl(`/icons/speed${speedIconIndex}.svg`);
  } else if (type === 'TILT_BACK') {
    const found = TILT_OPTIONS.find((o) => o.id === (text || 'option_1'));
    iconSrc = getAssetUrl(found?.icon || def.icon);
  } else if (type === 'DIS_SENSOR') {
    const found = PHOTO_OPTIONS.find((o) => o.id === (text || 'near'));
    iconSrc = getAssetUrl(found?.icon || '/icons/light-n.svg');
  } else if (type === 'MOTOR_M1' || type === 'MOTOR_M2') {
    const motorNum = type === 'MOTOR_M1' ? 1 : 2;
    const action = parseMotorAction(text);
    iconSrc = getAssetUrl(`/icons/motor-m${motorNum}-${action}.svg`);
  } else if (type === 'PLAY_ANIMAL') {
    const animal = ANIMAL_SOUNDS.find((a) => a.id === (text || 'dog')) || ANIMAL_SOUNDS[0];
    iconSrc = getAssetUrl(animal.icon);
  } else if (type === 'PLAY_VEHICLE') {
    const vehicle = VEHICLE_SOUNDS.find((v) => v.id === (text || 'car')) || VEHICLE_SOUNDS[0];
    iconSrc = getAssetUrl(vehicle.icon);
  } else if (type === 'PLAY_SPECIAL_SFX') {
    const sfx = SPECIAL_SOUNDS.find((s) => s.id === (text || 'victory')) || SPECIAL_SOUNDS[0];
    iconSrc = getAssetUrl(sfx.icon);
  }

  // Compute a beautiful single path for the puzzle piece background at exactly 90x64 dimensions
  let pathD = "";
  if (isTriggerBlock(type)) {
    // Trigger starting blocks have a large rounded left side and a right bump
    pathD = "M 32,0.5 L 71.5,0.5 A 8,8 0 0,1 79.5,8.5 L 79.5,22 A 10,10 0 0,1 79.5,42 L 79.5,55.5 A 8,8 0 0,1 71.5,63.5 L 32,63.5 A 31.5,31.5 0 0,1 32,0.5 Z";
  } else if (def.category === 'END') {
    // END blocks have left notch and a large rounded right side (D-shape)
    pathD = "M 8.5,0.5 L 48,0.5 A 31.5,31.5 0 0,1 48,63.5 L 8.5,63.5 A 8,8 0 0,1 0.5,55.5 L 0.5,42 A 10,10 0 0,0 0.5,22 L 0.5,8.5 A 8,8 0 0,1 8.5,0.5 Z";
  } else {
    // STANDARD blocks have both left notch and right bump to connect nicely
    pathD = "M 8.5,0.5 L 71.5,0.5 A 8,8 0 0,1 79.5,8.5 L 79.5,22 A 10,10 0 0,1 79.5,42 L 79.5,55.5 A 8,8 0 0,1 71.5,63.5 L 8.5,63.5 A 8,8 0 0,1 0.5,55.5 L 0.5,42 A 10,10 0 0,0 0.5,22 L 0.5,8.5 A 8,8 0 0,1 8.5,0.5 Z";
  }

  const glowStyle = {
    filter: `drop-shadow(0 1px 2px ${colors.glow})` + (isActive ? ` drop-shadow(0 2px 4px ${colors.glow})` : '')
  };

  const renderCustomContent = () => {
    if (type === 'START_VOICE') {
      const targetHex = (text || '0x24').toLowerCase();
      const matched = VOICE_COMMANDS.find((c) => c.hex.toLowerCase() === targetHex) || VOICE_COMMANDS[4];
      return (
        <div className="relative flex items-center justify-center pl-1.5">
          <img
            src={getAssetUrl(matched.icon)}
            alt={matched.shortLabel}
            className="w-[64px] h-[56px] object-contain pointer-events-none select-none drop-shadow-sm"
          />
        </div>
      );
    }

    if (type === 'START_BUTTON') {
      const [btnIdx = '1', btnState = '0'] = (text || '1:0').split(':');
      const iconPath = btnIdx === '2' ? '/icons/button-2.svg' : '/icons/button-1.svg';
      return (
        <div className="relative flex items-center justify-center pl-1.5">
          <img
            src={getAssetUrl(iconPath)}
            alt={`Button ${btnIdx}`}
            className={cn(
              "w-[64px] h-[56px] object-contain pointer-events-none select-none drop-shadow-sm",
              btnState === '1' && "opacity-75"
            )}
          />
          {btnState === '1' && (
            <div className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-amber-500 border border-white flex items-center justify-center shadow-xs">
              <ArrowUp className="w-2.5 h-2.5 text-white stroke-[3]" />
            </div>
          )}
        </div>
      );
    }

    if (type === 'LED_COLOR') {
      const code = times !== undefined ? times : 2;
      const colorDef = LED_COLORS.find((c) => c.code === code) || LED_COLORS[2];
      return (
        <div className="relative flex items-center justify-center">
          <img
            src={getAssetUrl(colorDef.icon)}
            alt={colorDef.enName}
            className="w-[58px] h-[50px] object-contain pointer-events-none select-none drop-shadow-sm"
          />
        </div>
      );
    }

    return null;
  };

  const customContent = renderCustomContent();

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center cursor-pointer transition-transform select-none shrink-0",
        "h-16 w-[90px]",
        isActive ? "scale-110 z-10" : "hover:scale-105",
        className
      )}
    >
      {/* Background SVG - contains the block's body and border */}
      <svg
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
        viewBox="0 0 90 64"
        shapeRendering="geometricPrecision"
        style={glowStyle}
      >
        <defs>
          <linearGradient id={`grad-${def.category}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.bgStart} />
            <stop offset="100%" stopColor={colors.bgEnd} />
          </linearGradient>
        </defs>
        <path
          d={pathD}
          fill={`url(#grad-${def.category})`}
          stroke={colors.border}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>

      {/* Content Layer (Icon) */}
      <div className="relative z-10 flex items-center justify-center w-full h-full pr-1.5">
        {customContent ? (
          customContent
        ) : iconSrc ? (
          <div className="relative">
            <img
              src={iconSrc}
              alt={def.type}
              className={cn("pointer-events-none select-none drop-shadow-sm shrink-0 max-w-none", iconSizeClass)}
            />
            {type === 'PLAY_RECORDED' && times !== undefined && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#2390b5] rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] font-black font-mono shadow-sm">
                {times}
              </div>
            )}
          </div>
        ) : type === 'GOTO_PAGE' ? (
          <SceneThumbnail 
            scene={scene} 
            sceneNumber={times !== undefined ? times : 2} 
          />
        ) : null}
      </div>
    </div>
  );
}
