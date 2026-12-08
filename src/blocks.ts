export const TRIGGER_BLOCK_TYPES: BlockType[] = [//定义帽子块，不允许前面接积木块
  'START_FLAG',
  'START_TOUCH',
  'START_BUMP',
  'START_GET_MESSAGE',
  'TILT_BACK',
  'DIS_SENSOR',
  'START_VOICE',
  'START_BUTTON'
];

export const isTriggerBlock = (type: BlockType): boolean => TRIGGER_BLOCK_TYPES.includes(type);

export const HARDWARE_SENSOR_TRIGGER_BLOCKS: BlockType[] = [
  'TILT_BACK',
  'DIS_SENSOR',
  'START_BUTTON',
  'START_VOICE'
];

export const isHardwareSensorTriggerBlock = (type: BlockType): boolean =>
  HARDWARE_SENSOR_TRIGGER_BLOCKS.includes(type);

export const END_BLOCK_TYPES: BlockType[] = [
  'END',
  'REPEAT_FOREVER',
  'GOTO_PAGE'
];

export const isEndBlock = (type: BlockType): boolean => END_BLOCK_TYPES.includes(type);

export type BlockCategory = 'EVENTS' | 'MOTION' | 'LOOKS' | 'SOUND' | 'CONTROL' | 'END' | 'MOTOR';

export type BlockType = 
  | 'START_FLAG'
  | 'START_TOUCH'
  | 'START_BUMP'
  | 'START_GET_MESSAGE'
  | 'SEND_MESSAGE'
  | 'TILT_BACK'
  | 'DIS_SENSOR'
  | 'START_VOICE'
  | 'START_BUTTON'
  | 'MOVE_RIGHT'
  | 'MOVE_LEFT'
  | 'MOVE_UP'
  | 'MOVE_DOWN'
  | 'TURN_RIGHT'
  | 'TURN_LEFT'
  | 'HOP'
  | 'GO_HOME'
  | 'SAY'
  | 'GROW'
  | 'SHRINK'
  | 'RESET_SIZE'
  | 'HIDE'
  | 'SHOW'
  | 'POP'
  | 'PLAY_RECORDED'
  | 'PLAY_ANIMAL'
  | 'PLAY_VEHICLE'
  | 'PLAY_SPECIAL_SFX'
  | 'WAIT'
  | 'STOP'
  | 'SET_SPEED'
  | 'REPEAT'
  | 'REPEAT_FOREVER'
  | 'END'
  | 'GOTO_PAGE'
  | 'MOTOR_SPEED'
  | 'MOTOR_M1'
  | 'MOTOR_M2'
  | 'MOTOR_FORWARD'
  | 'MOTOR_BACKWARD'
  | 'MOTOR_LEFT'
  | 'MOTOR_RIGHT'
  | 'MOTOR_STOP'
  | 'LED_COLOR';

export interface BlockDef {
  type: BlockType;
  category: BlockCategory;
  color: string;
  textColor: string;
  icon: string;
}

