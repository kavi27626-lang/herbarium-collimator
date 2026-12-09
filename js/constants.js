/**
 * Shared constants, palette, and configuration for Botanical Collimator.
 */

export const GAME_TITLE = 'BOTANICAL COLLIMATOR';
export const GAME_VERSION = '1.0.0';

export const PALETTE = Object.freeze({
  deepForest: '#102D27',
  botanicalGreen: '#397B58',
  sage: '#A7C6A1',
  glassCyan: '#A8E4E5',
  brass: '#C69B52',
  brassLight: '#DFBE7E',
  brassDark: '#8B692D',
  warmCream: '#F4EAD7',
  deepBackground: '#14221F',
  warningOrange: '#F29B45',
  dangerRed: '#D94C4C',
  sterilizedGreen: '#8CE2A2'
});

export const WORLD_WIDTH = 640;
export const WORLD_HEIGHT = 760;

export const PRESSURE_STATES = Object.freeze({
  LOW: 'LOW',
  SAFE: 'SAFE',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL'
});

export const TIDE_STATES = Object.freeze({
  EBB: 'EBB',
  FLOOD: 'FLOOD'
});

export const SCREEN_STATES = Object.freeze({
  LOADING: 'LOADING',
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  SETTINGS: 'SETTINGS',
  CREDITS: 'CREDITS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  FINAL_VICTORY: 'FINAL_VICTORY'
});
