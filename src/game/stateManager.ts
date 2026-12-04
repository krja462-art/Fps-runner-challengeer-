import type { GameState } from './types';

export type AppScreenState = GameState | 'shop';

export interface StateTransitionRecord {
  from: AppScreenState;
  to: AppScreenState;
  timestamp: number;
}

export type StateChangeListener = (next: AppScreenState, prev: AppScreenState) => void;

const ALLOWED_TRANSITIONS: Record<AppScreenState, readonly AppScreenState[]> = {
  intro: ['splash', 'loading', 'title', 'playing', 'gameover'],
  splash: ['loading', 'title', 'playing', 'gameover'],
  loading: ['title', 'splash', 'playing', 'gameover'],
  title: ['shop', 'matchmaking', 'playing', 'splash', 'loading', 'gameover'],
  shop: ['title', 'playing', 'splash'],
  matchmaking: ['title', 'playing', 'loading', 'splash'],
  playing: ['paused', 'gameover', 'loading', 'title'],
  paused: ['playing', 'loading', 'title', 'gameover'],
  gameover: ['playing', 'loading', 'title', 'shop', 'matchmaking'],
};

/**
 * Determines whether the heavy Three.js 3D WebGL render loop should actively render frames.
 * Pausing 3D rendering during Main Menu, Shop, Matchmaking, Splash, Loading, and Game Over
 * drastically reduces Android GPU heat, battery drain, and UI touch latency.
 */
export function shouldRender3DLoop(state: AppScreenState): boolean {
  return state === 'playing' || state === 'paused';
}

/**
 * Determines whether gameplay physics & timers should advance.
 */
export function shouldStepGameplayLoop(state: AppScreenState): boolean {
  return state === 'playing';
}

/**
 * Deterministic finite state manager coordinating transitions across Main Menu, Shop,
 * Matchmaking, Active Gameplay, Pause, and Game Over for smooth Android performance.
 */
export class GameStateManager {
  private current: AppScreenState;
  private previous: AppScreenState;
  private readonly history: StateTransitionRecord[] = [];
  private readonly listeners = new Set<StateChangeListener>();

  constructor(initialState: AppScreenState = 'intro') {
    this.current = initialState;
    this.previous = initialState;
  }

  public getState(): AppScreenState {
    return this.current;
  }

  public getPreviousState(): AppScreenState {
    return this.previous;
  }

  public isRender3DActive(): boolean {
    return shouldRender3DLoop(this.current);
  }

  public isGameplayActive(): boolean {
    return shouldStepGameplayLoop(this.current);
  }

  public canTransitionTo(next: AppScreenState): boolean {
    if (next === this.current) return true;
    return ALLOWED_TRANSITIONS[this.current].includes(next);
  }

  public transitionTo(next: AppScreenState, force = false): boolean {
    if (next === this.current) return true;
    if (!force && !this.canTransitionTo(next)) {
      return false;
    }
    const prev = this.current;
    this.previous = prev;
    this.current = next;
    this.history.push({ from: prev, to: next, timestamp: Date.now() });
    if (this.history.length > 32) {
      this.history.shift();
    }
    for (const listener of this.listeners) {
      listener(next, prev);
    }
    return true;
  }

  public subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getHistory(): readonly StateTransitionRecord[] {
    return this.history;
  }
}
