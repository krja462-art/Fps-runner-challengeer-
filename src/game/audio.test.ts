import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDopplerFrequencyRatio,
  computeTunnelAcousticLevel,
  DEFEAT_MUSIC_URL,
  GAMEPLAY_MUSIC_URL,
  LOBBY_MUSIC_URL,
  resolveZoneAudioProfile,
  SoundEngine,
  soundEngine,
  WIN_MUSIC_URL,
  ZONE_AMBIENCE_CROSSFADE_SEC,
  ZONE_AUDIO_PROFILES,
} from './audio';
import { SoundManager, soundManager } from './SoundManager';
import { DISTRICT_ZONES } from './zones';

interface MockAutomationCall {
  op: 'set' | 'ramp' | 'cancel' | 'target';
  value?: number;
  time: number;
}

function installMockWebAudio() {
  const createdGains: Array<{ calls: MockAutomationCall[]; value: number; disconnected: boolean }> = [];
  const createdOscs: Array<{ stopped: boolean; disconnected: boolean; freq: number }> = [];
  const createdSources: Array<{ loop: boolean; stopped: boolean; disconnected: boolean }> = [];

  class MockAudioParam {
    public value = 1;
    public calls: MockAutomationCall[] = [];
    setValueAtTime(v: number, t: number) {
      this.value = v;
      this.calls.push({ op: 'set', value: v, time: t });
    }
    linearRampToValueAtTime(v: number, t: number) {
      this.value = v;
      this.calls.push({ op: 'ramp', value: v, time: t });
    }
    exponentialRampToValueAtTime(v: number, t: number) {
      this.value = v;
      this.calls.push({ op: 'ramp', value: v, time: t });
    }
    setTargetAtTime(v: number, t: number) {
      this.value = v;
      this.calls.push({ op: 'target', value: v, time: t });
    }
    cancelScheduledValues(t: number) {
      this.calls.push({ op: 'cancel', time: t });
    }
  }

  class MockNode {
    public disconnected = false;
    connect() {
      return this;
    }
    disconnect() {
      this.disconnected = true;
    }
  }

  class MockGainNode extends MockNode {
    public gain = new MockAudioParam();
  }

  class MockBiquadFilterNode extends MockNode {
    public type = 'lowpass';
    public frequency = new MockAudioParam();
    public Q = new MockAudioParam();
  }

  class MockOscillatorNode extends MockNode {
    public type = 'sine';
    public frequency = new MockAudioParam();
    public detune = new MockAudioParam();
    public stopped = false;
    start() {}
    stop() {
      this.stopped = true;
    }
  }

  class MockBufferSourceNode extends MockNode {
    public buffer: unknown = null;
    public loop = false;
    public stopped = false;
    start() {}
    stop() {
      this.stopped = true;
    }
  }

  class MockAudioContext {
    public currentTime = 10;
    public sampleRate = 44100;
    public state = 'running';
    public destination = new MockNode();
    resume() {
      return Promise.resolve();
    }
    createGain() {
      const node = new MockGainNode();
      const record = {
        calls: node.gain.calls,
        get value() {
          return node.gain.value;
        },
        get disconnected() {
          return node.disconnected;
        },
      };
      createdGains.push(record);
      return node;
    }
    createBiquadFilter() {
      return new MockBiquadFilterNode();
    }
    createOscillator() {
      const osc = new MockOscillatorNode();
      createdOscs.push({
        get stopped() {
          return osc.stopped;
        },
        get disconnected() {
          return osc.disconnected;
        },
        get freq() {
          return osc.frequency.value;
        },
      });
      return osc;
    }
    createBuffer(_ch: number, len: number, sr: number) {
      const arr = new Float32Array(len);
      return {
        sampleRate: sr,
        getChannelData: () => arr,
      };
    }
    createBufferSource() {
      const src = new MockBufferSourceNode();
      createdSources.push({
        get loop() {
          return src.loop;
        },
        get stopped() {
          return src.stopped;
        },
        get disconnected() {
          return src.disconnected;
        },
      });
      return src;
    }
  }

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window: unknown }).window = {
    AudioContext: MockAudioContext,
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  return {
    createdGains,
    createdOscs,
    createdSources,
    restore() {
      (globalThis as { window?: unknown }).window = prevWindow;
    },
  };
}

test('every DistrictZone in zones.ts resolves to a unique procedural ambient profile', () => {
  const seenIds = new Set<string>();
  const seenChords = new Set<string>();

  for (const zone of DISTRICT_ZONES) {
    const profile = resolveZoneAudioProfile(zone.name);
    assert.equal(profile.name, zone.name);
    assert.ok(profile.chordFreqs.length === 3);
    assert.ok(profile.noiseGain > 0);
    assert.ok(profile.droneGain > 0);
    assert.equal(seenIds.has(profile.id), false, `duplicate audio profile id for ${zone.name}`);
    seenIds.add(profile.id);
    seenChords.add(profile.chordFreqs.join(','));
  }

  assert.equal(seenIds.size, DISTRICT_ZONES.length);
  assert.equal(seenChords.size, DISTRICT_ZONES.length);
  assert.equal(Object.keys(ZONE_AUDIO_PROFILES).length, DISTRICT_ZONES.length);
  assert.ok(ZONE_AMBIENCE_CROSSFADE_SEC >= 1.0);
});

