import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

const DESIGN_MIN_HEIGHT = 1044;
const MAX_UI_SCALE = 0.85;
const MIN_UI_SCALE = 0.5;

let currentUiScale = MAX_UI_SCALE;

export function computeUiScale(): number {
  if (typeof window === "undefined") return MAX_UI_SCALE;
  const h = window.innerHeight || document.documentElement.clientHeight;
  if (!h) return MAX_UI_SCALE;
  const fitted = h / DESIGN_MIN_HEIGHT;
  return Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, Math.floor(fitted * 1000) / 1000));
}

export function getUiScale(): number {
  return currentUiScale;
}

export function syncUiScale(): number {
  currentUiScale = computeUiScale();
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--ui-scale", String(currentUiScale));
  }
  return currentUiScale;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
