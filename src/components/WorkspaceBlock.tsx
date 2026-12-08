import React from 'react';
import { BlockInstance, BlockType, BLOCK_DEFS, isTriggerBlock } from '../blocks';
import { VisualBlock } from './VisualBlock';
import { KeypadMode } from './KidKeypad';
import { cn } from '../lib/utils';
import { getAssetUrl } from '../utils/assets';
import { SOUND_EFFECTS } from '../utils/soundEffects';
import {
  parseMotorAction,
  DEFAULT_MOTOR_SPEED_LEVEL,
  clampMotorSpeedLevel,
} from '../lib/icqbotProtocol';

interface Character {
  id: string;
  name: string;
  spriteUrl: string;
}

interface WorkspaceBlockProps {
  stackId: string;
  block: BlockInstance;
  onDragStart: (e: React.PointerEvent, stackId: string, blockId: string) => void;
  onBlockClick?: (stackId: string, blockId: string) => void;
  isActive: boolean;
  onTimesChange: (id: string, times: number) => void;
  onTextChange?: (id: string, text: string) => void;
  onOpenKeypad?: (
    mode: KeypadMode,
    title: string,
    initialValue: string,
    onConfirm: (val: string) => void,
    anchorRect?: DOMRect
  ) => void;
  onDelete: (id: string) => void;
  isDragging?: boolean;
  isFirst?: boolean;
  characters?: Character[];
  activeCharacterId?: string;
  scenes?: any[];
}

const getDefaultValue = (type: BlockType): number => {
  if (type === 'HOP') return 2;
  if (type === 'WAIT') return 10;
  if (type === 'SET_SPEED') return 2;
  if (type === 'GOTO_PAGE') return 2;
  if (type === 'LED_COLOR') return 2;
  if (type === 'MOTOR_SPEED') return DEFAULT_MOTOR_SPEED_LEVEL;
  return 1;
};