//模块定义
export const BLOCK_DEFS: Record<BlockType, BlockDef> = {
  // EVENTS (Yellow)
  START_FLAG: { type: 'START_FLAG', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/greenFlag.svg' },
  START_TOUCH: { type: 'START_TOUCH', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/OnTouch.svg' },
  START_BUMP: { type: 'START_BUMP', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/Bump.svg' },
  START_GET_MESSAGE: { type: 'START_GET_MESSAGE', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/LetterGet_Orange.svg' },
  SEND_MESSAGE: { type: 'SEND_MESSAGE', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/LetterSend_Orange.svg' },
  TILT_BACK: { type: 'TILT_BACK', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/tilt-b.svg' },
  DIS_SENSOR: { type: 'DIS_SENSOR', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/light-n.svg' },
  START_VOICE: { type: 'START_VOICE', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/voice-jump.svg' },
  START_BUTTON: { type: 'START_BUTTON', category: 'EVENTS', color: 'bg-[#ffc600]', textColor: 'text-[#ffc600]', icon: '/icons/button-1.svg' },

  // MOTION (Blue)
  MOVE_RIGHT: { type: 'MOVE_RIGHT', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Foward.svg' },
  MOVE_LEFT: { type: 'MOVE_LEFT', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Back.svg' },
  MOVE_UP: { type: 'MOVE_UP', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Up.svg' },
  MOVE_DOWN: { type: 'MOVE_DOWN', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Down.svg' },
  TURN_RIGHT: { type: 'TURN_RIGHT', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Right.svg' },
  TURN_LEFT: { type: 'TURN_LEFT', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Left.svg' },
  HOP: { type: 'HOP', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Hop.svg' },
  GO_HOME: { type: 'GO_HOME', category: 'MOTION', color: 'bg-[#3373cc]', textColor: 'text-[#3373cc]', icon: '/icons/Home.svg' },
  
  // LOOKS (Purple)
  SAY: { type: 'SAY', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Say.svg' },
  GROW: { type: 'GROW', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Grow.svg' },
  SHRINK: { type: 'SHRINK', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Shrink.svg' },
  RESET_SIZE: { type: 'RESET_SIZE', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Reset.svg' },
  HIDE: { type: 'HIDE', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Disappear.svg' },
  SHOW: { type: 'SHOW', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/Appear.svg' },

  // SOUND (Green)
  POP: { type: 'POP', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/Speaker.svg' },
  PLAY_RECORDED: { type: 'PLAY_RECORDED', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/Microphone.svg' },
  PLAY_ANIMAL: { type: 'PLAY_ANIMAL', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/animal-dog.svg' },
  PLAY_VEHICLE: { type: 'PLAY_VEHICLE', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/vehicle-car.svg' },
  PLAY_SPECIAL_SFX: { type: 'PLAY_SPECIAL_SFX', category: 'SOUND', color: 'bg-[#4cc14d]', textColor: 'text-[#4cc14d]', icon: '/icons/sfx-victory.svg' },

  // CONTROL (Orange)
  WAIT: { type: 'WAIT', category: 'CONTROL', color: 'bg-[#ff9900]', textColor: 'text-[#ff9900]', icon: '/icons/Wait.svg' },
  STOP: { type: 'STOP', category: 'CONTROL', color: 'bg-[#ff9900]', textColor: 'text-[#ff9900]', icon: '/icons/Stop.svg' },
  SET_SPEED: { type: 'SET_SPEED', category: 'CONTROL', color: 'bg-[#ff9900]', textColor: 'text-[#ff9900]', icon: '/icons/speed1.svg' },
  REPEAT: { type: 'REPEAT', category: 'CONTROL', color: 'bg-[#ff9900]', textColor: 'text-[#ff9900]', icon: '/icons/Repeat.svg' },

  // END (Red)
  REPEAT_FOREVER: { type: 'REPEAT_FOREVER', category: 'END', color: 'bg-[#ff4d4d]', textColor: 'text-[#ff4d4d]', icon: '/icons/Forever.svg' },
  END: { type: 'END', category: 'END', color: 'bg-[#ff4d4d]', textColor: 'text-[#ff4d4d]', icon: '' },
  GOTO_PAGE: { type: 'GOTO_PAGE', category: 'END', color: 'bg-[#ff4d4d]', textColor: 'text-[#ff4d4d]', icon: '' },

  // MOTOR / ROBOT HARDWARE (Teal)
  MOTOR_SPEED: { type: 'MOTOR_SPEED', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-speed.svg' },
  MOTOR_M1: { type: 'MOTOR_M1', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-m1-fwd.svg' },
  MOTOR_M2: { type: 'MOTOR_M2', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-m2-fwd.svg' },
  MOTOR_FORWARD: { type: 'MOTOR_FORWARD', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-forward.svg' },
  MOTOR_BACKWARD: { type: 'MOTOR_BACKWARD', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-backward.svg' },
  MOTOR_LEFT: { type: 'MOTOR_LEFT', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-left.svg' },
  MOTOR_RIGHT: { type: 'MOTOR_RIGHT', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-right.svg' },
  MOTOR_STOP: { type: 'MOTOR_STOP', category: 'MOTOR', color: 'bg-[#0ca678]', textColor: 'text-[#0ca678]', icon: '/icons/motor-stop.svg' },
  LED_COLOR: { type: 'LED_COLOR', category: 'LOOKS', color: 'bg-[#9966ff]', textColor: 'text-[#9966ff]', icon: '/icons/led-red.svg' },
};

export interface BlockInstance {
  id: string;
  type: BlockType;
  children?: BlockInstance[];
  times?: number;
  text?: string;
}

export interface Stack {
  id: string;
  x: number;
  y: number;
  blocks: BlockInstance[];
}
