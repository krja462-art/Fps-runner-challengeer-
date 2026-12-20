import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getVoiceStatusLabel,
  INITIAL_VOICE_CHAT_STATE,
  LiveVoiceChatController,
  shouldInitiateVoiceOffer,
  type VoiceSignalingTransport,
} from './voiceChatService';
import type { VoiceSignalRecord } from '../firebase/squadMatchService';

test('shouldInitiateVoiceOffer deterministically elects one offerer without glare', () => {
  assert.equal(shouldInitiateVoiceOffer('alpha_uid', 'bravo_uid'), true);
  assert.equal(shouldInitiateVoiceOffer('bravo_uid', 'alpha_uid'), false);
  assert.equal(shouldInitiateVoiceOffer('same_uid', 'same_uid'), false);
  assert.equal(shouldInitiateVoiceOffer('', 'bravo_uid'), false);
});

test('LiveVoiceChatController manages speaker toggle, solo fallback, status labels, and clean endSession teardown', async () => {
  const sentSignals: Array<{ matchId: string; targetUid: string; type: string; micEnabled?: boolean }> = [];
  let subscribedHandler: ((signals: VoiceSignalRecord[]) => void) | null = null;
  let unsubscribed = false;

  const mockTransport: VoiceSignalingTransport = {
    async sendSignal(params) {
      sentSignals.push({
        matchId: params.matchId,
        targetUid: params.targetUid,
        type: params.type,
        micEnabled: params.micEnabled,
      });
      return 'sig_test_1';
    },
    subscribeSignals(_matchId, onSignals) {
      subscribedHandler = onSignals;
      return () => {
        unsubscribed = true;
      };
    },
  };

  const controller = new LiveVoiceChatController(mockTransport);
  const initial = controller.getState();
  assert.equal(initial.micEnabled, false);
  assert.equal(initial.speakerEnabled, true);
  assert.equal(initial.status, 'idle');

  // Solo session activates cleanly without requiring WebRTC peer
  controller.startSession({ matchId: null, localUid: null, peerUid: null });
  assert.equal(controller.getState().status, 'solo_ready');
  assert.equal(controller.getState().hasOnlineOpponent, false);

  // Speaker toggle immediately mutes & unmutes live voice output
  assert.equal(controller.toggleSpeaker(), false);
  assert.equal(controller.getState().speakerEnabled, false);
  assert.equal(getVoiceStatusLabel(controller.getState()), 'VOICE OFF');

  assert.equal(controller.toggleSpeaker(), true);
  assert.equal(controller.getState().speakerEnabled, true);

  // Turning mic on in AI / solo session (hasOnlineOpponent === false) is safely ignored without opening microphone
  const micResult = await controller.toggleMic();
  assert.equal(micResult, false);
  assert.equal(controller.getState().micEnabled, false);
  assert.equal(controller.getState().status, 'solo_ready');

  // Status labels reflect live connected voice combinations cleanly
  assert.equal(
    getVoiceStatusLabel({
      ...INITIAL_VOICE_CHAT_STATE,
      status: 'connected',
      micEnabled: true,
      speakerEnabled: true,
    }),
    'LIVE VOICE',
  );
  assert.equal(
    getVoiceStatusLabel({
      ...INITIAL_VOICE_CHAT_STATE,
      status: 'connected',
      micEnabled: true,
      speakerEnabled: false,
    }),
    'MIC ON · SPK OFF',
  );

  // Clean session teardown resets state safely
  controller.endSession();
  assert.equal(controller.getState().status, 'idle');
  assert.equal(controller.getState().micEnabled, false);
  assert.equal(sentSignals.length, 0);
  assert.equal(subscribedHandler, null);
  assert.equal(unsubscribed, false);
  controller.dispose();
});