export const WorkspaceBlock: React.FC<WorkspaceBlockProps> = ({ 
  stackId, 
  block, 
  onDragStart,
  onBlockClick, 
  isActive, 
  onTimesChange, 
  onTextChange,
  onOpenKeypad,
  onDelete, 
  isDragging,
  isFirst = false,
  characters,
  activeCharacterId,
  scenes = []
}) => {
  if (block.type === 'REPEAT') {
    return (
      <div 
        className={cn(
          "flex items-stretch relative touch-none transition-all duration-150", 
          isDragging ? "opacity-50" : "",
          !isFirst && "-ml-[10px]",
          isActive ? "drop-shadow-[0_0_12px_rgba(253,224,71,1)] scale-105 z-40" : "drop-shadow-sm"
        )}
        onPointerDown={(e) => {
          e.stopPropagation();
          onDragStart(e, stackId, block.id);
        }}
      >
        {isFirst && (
          <div 
            className="block-socket pointer-events-none absolute top-0 -left-4 w-8 h-full" 
            data-container-id={stackId} 
            data-after-id={`prepend-${stackId}`}
          ></div>
        )}
        <div className="w-[12px] flex flex-col shrink-0">
          <svg className="shrink-0 h-16 w-[12px] text-[#ff9900]" viewBox="0 0 12 64" fill="currentColor" preserveAspectRatio="none">
            <path d="M 8 0 L 12 0 L 12 64 L 0 64 L 0 42 A 10 10 0 0 0 0 22 L 0 8 A 8 8 0 0 1 8 0 Z" />
          </svg>
          <div className="flex-1 bg-[#ff9900] w-[12px] rounded-bl-[8px]"></div>
        </div>
        <div className="flex bg-[#ff9900] py-0 gap-1 items-start overflow-visible">
          <div className="flex flex-col items-center justify-center w-[58px] shrink-0 gap-1 h-16 overflow-visible">
            <img src={getAssetUrl("/icons/Repeat.svg")} className="w-[48px] h-[48px] pointer-events-none select-none drop-shadow-md shrink-0 max-w-none z-10" />
            <div 
               className="w-8 text-center rounded bg-[#fff0e6] text-[#cc7a00] font-bold text-xs py-0.5 cursor-text select-none hover:bg-orange-100 transition-colors border border-transparent hover:border-[#cc7a00]/30 shadow-sm shrink-0 z-10"
               onPointerDown={(e) => e.stopPropagation()}
               onClick={(e) => { 
                 e.stopPropagation(); 
                 const currentVal = block.times || 4;
                 const rect = e.currentTarget.getBoundingClientRect();
                 if (onOpenKeypad) {
                   onOpenKeypad('number', 'Select Repeats', String(currentVal), (val) => {
                     onTimesChange(block.id, parseInt(val) || 4);
                   }, rect);
                 }
               }}
            >
               {block.times || 4}
            </div>
          </div>
          <div className="flex items-start bg-[#e68a00]/40 rounded-lg min-w-[60px] min-h-[51px] mt-[6px] p-1 gap-0 border-2 border-dashed border-[#e68a00] shadow-inner mr-1 relative">
             {block.children && block.children.length > 0 ? (
                block.children.map((child, index) => (
                   <WorkspaceBlock 
                      key={child.id} 
                      stackId={stackId} 
                      block={child} 
                      onDragStart={onDragStart}
                      onBlockClick={onBlockClick}
                      isActive={isActive}
                      onTimesChange={onTimesChange}
                      onTextChange={onTextChange}
                      onOpenKeypad={onOpenKeypad}
                      onDelete={onDelete}
                      isFirst={index === 0}
                   />
                ))
             ) : (
                <div className="w-full h-full min-w-[40px] min-h-[51px] opacity-50 bg-white/20 rounded"></div>
             )}
             
             {/* Socket for INSIDE the repeat block */}
             <div className="block-socket pointer-events-none absolute top-0 left-0 w-full h-full" data-container-id={stackId} data-after-id={`repeat-inner-${block.id}`}></div>
          </div>
        </div>
        <div className="w-[20px] flex flex-col shrink-0 relative">
          <svg className="shrink-0 h-16 w-[20px] text-[#ff9900]" viewBox="0 0 20 64" fill="currentColor" preserveAspectRatio="none">
            <path d="M 0 0 L 2 0 A 8 8 0 0 1 10 8 L 10 22 A 10 10 0 0 1 10 42 L 10 56 A 8 8 0 0 1 2 64 L 0 64 Z" />
          </svg>
          <div className="flex-1 bg-[#ff9900] w-[10px] rounded-br-[8px]"></div>
          {/* Socket for AFTER the repeat block */}
          <div className="block-socket pointer-events-none absolute top-0 -right-4 w-8 h-full" data-container-id={stackId} data-after-id={block.id}></div>
        </div>
      </div>
    );
  }

  const hasNumericParam = [
    'MOVE_RIGHT', 'MOVE_LEFT', 'MOVE_UP', 'MOVE_DOWN',
    'TURN_RIGHT', 'TURN_LEFT',
    'HOP', 'GROW', 'SHRINK', 'WAIT'
  ].includes(block.type);

  const hasTextParam = block.type === 'SAY';
  const hasSpeedParam = block.type === 'SET_SPEED';
  const hasCharacterParam = block.type === 'START_BUMP' && (characters?.length || 0) > 1;
  const hasMessageParam = ['START_GET_MESSAGE', 'SEND_MESSAGE'].includes(block.type);
  const hasSceneParam = block.type === 'GOTO_PAGE';
  const hasSoundParam = block.type === 'POP';
  const hasAnimalParam = block.type === 'PLAY_ANIMAL';
  const hasVehicleParam = block.type === 'PLAY_VEHICLE';
  const hasSpecialSfxParam = block.type === 'PLAY_SPECIAL_SFX';
  const hasTiltParam = block.type === 'TILT_BACK';
  const hasPhotoParam = block.type === 'DIS_SENSOR';
  const hasVoiceParam = block.type === 'START_VOICE';
  const hasButtonParam = block.type === 'START_BUTTON';
  const hasSingleMotorParam = block.type === 'MOTOR_M1' || block.type === 'MOTOR_M2';
  const hasMotorSpeedParam = block.type === 'MOTOR_SPEED';
  const hasLedParam = block.type === 'LED_COLOR';

  const hasAnyParam =
    hasNumericParam ||
    hasTextParam ||
    hasSpeedParam ||
    hasCharacterParam ||
    hasMessageParam ||
    hasSceneParam ||
    hasSoundParam ||
    hasAnimalParam ||
    hasVehicleParam ||
    hasSpecialSfxParam ||
    hasTiltParam ||
    hasPhotoParam ||
    hasVoiceParam ||
    hasButtonParam ||
    hasSingleMotorParam ||
    hasMotorSpeedParam ||
    hasLedParam;

  return (
    <div 
       className={cn(
         "relative touch-none flex flex-col items-center", 
         isDragging ? "opacity-50" : "",
         !isFirst && "-ml-[10px]"
       )}
       onPointerDown={(e) => {
         e.stopPropagation();
         onDragStart(e, stackId, block.id);
       }}
    >
      {isFirst && !isTriggerBlock(block.type) && (
        <div 
          className="block-socket pointer-events-none absolute top-0 -left-4 w-8 h-full" 
          data-container-id={stackId} 
          data-after-id={`prepend-${stackId}`}
        ></div>
      )}
      
      <div className={cn("relative transition-all duration-150", isActive ? "drop-shadow-[0_0_12px_rgba(253,224,71,1)] scale-105 z-40" : "")}>
        <VisualBlock 
          key={`${block.type}-${block.times || ''}-${block.text || ''}`}
          type={block.type} 
          times={block.times} 
          text={block.text} 
          isWorkspace 
          scene={block.type === 'GOTO_PAGE' ? scenes[(block.times || 2) - 1] : undefined}
          className="drop-shadow-md cursor-grab active:cursor-grabbing animate-none" 
        />
        
        {/* Parameter Bubble at the Bottom Center of the block */}
        {hasAnyParam && (
          <div 
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-30 flex justify-center"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {hasNumericParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVal = block.times !== undefined ? block.times : getDefaultValue(block.type);
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('number', 'Select Value', String(currentVal), (val) => {
                      onTimesChange(block.id, parseInt(val) || 1);
                    }, rect);
                  }
                }}
                className="px-2.5 py-0.5 min-w-[24px] text-center bg-white text-slate-800 font-black text-[12px] rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none"
              >
                {block.times !== undefined ? block.times : getDefaultValue(block.type)}
              </div>
            )}

            {hasTextParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentText = block.text || "Hello!";
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('text', 'Write Message', currentText, (val) => {
                      onTextChange?.(block.id, val);
                    }, rect);
                  }
                }}
                className="px-2 py-0.5 max-w-[70px] text-center bg-white text-slate-800 font-bold text-[10px] rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-105 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none truncate"
                title={block.text || "Hello!"}
              >
                {block.text || "Hello!"}
              </div>
            )}

            {hasSpeedParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentSpeed = block.times !== undefined ? block.times : 2;
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('speed', 'Select Speed', String(currentSpeed), (val) => {
                      onTimesChange(block.id, parseInt(val) || 2);
                    }, rect);
                  }
                }}
                className="absolute bottom-2 right-4 cursor-pointer pointer-events-auto select-none hover:scale-110 active:scale-95 transition-all"
              >
                <svg className="w-3 h-3 text-white fill-current" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasCharacterParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVal = block.text || 'any';
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('character', 'Select Character to Touch', currentVal, (val) => {
                      onTextChange?.(block.id, val);
                    }, rect);
                  }
                }}
                className="px-2 py-0.5 min-w-[32px] text-center bg-white text-slate-800 font-bold text-[10px] rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none flex items-center justify-center gap-1.5"
              >
                {(() => {
                  const targetId = block.text || 'any';
                  if (targetId === 'any') {
                    return <div className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />;
                  }
                  const char = characters?.find(c => c.id === targetId);
                  if (char && char.spriteUrl) {
                    return <img src={char.spriteUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0 rounded-full" />;
                  }
                  return <span className="text-[8px] font-black">ALL</span>;
                })()}
                <svg className="w-2 h-2 text-slate-500 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasMessageParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentColor = block.text || 'orange';
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('message_color', 'Select Envelope Color', currentColor, (val) => {
                      onTextChange?.(block.id, val);
                    }, rect);
                  }
                }}
                className="w-7 h-5 bg-white rounded-md shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none flex items-center justify-center"
              >
                <div 
                  className={cn(
                    "w-2.5 h-2.5 rounded-full ml-0.5 shrink-0",
                    block.text === 'red' ? 'bg-red-500' :
                    block.text === 'yellow' ? 'bg-yellow-400' :
                    block.text === 'green' ? 'bg-green-500' :
                    block.text === 'blue' ? 'bg-blue-500' :
                    block.text === 'purple' ? 'bg-purple-500' :
                    'bg-orange-500'
                  )}
                />
                <svg className="w-1.5 h-1.5 text-slate-500 fill-current" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasSceneParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVal = block.times !== undefined ? block.times : 2;
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('scene', 'Select Scene', String(currentVal), (val) => {
                      onTimesChange(block.id, parseInt(val) || 2);
                    }, rect);
                  }
                }}
                className="w-10 h-6 bg-white rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none flex items-center justify-center"
              >
                <div className="flex flex-col items-center justify-center gap-0.5">
                  <span className="text-[10px] font-black leading-none text-slate-700">
                    {block.times || 2}
                  </span>
                  <svg className="w-2.5 h-1.5 text-slate-400 fill-current" viewBox="0 0 10 6">
                    <path d="M0,0 L10,0 L5,6 Z" />
                  </svg>
                </div>
              </div>
            )}

            {hasSoundParam && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  const currentSound = block.text || 'pop';
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (onOpenKeypad) {
                    onOpenKeypad('sound_effect', 'Select Sound Effect', currentSound, (val) => {
                      onTextChange?.(block.id, val);
                    }, rect);
                  }
                }}
                className="px-2 py-0.5 min-w-[36px] max-w-[84px] bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-500 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none flex items-center justify-center gap-1"
                title={SOUND_EFFECTS.find(s => s.id === (block.text || 'pop'))?.name || 'Pop'}
              >
                <span className="text-[10px] font-black text-emerald-800 uppercase tracking-tight truncate">
                  {SOUND_EFFECTS.find(s => s.id === (block.text || 'pop'))?.name || 'Pop'}
                </span>
                <svg className="w-1.5 h-1.5 text-emerald-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasAnimalParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentAnimal = block.text || 'dog';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('animal_sound', '', currentAnimal, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-emerald-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasVehicleParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVehicle = block.text || 'car';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('vehicle_sound', '', currentVehicle, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-emerald-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasSpecialSfxParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentSfx = block.text || 'victory';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('special_sfx', '', currentSfx, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-emerald-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasTiltParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentValue = block.text || 'option_1';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('TILT', '倾斜', currentValue, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-slate-500 fill-current" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasPhotoParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentValue = block.text || 'near';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('PHOTO', '光电', currentValue, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-slate-300 hover:border-orange-400 hover:scale-110 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-slate-500 fill-current" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasVoiceParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentValue = block.text || '0x24';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('voice_cmd', '语音', currentValue, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-emerald-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasButtonParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentValue = block.text || '1:0';
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('hw_button', '按键', currentValue, (val) => {
                    onTextChange?.(block.id, val);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-amber-400 hover:border-orange-500 hover:scale-110 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-amber-700 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasSingleMotorParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const action = parseMotorAction(block.text);
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.(
                    'motor_single',
                    block.type === 'MOTOR_M1' ? '1' : '2',
                    action,
                    (val) => {
                      onTextChange?.(block.id, val);
                    },
                    rect
                  );
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-emerald-700 fill-current" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}

            {hasMotorSpeedParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVal = clampMotorSpeedLevel(block.times !== undefined ? block.times : DEFAULT_MOTOR_SPEED_LEVEL);
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('motor_preset_speed', '', String(currentVal), (val) => {
                    const parsed = parseInt(val, 10);
                    onTimesChange(block.id, Number.isNaN(parsed) ? DEFAULT_MOTOR_SPEED_LEVEL : clampMotorSpeedLevel(parsed));
                  }, rect);
                }}
                className="px-2.5 py-0.5 min-w-[28px] text-center bg-white text-emerald-900 font-black text-[12px] font-mono rounded-full shadow-md border-2 border-emerald-400 hover:border-emerald-600 hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto select-none"
              >
                {clampMotorSpeedLevel(block.times !== undefined ? block.times : DEFAULT_MOTOR_SPEED_LEVEL)}
              </div>
            )}

            {hasLedParam && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  const currentVal = block.times !== undefined ? block.times : 2;
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenKeypad?.('led_color', '灯光', String(currentVal), (val) => {
                    const parsed = parseInt(val, 10);
                    onTimesChange(block.id, Number.isNaN(parsed) ? 0 : parsed);
                  }, rect);
                }}
                className="px-2 py-0.5 bg-white rounded-full shadow-md border-2 border-purple-400 hover:border-purple-600 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto select-none flex items-center gap-1"
              >
                <svg className="w-2 h-2 text-purple-600 fill-current shrink-0" viewBox="0 0 10 6">
                  <path d="M0,0 L10,0 L5,6 Z" />
                </svg>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Socket for AFTER the regular block */}
      {BLOCK_DEFS[block.type]?.category !== 'END' && (
        <div className="block-socket pointer-events-none absolute top-0 -right-4 w-8 h-full" data-container-id={stackId} data-after-id={block.id}></div>
      )}
    </div>
  );
};
