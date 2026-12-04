import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GameStateManager,
  shouldRender3DLoop,
  shouldStepGameplayLoop,
} from './stateManager';

test('shouldRender3DLoop pauses Three.js rendering behind menus, shop, matchmaking, and game over', () => {
  assert.equal(shouldRender3DLoop('intro'), false);
  assert.equal(shouldRender3DLoop('splash'), false);
  assert.equal(shouldRender3DLoop('loading'), false);
  assert.equal(shouldRender3DLoop('title'), false);
  assert.equal(shouldRender3DLoop('shop'), false);
  assert.equal(shouldRender3DLoop('matchmaking'), false);
  assert.equal(shouldRender3DLoop('gameover'), false);

  assert.equal(shouldRender3DLoop('playing'), true);
  assert.equal(shouldRender3DLoop('paused'), true);

  assert.equal(shouldStepGameplayLoop('playing'), true);
  assert.equal(shouldStepGameplayLoop('paused'), false);
  assert.equal(shouldStepGameplayLoop('title'), false);
});

test('GameStateManager validates transitions across menu, shop, matchmaking, gameplay, pause, and game over', () => {
  const sm = new GameStateManager('intro');
  const transitions: string[] = [];
  const unsub = sm.subscribe((next, prev) => {
    transitions.push(`${prev}->${next}`);
  });

  assert.equal(sm.getState(), 'intro');
  assert.equal(sm.isRender3DActive(), false);

  // Invalid jump directly from intro -> shop should be blocked when force=false
  assert.equal(sm.transitionTo('shop'), false);
  assert.equal(sm.getState(), 'intro');

  // Valid lifecycle flow
  assert.equal(sm.transitionTo('splash'), true);
  assert.equal(sm.transitionTo('loading'), true);
  assert.equal(sm.transitionTo('title'), true);
  assert.equal(sm.transitionTo('shop'), true);
  assert.equal(sm.isRender3DActive(), false);
  assert.equal(sm.transitionTo('title'), true);
  assert.equal(sm.transitionTo('matchmaking'), true);
  assert.equal(sm.transitionTo('playing'), true);
  assert.equal(sm.isRender3DActive(), true);
  assert.equal(sm.isGameplayActive(), true);

  assert.equal(sm.transitionTo('paused'), true);
  assert.equal(sm.isRender3DActive(), true);
  assert.equal(sm.isGameplayActive(), false);

  assert.equal(sm.transitionTo('playing'), true);
  assert.equal(sm.transitionTo('gameover'), true);
  assert.equal(sm.isRender3DActive(), false);
  assert.equal(sm.transitionTo('title'), true);

  assert.equal(sm.getPreviousState(), 'gameover');
  assert.ok(sm.getHistory().length >= 10);
  assert.ok(transitions.includes('title->shop'));
  assert.ok(transitions.includes('matchmaking->playing'));
  assert.ok(transitions.includes('playing->gameover'));

  unsub();
  sm.transitionTo('shop');
  assert.equal(transitions[transitions.length - 1], 'gameover->title');
});
