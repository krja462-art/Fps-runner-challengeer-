import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveZoneAudioProfile,
  soundEngine,
  ZONE_AMBIENCE_CROSSFADE_SEC,
  ZONE_AUDIO_PROFILES,
} from './audio';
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