test('unknown zone names safely fall back to Cyber Downtown profile', () => {
  const fallback = resolveZoneAudioProfile('Unknown Sector 99');
  assert.equal(fallback.id, 'cyber_downtown');
  assert.equal(fallback.name, 'Cyber Downtown');
});

test('soundEngine tracks target zoneName changes safely in non-DOM environments', () => {
  soundEngine.stopMusic();
  soundEngine.setZoneAmbience('Sakura Twilight');
  assert.equal(soundEngine.getZoneAmbienceState().targetZoneName, 'Sakura Twilight');
  assert.equal(soundEngine.getZoneAmbienceState().isMusicPlaying, false);

  soundEngine.setZoneAmbience('Midnight Storm Spire');
  assert.equal(soundEngine.getZoneAmbienceState().targetZoneName, 'Midnight Storm Spire');

  soundEngine.setZoneAmbience('Solar Harbor');
  assert.equal(soundEngine.getZoneAmbienceState().targetZoneName, 'Solar Harbor');

  soundEngine.setZoneAmbience('Cyber Downtown');
  assert.equal(soundEngine.getZoneAmbienceState().targetZoneName, 'Cyber Downtown');
});

test('soundEngine crossfades active ambient channels when zoneName changes during playback', async () => {
  const mock = installMockWebAudio();
  try {
    soundEngine.stopMusic();
    soundEngine.setZoneAmbience('Cyber Downtown');
    soundEngine.startMusic();

    let state = soundEngine.getZoneAmbienceState();
    assert.equal(state.isMusicPlaying, true);
    assert.equal(state.activeProfileId, 'cyber_downtown');
    assert.equal(mock.createdSources.length, 1);
    assert.equal(mock.createdSources[0].loop, true);

    // Trigger crossfade when HUD zoneName transitions to Sakura Twilight
    soundEngine.setZoneAmbience('Sakura Twilight');
    state = soundEngine.getZoneAmbienceState();
    assert.equal(state.targetZoneName, 'Sakura Twilight');
    assert.equal(state.activeProfileId, 'sakura_twilight');
    assert.equal(state.fadingCount, 1);
    assert.equal(mock.createdSources.length, 2);

    // Calling again with same zoneName should not spawn a duplicate channel
    soundEngine.setZoneAmbience('Sakura Twilight');
    assert.equal(mock.createdSources.length, 2);

    // Stop music and verify active + fading channels ramp down and stop cleanly
    soundEngine.stopMusic();
    state = soundEngine.getZoneAmbienceState();
    assert.equal(state.isMusicPlaying, false);
    assert.equal(state.activeProfileId, null);

    await new Promise((resolve) => setTimeout(resolve, 400));
    assert.equal(mock.createdSources[1].stopped, true);
    assert.equal(mock.createdSources[1].disconnected, true);

    await new Promise((resolve) => setTimeout(resolve, 1300));
    assert.equal(mock.createdSources[0].stopped, true);
    assert.equal(soundEngine.getZoneAmbienceState().fadingCount, 0);
  } finally {
    soundEngine.stopMusic();
    mock.restore();
  }
});

test('lobby MP3 music points to uploaded track, loops cleanly, respects mute, and stops on gameplay start', async () => {
  assert.equal(LOBBY_MUSIC_URL, './assets/aistudio/Sector_Cleared_e8c1280c.mp3');

  const createdAudios: Array<{
    src: string;
    loop: boolean;
    volume: number;
    muted: boolean;
    paused: boolean;
    playCount: number;
    pauseCount: number;
  }> = [];

  class MockAudio {
    public src: string;
    public loop = false;
    public preload = '';
    public volume = 1;
    public muted = false;
    public paused = true;
    public playCount = 0;
    public pauseCount = 0;
    constructor(src: string) {
      this.src = src;
      createdAudios.push(this);
    }
    play() {
      this.paused = false;
      this.playCount += 1;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
      this.pauseCount += 1;
    }
  }

  const prevAudio = (globalThis as { Audio?: unknown }).Audio;
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { Audio?: unknown }).Audio = MockAudio;
  (globalThis as { window?: unknown }).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  try {
    soundEngine.setMuted(false);
    soundEngine.stopLobbyMusic();
    soundEngine.startLobbyMusic();
    await Promise.resolve();

    let state = soundEngine.getLobbyMusicState();
    assert.equal(state.isRequested, true);
    assert.equal(state.url, LOBBY_MUSIC_URL);
    assert.equal(state.isPlaying, true);
    assert.equal(createdAudios.length, 1);
    assert.equal(createdAudios[0].loop, true);
    assert.equal(createdAudios[0].paused, false);
    assert.equal(createdAudios[0].muted, false);

    // Muting pauses/mutes lobby music cleanly
    soundEngine.setMuted(true);
    assert.equal(createdAudios[0].muted, true);
    assert.equal(createdAudios[0].paused, true);

    // Unmuting resumes lobby music automatically while still in lobby
    soundEngine.setMuted(false);
    await Promise.resolve();
    assert.equal(createdAudios[0].muted, false);
    assert.equal(createdAudios[0].paused, false);
    assert.equal(soundEngine.getLobbyMusicState().isPlaying, true);

    // Entering active gameplay (startMusic) stops lobby music automatically
    soundEngine.startMusic();
    state = soundEngine.getLobbyMusicState();
    assert.equal(state.isRequested, false);
    assert.equal(state.isPlaying, false);
    assert.equal(createdAudios[0].paused, true);
  } finally {
    soundEngine.stopLobbyMusic();
    soundEngine.stopMusic();
    (globalThis as { Audio?: unknown }).Audio = prevAudio;
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('matchmaking action sound effects synthesize cleanly and respect mute state', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setMuted(false);
    const startOscCount = mock.createdOscs.length;

    sfx.playMatchmakingOpen();
    assert.ok(mock.createdOscs.length > startOscCount, 'playMatchmakingOpen should schedule oscillators');

    const afterOpen = mock.createdOscs.length;
    sfx.playMatchmakingRadarPing();
    assert.equal(mock.createdOscs.length, afterOpen + 1, 'playMatchmakingRadarPing should emit radar sonar ping');

    const afterPing = mock.createdOscs.length;
    sfx.playOpponentFound();
    assert.ok(mock.createdOscs.length >= afterPing + 6, 'playOpponentFound should schedule 3-note dual-osc stinger');

    const afterFound = mock.createdOscs.length;
    sfx.playMatchCountdownTick(false);
    assert.equal(mock.createdOscs.length, afterFound + 1, 'countdown tick should schedule crisp pulse');

    const afterTick = mock.createdOscs.length;
    sfx.playMatchCountdownTick(true);
    assert.equal(mock.createdOscs.length, afterTick + 2, 'countdown GO launch should schedule dual-osc surge');

    const afterGo = mock.createdOscs.length;
    sfx.playUiClick();
    sfx.playUiBack();
    assert.equal(mock.createdOscs.length, afterGo + 3, 'UI click (layered body + tick) & back SFX should schedule oscillators');

    // Muted engine must not schedule any new SFX nodes
    sfx.setMuted(true);
    const mutedBaseline = mock.createdOscs.length;
    sfx.playMatchmakingOpen();
    sfx.playMatchmakingRadarPing();
    sfx.playOpponentFound();
    sfx.playMatchCountdownTick(true);
    sfx.playUiClick();
    sfx.playUiBack();
    assert.equal(mock.createdOscs.length, mutedBaseline);
  } finally {
    sfx.setMuted(false);
    mock.restore();
  }
});

