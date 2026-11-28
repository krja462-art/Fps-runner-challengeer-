/**
 * Zero-latency procedural Web Audio API Environment & Gameplay Sound Engine
 * (`SoundManager`) for RGM (Runner Ground Mobile).
 *
 * Exposes the unified `SoundManager` class and `soundManager` singleton backed
 * by the core `SoundEngine` so all Settings SFX/Music toggles, mobile AudioContext
 * gesture unlocking, uploaded gameplay music, speed-reactive ambience, stereo
 * Doppler fly-bys, footsteps, coin combos, hover-hum, and near-miss audio stay
 * cleanly synchronized across the entire app.
 */
export {
  SoundEngine as SoundManager,
  soundEngine as soundManager,
  soundEngine,
  GAMEPLAY_MUSIC_URL,
  LOBBY_MUSIC_URL,
  WIN_MUSIC_URL,
  triggerHaptic,
} from './audio';
