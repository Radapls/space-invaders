import { GameObject } from './gameObject';
import { TARGET } from '../config';

export interface Target extends GameObject {
  destroyed: boolean;
  color: string;
}

// fleet formation: fill a row left to right, stacking later rows above it
export const createTarget = (canvas: HTMLCanvasElement, color: string, index: number): Target => {
  const cell = TARGET.WIDTH + TARGET.GAP;
  const columns = Math.floor((canvas.width - TARGET.GAP) / cell);
  const margin = (canvas.width - (columns * cell - TARGET.GAP)) / 2;
  return {
    x: margin + (index % columns) * cell,
    y: TARGET.FRONT_ROW_Y - Math.floor(index / columns) * (TARGET.HEIGHT + TARGET.GAP),
    width: TARGET.WIDTH,
    height: TARGET.HEIGHT,
    destroyed: false,
    color,
  };
};