test('gameplay SFX (footstep, horn, pass-by, hoverboard, coin) and rain ambience synthesize cleanly and respect mute/SFX gating', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setMuted(false);
    sfx.setSfxEnabled(true);

    const oscBeforeCoin = mock.createdOscs.length;
    sfx.playCoin(3);
    assert.ok(mock.createdOscs.length >= oscBeforeCoin + 3, 'upgraded coin chime should layer harmonic oscillators');

    const srcBeforeStep = mock.createdSources.length;
    const oscBeforeStep = mock.createdOscs.length;
    sfx.playFootstep(true, 0.7, true);
    assert.ok(
      mock.createdOscs.length >= oscBeforeStep + 2,
      'footstep should layer heel-strike sub-impact and mid-sole pavement knock oscillators',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeStep + 2,
      'wet footstep should layer asphalt micro-grit and rainwater puddle splash noise bursts',
    );

    const oscBeforeHorn = mock.createdOscs.length;
    sfx.playCarHorn(1);
    assert.ok(mock.createdOscs.length >= oscBeforeHorn + 4, 'dual-tone double-pulse car horn should schedule 4 oscillators');

    const srcBeforePass = mock.createdSources.length;
    const oscBeforePass = mock.createdOscs.length;
    sfx.playCarPassBy(0.8, false);
    sfx.playCarPassBy(0.8, true);
    assert.ok(mock.createdSources.length >= srcBeforePass + 2, 'car & drone pass-by should emit wind swoosh bursts');
    assert.ok(mock.createdOscs.length >= oscBeforePass + 2, 'car & drone pass-by should emit Doppler pitch drop');

    const oscBeforeBoard = mock.createdOscs.length;
    sfx.playHoverboardActivate();
    assert.ok(mock.createdOscs.length >= oscBeforeBoard + 5, 'hoverboard activation should layer lock-in, turbine, and chord');

    // Rain ambience ramps up cleanly and fades down when cleared
    const srcBeforeRain = mock.createdSources.length;
    sfx.setRainAmbience(0.85);
    assert.equal(sfx.getRainAmbienceIntensity(), 0.85);
    assert.ok(mock.createdSources.length >= srcBeforeRain + 2, 'rain ambience should create dual-layer noise loop');

    sfx.setRainAmbience(0);
    assert.equal(sfx.getRainAmbienceIntensity(), 0);

    // Muting/disabling SFX blocks new gameplay SFX calls
    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    const blockedSrc = mock.createdSources.length;
    sfx.playFootstep(false, 0.5, false);
    sfx.playCarHorn(0);
    sfx.playCarPassBy(0.6, false);
    sfx.playHoverboardActivate();
    sfx.playCoin(1);
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);
  } finally {
    sfx.setRainAmbience(0);
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('zone ambience profiles use smooth non-sawtooth waveforms and playCarPassBy layers dry/wet highway Doppler acoustics', () => {
  for (const profile of Object.values(ZONE_AUDIO_PROFILES)) {
    assert.notEqual(profile.waveform, 'sawtooth', `${profile.name} should use smooth waveform`);
    assert.notEqual(profile.subWaveform, 'sawtooth', `${profile.name} subWaveform should be smooth`);
  }

  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setMuted(false);
    sfx.setSfxEnabled(true);

    const srcBeforeDry = mock.createdSources.length;
    const oscBeforeDry = mock.createdOscs.length;
    sfx.playCarPassBy(0.75, false, false);
    assert.ok(
      mock.createdSources.length >= srcBeforeDry + 2,
      'dry car pass-by should layer tire road roar + aerodynamic air whoosh',
    );
    assert.ok(
      mock.createdOscs.length >= oscBeforeDry + 3,
      'dry car pass-by should layer dual-detuned engine Doppler + sub-bass pressure thump',
    );

    const srcBeforeWet = mock.createdSources.length;
    sfx.playCarPassBy(0.9, false, true);
    assert.ok(
      mock.createdSources.length >= srcBeforeWet + 2,
      'wet car pass-by should layer wet tire spray hiss + slipstream air whoosh',
    );
  } finally {
    sfx.setMuted(false);
    mock.restore();
  }
});

test('uploaded gameplay MP3 track plays during active gameplay, loops, and respects Music toggle and stopMusic', async () => {
  assert.equal(GAMEPLAY_MUSIC_URL, './assets/aistudio/Low_Light_in_Sector_Nine_298614ec.mp3');

  const createdAudios: Array<{
    src: string;
    loop: boolean;
    volume: number;
    muted: boolean;
    paused: boolean;
  }> = [];

  class MockAudio {
    public src: string;
    public loop = false;
    public preload = '';
    public volume = 1;
    public muted = false;
    public paused = true;
    constructor(src: string) {
      this.src = src;
      createdAudios.push(this);
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const prevAudio = (globalThis as { Audio?: unknown }).Audio;
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { Audio?: unknown }).Audio = MockAudio;
  (globalThis as { window?: unknown }).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  const sm = new SoundManager();
  try {
    sm.setAudioPreferences(true, true);
    sm.startMusic();
    await Promise.resolve();

    const state = sm.getGameplayMusicState();
    assert.equal(state.url, GAMEPLAY_MUSIC_URL);
    assert.equal(state.isRequested, true);
    assert.equal(state.isPlaying, true);
    assert.equal(createdAudios.length, 1);
    assert.equal(createdAudios[0].src, GAMEPLAY_MUSIC_URL);
    assert.equal(createdAudios[0].loop, true);
    assert.equal(createdAudios[0].paused, false);

    // Toggling Music off pauses gameplay MP3 cleanly
    sm.setMusicEnabled(false);
    assert.equal(createdAudios[0].paused, true);

    // Toggling Music back on resumes gameplay MP3
    sm.setMusicEnabled(true);
    await Promise.resolve();
    assert.equal(createdAudios[0].paused, false);

    // Stopping gameplay stops the track
    sm.stopMusic();
    assert.equal(sm.getGameplayMusicState().isRequested, false);
    assert.equal(createdAudios[0].paused, true);
  } finally {
    sm.stopMusic();
    (globalThis as { Audio?: unknown }).Audio = prevAudio;
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('SoundManager procedural speed wind, landing thud, near-miss whoosh, and hoverboard hum synthesize cleanly', () => {
  assert.equal(soundManager, soundEngine);
  const mock = installMockWebAudio();
  const sm = new SoundManager();
  try {
    sm.setAudioPreferences(true, true);

    // Speed wind ramps smoothly above 70 km/h and zeroes when paused
    sm.updateSpeedAmbience(65, true);
    const lowWind = sm.getSpeedWindLevel();
    sm.updateSpeedAmbience(145, true);
    const highWind = sm.getSpeedWindLevel();
    assert.ok(highWind > lowWind && highWind > 0.5, 'speed wind should scale strongly above 70 km/h');
    sm.updateSpeedAmbience(0, false);
    assert.equal(sm.getSpeedWindLevel(), 0);

    // Landing thud, stereo near-miss, stereo lane switch, and hoverboard hum emit clean audio nodes
    const oscStart = mock.createdOscs.length;
    const srcStart = mock.createdSources.length;
    sm.playLandingThud(0.9);
    sm.playNearMissWhoosh(0.7, 0.8);
    sm.playLaneSwitch(-0.6);
    sm.setHoverboardHum(true, 0.75);
    sm.playCrash();
    assert.ok(mock.createdOscs.length > oscStart + 5, 'procedural gameplay SFX should layer oscillators');
    assert.ok(mock.createdSources.length > srcStart + 2, 'procedural gameplay SFX should layer filtered noise bursts');

    sm.setHoverboardHum(false, 0);
  } finally {
    sm.setHoverboardHum(false, 0);
    sm.updateSpeedAmbience(0, false);
    mock.restore();
  }
});

test('playLevelUpFanfare synthesizes celebratory multi-layer fanfare and respects mute and SFX toggle', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundManager();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const oscBefore = mock.createdOscs.length;
    const srcBefore = mock.createdSources.length;
    sfx.playLevelUpFanfare(3);
    // 1 sub-bass + 6 arpeggio notes * 2 oscillators = 13 oscillators + 1 shimmer noise buffer source
    assert.ok(
      mock.createdOscs.length >= oscBefore + 13,
      'playLevelUpFanfare should synthesize bass swell and layered ascending arpeggio',
    );
    assert.ok(
      mock.createdSources.length >= srcBefore + 1,
      'playLevelUpFanfare should include holographic shimmer sweep',
    );

    // Disabled SFX or muted state blocks fanfare cleanly
    sfx.setSfxEnabled(false);
    const oscBlocked = mock.createdOscs.length;
    const srcBlocked = mock.createdSources.length;
    sfx.playLevelUpFanfare(4);
    assert.equal(mock.createdOscs.length, oscBlocked);
    assert.equal(mock.createdSources.length, srcBlocked);

    sfx.setSfxEnabled(true);
    sfx.setMuted(true);
    sfx.playLevelUpFanfare(5);
    assert.equal(mock.createdOscs.length, oscBlocked);
    assert.equal(mock.createdSources.length, srcBlocked);
  } finally {
    sfx.setMuted(false);
    sfx.setSfxEnabled(true);
    mock.restore();
  }
});

test('SoundManager plays Win Page victory anthem (Victory Ascension) and respects mute/music toggle', async () => {
  assert.equal(WIN_MUSIC_URL, './assets/aistudio/Victory_Ascension_rgm.mp3');

  const createdAudios: Array<{
    src: string;
    loop: boolean;
    volume: number;
    muted: boolean;
    paused: boolean;
    currentTime: number;
  }> = [];

  class MockAudio {
    public src: string;
    public loop = false;
    public preload = '';
    public volume = 1;
    public muted = false;
    public paused = true;
    public currentTime = 0;
    constructor(src: string) {
      this.src = src;
      createdAudios.push(this);
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const prevAudio = (globalThis as { Audio?: unknown }).Audio;
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { Audio?: unknown }).Audio = MockAudio;
  (globalThis as { window?: unknown }).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
  };

  const sm = new SoundManager();
  try {
    sm.setAudioPreferences(true, true);
    sm.startWinMusic();
    await Promise.resolve();

    const state = sm.getWinMusicState();
    assert.equal(state.url, WIN_MUSIC_URL);
    assert.equal(state.isRequested, true);
    assert.equal(state.isPlaying, true);
    assert.equal(createdAudios.length, 1);
    assert.equal(createdAudios[0].src, WIN_MUSIC_URL);
    assert.equal(createdAudios[0].loop, true);
    assert.equal(createdAudios[0].paused, false);

    sm.setMusicEnabled(false);
    assert.equal(createdAudios[0].paused, true);

    sm.setMusicEnabled(true);
    await Promise.resolve();
    assert.equal(createdAudios[0].paused, false);

    sm.stopWinMusic();
    assert.equal(sm.getWinMusicState().isRequested, false);
    assert.equal(createdAudios[0].paused, true);
  } finally {
    sm.stopWinMusic();
    (globalThis as { Audio?: unknown }).Audio = prevAudio;
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('SoundEngine plays uploaded Defeat music track, respects mute toggle, and stops cleanly on win/lobby', async () => {
  const createdAudios: Array<{
    src: string;
    loop: boolean;
    muted: boolean;
    paused: boolean;
    volume: number;
    currentTime: number;
  }> = [];

  class MockAudio {
    public src: string;
    public loop = false;
    public preload = 'none';
    public volume = 1;
    public muted = false;
    public paused = true;
    public currentTime = 0;

    constructor(src: string) {
      this.src = src;
      createdAudios.push(this);
    }
    addEventListener() {}
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const prevAudio = (globalThis as { Audio?: unknown }).Audio;
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { Audio?: unknown }).Audio = MockAudio;
  (globalThis as { window?: unknown }).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
  };

  const sm = new SoundManager();
  try {
    assert.equal(DEFEAT_MUSIC_URL, './assets/aistudio/The_Last_Handshake_1d509164.mp3');
    sm.setAudioPreferences(true, true);
    sm.startDefeatMusic();
    await Promise.resolve();

    const state = sm.getDefeatMusicState();
    assert.equal(state.url, DEFEAT_MUSIC_URL);
    assert.equal(state.isRequested, true);
    assert.equal(state.isPlaying, true);
    assert.equal(createdAudios.length, 1);
    assert.equal(createdAudios[0].src, DEFEAT_MUSIC_URL);
    assert.equal(createdAudios[0].loop, true);
    assert.equal(createdAudios[0].paused, false);

    sm.setMusicEnabled(false);
    assert.equal(createdAudios[0].paused, true);

    sm.setMusicEnabled(true);
    await Promise.resolve();
    assert.equal(createdAudios[0].paused, false);

    // Starting win music stops defeat music automatically
    sm.startWinMusic();
    await Promise.resolve();
    assert.equal(sm.getDefeatMusicState().isRequested, false);
    assert.equal(createdAudios[0].paused, true);
  } finally {
    sm.stopDefeatMusic();
    sm.stopWinMusic();
    (globalThis as { Audio?: unknown }).Audio = prevAudio;
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('playDroneLaserCharge and playDroneLaserFire synthesize smooth multi-layer SFX and throttle rapid stacking', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const oscBeforeCharge = mock.createdOscs.length;
    sfx.playDroneLaserCharge(-0.5);
    assert.ok(
      mock.createdOscs.length >= oscBeforeCharge + 3,
      'smooth drone charge should layer sine carrier, harmonic triangle, and lock-on ping',
    );

    // Immediate duplicate call at same timestamp is throttled so speakers never clip
    const oscAfterFirstCharge = mock.createdOscs.length;
    sfx.playDroneLaserCharge(0.5);
    assert.equal(mock.createdOscs.length, oscAfterFirstCharge);

    const oscBeforeFire = mock.createdOscs.length;
    const srcBeforeFire = mock.createdSources.length;
    sfx.playDroneLaserFire(0.4);
    assert.ok(
      mock.createdOscs.length >= oscBeforeFire + 3,
      'smooth drone laser fire should layer filtered plasma core, octave sub, and punchy bass pulse',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeFire + 1,
      'smooth drone laser fire should layer filtered ion shimmer noise',
    );

    // Muting blocks drone SFX
    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    sfx.playDroneLaserCharge(0);
    sfx.playDroneLaserFire(0);
    assert.equal(mock.createdOscs.length, blockedOsc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('playAchievementUnlock and playDailyRewardClaim synthesize studio fanfares and respect SFX mute', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const oscBeforeAch = mock.createdOscs.length;
    const srcBeforeAch = mock.createdSources.length;
    sfx.playAchievementUnlock();
    assert.ok(
      mock.createdOscs.length >= oscBeforeAch + 5,
      'achievement unlock fanfare should layer punch + multi-note chord oscillators',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeAch + 1,
      'achievement unlock fanfare should include metallic sweep shimmer',
    );

    const oscBeforeDaily = mock.createdOscs.length;
    sfx.playDailyRewardClaim();
    assert.ok(
      mock.createdOscs.length >= oscBeforeDaily + 5,
      'daily reward claim should layer sparkle arpeggio + celebratory bass bloom',
    );

    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    sfx.playAchievementUnlock();
    sfx.playDailyRewardClaim();
    assert.equal(mock.createdOscs.length, blockedOsc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('action cinematic SFX (stinger, stunt combo, rarity achievement unlock) layer cinematic audio and respect SFX mute', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    // 1. Cinematic action trailer stinger (sub-boom + brass fifth braaam + stereo whoosh)
    const oscBeforeStinger = mock.createdOscs.length;
    const srcBeforeStinger = mock.createdSources.length;
    sfx.playCinematicActionStinger(0.95);
    assert.ok(
      mock.createdOscs.length >= oscBeforeStinger + 3,
      'playCinematicActionStinger should layer sub-drop + dual brass braaam oscillators',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeStinger + 1,
      'playCinematicActionStinger should include stereo metallic air-cut whoosh',
    );

    // 2. Escalating stunt combo cinematic accent (combo 3+ adds air-shimmer swoosh)
    const oscBeforeCombo = mock.createdOscs.length;
    const srcBeforeCombo = mock.createdSources.length;
    sfx.playStuntComboCinematic(4);
    assert.ok(
      mock.createdOscs.length >= oscBeforeCombo + 3,
      'playStuntComboCinematic should layer sub-punch + heroic synth stab + harmonic sheen',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeCombo + 1,
      'playStuntComboCinematic(4) should include milestone air-shimmer swoosh',
    );

    // 3. Mythic achievement unlock layers richer brass + extended heroic arpeggio
    const oscBeforeMythic = mock.createdOscs.length;
    const srcBeforeMythic = mock.createdSources.length;
    sfx.playAchievementUnlock('mythic');
    assert.ok(
      mock.createdOscs.length >= oscBeforeMythic + 16,
      'mythic achievement unlock should synthesize full cinematic brass + 6-note arpeggio + bells',
    );
    assert.ok(
      mock.createdSources.length >= srcBeforeMythic + 2,
      'achievement unlock should layer metallic crest lock-in snap + crest shimmer sweep',
    );

    // Muted or SFX-disabled state cleanly blocks all cinematic action SFX
    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    const blockedSrc = mock.createdSources.length;
    sfx.playCinematicActionStinger(1.0);
    sfx.playStuntComboCinematic(5);
    sfx.playAchievementUnlock('platinum');
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('playFastFallDive and playJetFlyby synthesize realistic aerodynamic dive and overhead jet flyby audio', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const oscBeforeDive = mock.createdOscs.length;
    const srcBeforeDive = mock.createdSources.length;
    sfx.playFastFallDive();
    assert.ok(mock.createdOscs.length >= oscBeforeDive + 1, 'fast-fall dive should emit kinetic drop oscillator');
    assert.ok(mock.createdSources.length >= srcBeforeDive + 1, 'fast-fall dive should emit downward air-cut swoosh');

    const oscBeforeJet = mock.createdOscs.length;
    const srcBeforeJet = mock.createdSources.length;
    sfx.playJetFlyby(-0.25);
    assert.ok(mock.createdOscs.length >= oscBeforeJet + 1, 'jet flyby should emit distant turbine Doppler hum');
    assert.ok(mock.createdSources.length >= srcBeforeJet + 1, 'jet flyby should emit high-altitude jetwash swell');

    // Immediate duplicate jet flyby is cooldown-gated so overhead planes never stack loudly
    const srcAfterFirstJet = mock.createdSources.length;
    sfx.playJetFlyby(0.25);
    assert.equal(mock.createdSources.length, srcAfterFirstJet);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('playNitroBoost and playNitroSmash synthesize hypersonic afterburner ignition and obstacle smash FX', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const oscBeforeBoost = mock.createdOscs.length;
    const srcBeforeBoost = mock.createdSources.length;
    sfx.playNitroBoost();
    assert.ok(mock.createdOscs.length >= oscBeforeBoost + 5, 'nitro boost should layer sonic boom, jet spool, and power triad');
    assert.ok(mock.createdSources.length >= srcBeforeBoost + 1, 'nitro boost should layer afterburner roar noise burst');

    const oscBeforeSmash = mock.createdOscs.length;
    const srcBeforeSmash = mock.createdSources.length;
    sfx.playNitroSmash();
    assert.ok(mock.createdOscs.length >= oscBeforeSmash + 1, 'nitro smash should emit bass impact thump');
    assert.ok(mock.createdSources.length >= srcBeforeSmash + 1, 'nitro smash should emit metallic shatter burst');
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('computeDopplerFrequencyRatio and computeTunnelAcousticLevel follow physical acoustics', () => {
  const approach = computeDopplerFrequencyRatio(50, -14, 2.0);
  const cpa = computeDopplerFrequencyRatio(50, 0, 2.0);
  const recede = computeDopplerFrequencyRatio(50, 14, 2.0);

  assert.ok(approach > 1.1, 'approaching vehicle should shift pitch noticeably up');
  assert.ok(Math.abs(cpa - 1.0) < 0.001, 'closest point of approach should match neutral pitch');
  assert.ok(recede < 0.9, 'receding vehicle should shift pitch noticeably down');
  assert.ok(approach > cpa && cpa > recede);

  assert.equal(computeTunnelAcousticLevel(0, false), 0);
  assert.equal(computeTunnelAcousticLevel(-2, false), 0);
  assert.ok(computeTunnelAcousticLevel(1, false) >= 0.85);
  assert.equal(computeTunnelAcousticLevel(1, true), 1);
  assert.ok(computeTunnelAcousticLevel(0.25, true) > computeTunnelAcousticLevel(0.25, false));
});

test('tunnel ConvolverNode reverb bus and playMetroPassBy Doppler train audio synthesize cleanly', () => {
  const mock = installMockWebAudio();
  let convolverCount = 0;
  let pannerCount = 0;
  const winObj = (globalThis as { window: { AudioContext: new () => unknown } }).window;
  const BaseCtx = winObj.AudioContext as { prototype: Record<string, unknown> };
  const prevConvolver = BaseCtx.prototype.createConvolver;
  const prevPanner = BaseCtx.prototype.createStereoPanner;

  BaseCtx.prototype.createConvolver = function () {
    convolverCount += 1;
    return {
      buffer: null,
      normalize: true,
      connect() {
        return this;
      },
      disconnect() {},
    };
  };
  BaseCtx.prototype.createStereoPanner = function () {
    pannerCount += 1;
    return {
      pan: {
        value: 0,
        setValueAtTime(v: number) {
          this.value = v;
        },
      },
      connect() {
        return this;
      },
      disconnect() {},
    };
  };

  const sfx = new SoundEngine();
  try {
    sfx.setAudioPreferences(true, true);
    sfx.setMuted(false);

    const srcBeforeMetro = mock.createdSources.length;
    const oscBeforeMetro = mock.createdOscs.length;
    sfx.playMetroPassBy(0.85, false, -0.5, 0.9);
    assert.ok(convolverCount >= 1, 'ensureContext should wire concrete tunnel ConvolverNode when supported');
    assert.ok(pannerCount >= 1, 'playMetroPassBy should pan through StereoPannerNode');
    assert.ok(mock.createdSources.length >= srcBeforeMetro + 2, 'playMetroPassBy should emit chassis roar + pneumatic hiss');
    assert.ok(mock.createdOscs.length >= oscBeforeMetro + 3, 'playMetroPassBy should emit sub-bass boom + dual traction Doppler');

    sfx.setTunnelReverb(0.82);
    assert.equal(sfx.getTunnelReverbLevel(), 0.82);

    sfx.setMuted(true);
    sfx.setTunnelReverb(0.82);
    assert.equal(sfx.getTunnelReverbLevel(), 0);
  } finally {
    BaseCtx.prototype.createConvolver = prevConvolver;
    BaseCtx.prototype.createStereoPanner = prevPanner;
    sfx.setMuted(false);
    sfx.setSfxEnabled(true);
    mock.restore();
  }
});

test('real-world train horns, crossing bell, air-brake hiss, superbike exhaust, and eVTOL pass-by synthesize cleanly and respect SFX gating', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setMuted(false);
    sfx.setSfxEnabled(true);

    const osc0 = mock.createdOscs.length;
    const src0 = mock.createdSources.length;
    sfx.playTrainHorn('metro', -0.4, 0);
    assert.ok(mock.createdOscs.length >= osc0 + 3, 'metro train horn should layer 3-chime Nathan K3LA chord');
    assert.ok(mock.createdSources.length >= src0 + 1, 'metro train horn should emit compressed-air valve puff');

    const osc1 = mock.createdOscs.length;
    sfx.playTrainHorn('crossing', 0.35, 1);
    assert.ok(mock.createdOscs.length >= osc1 + 6, 'crossing train horn should schedule two 3-chime warning blasts');

    const osc2 = mock.createdOscs.length;
    sfx.playRailCrossingBell(0.2);
    assert.ok(mock.createdOscs.length >= osc2 + 4, 'rail crossing bell should layer metallic harmonic partials');

    const oscRumble = mock.createdOscs.length;
    const srcRumble = mock.createdSources.length;
    sfx.playTrainApproachRumble(0.85, -0.3, true);
    assert.ok(mock.createdSources.length >= srcRumble + 1, 'train approach rumble should emit deep rail vibration noise');
    assert.ok(mock.createdOscs.length >= oscRumble + 2, 'train approach rumble should emit dual steel rail-joint clacks');

    const src1 = mock.createdSources.length;
    sfx.playAirBrakeHiss(-0.2);
    assert.ok(mock.createdSources.length >= src1 + 2, 'air-brake hiss should emit pneumatic hiss + brake-pad rumble');

    const osc3 = mock.createdOscs.length;
    const src2 = mock.createdSources.length;
    sfx.playBikePassBy(0.8, false, 0.5);
    assert.ok(mock.createdOscs.length >= osc3 + 2, 'superbike pass-by should emit dual engine Doppler oscillators');
    assert.ok(mock.createdSources.length >= src2 + 1, 'superbike pass-by should emit airflow swoosh');

    const osc4 = mock.createdOscs.length;
    const src3 = mock.createdSources.length;
    sfx.playFlyingCarPassBy(0.75, -0.5);
    assert.ok(mock.createdOscs.length >= osc4 + 1, 'flying car pass-by should emit electric turbine whine');
    assert.ok(mock.createdSources.length >= src3 + 1, 'flying car pass-by should emit ducted-fan air whoosh');

    // Gating check
    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    const blockedSrc = mock.createdSources.length;
    sfx.playTrainHorn('metro');
    sfx.playTrainHorn('crossing');
    sfx.playRailCrossingBell();
    sfx.playTrainApproachRumble();
    sfx.playAirBrakeHiss();
    sfx.playBikePassBy();
    sfx.playFlyingCarPassBy();
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('setWaterfallAmbience synthesizes multi-layer stereo waterfall rush and respects fadeout and SFX mute', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    sfx.setWaterfallAmbience(0.45);
    assert.equal(sfx.getWaterfallAmbienceIntensity(), 0.45);
    assert.ok(mock.createdSources.length >= 4, 'waterfall ambience must layer rumble, L/R cascade, and spray noise');
    assert.ok(mock.createdOscs.length >= 1, 'waterfall ambience must include organic flow swell LFO');

    // Modulating intensity reuses existing channel without creating duplicate loops
    const srcCount = mock.createdSources.length;
    sfx.setWaterfallAmbience(0.28);
    assert.equal(sfx.getWaterfallAmbienceIntensity(), 0.28);
    assert.equal(mock.createdSources.length, srcCount);

    // Zero intensity fades down and resets intensity
    sfx.setWaterfallAmbience(0);
    assert.equal(sfx.getWaterfallAmbienceIntensity(), 0);

    // Disabled SFX prevents starting new audio graph nodes
    sfx.setSfxEnabled(false);
    sfx.setWaterfallAmbience(0.5);
    assert.equal(sfx.getWaterfallAmbienceIntensity(), 0.5);
    assert.equal(mock.createdSources.length, srcCount);
  } finally {
    sfx.setWaterfallAmbience(0);
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('lobby SFX suite (playUiClick, playUiBack, playChatMessage, playNotification, playBadgeEarn) synthesizes layered audio and respects mute', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);

    const osc0 = mock.createdOscs.length;
    sfx.playUiClick();
    assert.ok(mock.createdOscs.length >= osc0 + 2, 'playUiClick should layer tactile body + crystalline tick');

    const osc1 = mock.createdOscs.length;
    sfx.playUiBack();
    assert.ok(mock.createdOscs.length >= osc1 + 1, 'playUiBack should emit descending matte release tone');

    const osc2 = mock.createdOscs.length;
    sfx.playChatMessage(false);
    assert.ok(mock.createdOscs.length >= osc2 + 2, 'incoming playChatMessage should emit dual-note glass pop');

    const osc3 = mock.createdOscs.length;
    sfx.playNotification('invite');
    assert.ok(mock.createdOscs.length >= osc3 + 6, 'invite playNotification should emit 3-note harmonic chime');

    const osc4 = mock.createdOscs.length;
    const src4 = mock.createdSources.length;
    sfx.playBadgeEarn('mythic');
    assert.ok(mock.createdOscs.length >= osc4 + 9, 'playBadgeEarn should layer thump + glittering bell arpeggio');
    assert.ok(mock.createdSources.length >= src4 + 1, 'playBadgeEarn should include metallic emblem stamp snap');

    // Respects SFX mute
    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    const blockedSrc = mock.createdSources.length;
    sfx.playUiClick();
    sfx.playUiBack();
    sfx.playChatMessage(true);
    sfx.playNotification('reward');
    sfx.playBadgeEarn('gold');
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

test('playStartAction synthesizes layered console launch SFX and respects mute/SFX gating', () => {
  const mock = installMockWebAudio();
  const sfx = new SoundEngine();
  try {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);

    const oscBefore = mock.createdOscs.length;
    const srcBefore = mock.createdSources.length;
    sfx.playStartAction();
    assert.ok(
      mock.createdOscs.length >= oscBefore + 4,
      'playStartAction should layer sub ignition punch + 3-note power-fifth chime',
    );
    assert.ok(
      mock.createdSources.length >= srcBefore + 2,
      'playStartAction should layer tactile switch snap + upward turbine air sheen',
    );

    sfx.setSfxEnabled(false);
    const blockedOsc = mock.createdOscs.length;
    const blockedSrc = mock.createdSources.length;
    sfx.playStartAction();
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);

    sfx.setSfxEnabled(true);
    sfx.setMuted(true);
    sfx.playStartAction();
    assert.equal(mock.createdOscs.length, blockedOsc);
    assert.equal(mock.createdSources.length, blockedSrc);
  } finally {
    sfx.setSfxEnabled(true);
    sfx.setMuted(false);
    mock.restore();
  }
});

