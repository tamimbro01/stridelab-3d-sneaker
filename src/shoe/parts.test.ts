import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCrossSectionAt,
  SHOE_MIN_X,
  SHOE_MAX_X,
  soleBoundsAt,
  soleBottomYAt,
  upperTopYAt,
} from './lastMath';
import {
  SHOE_PARTS,
  createInitialPartsState,
  computePartTargetOffset,
  togglePartVisibility,
  isolatePart,
  resetSinglePart,
  getPartDefinition,
  getCameraPreset,
  clampOffset,
} from './parts';

test('shoe last cross-sections remain valid and well-proportioned from heel to toe', () => {
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const cs = getCrossSectionAt(t);
    assert.ok(cs.x >= SHOE_MIN_X - 1e-6 && cs.x <= SHOE_MAX_X + 1e-6);
    assert.ok(cs.zLateral > 0, `zLateral must be positive at t=${t}`);
    assert.ok(cs.zMedial < 0, `zMedial must be negative at t=${t}`);
    assert.ok(cs.soleTopY > cs.soleBottomY, `soleTopY must exceed soleBottomY at t=${t}`);
    assert.ok(cs.upperTopY > cs.soleTopY, `upperTopY must exceed soleTopY at t=${t}`);
  }

  // Toe spring rises compared to midfoot flat ground contact
  assert.ok(soleBottomYAt(1.0) > soleBottomYAt(0.4));
  assert.equal(Math.round(soleBottomYAt(0.45) * 1000), 0);

  // Arch waist (t=0.38) is narrower on medial side than forefoot ball (t=0.7)
  const arch = soleBoundsAt(0.38);
  const ball = soleBoundsAt(0.7);
  assert.ok(Math.abs(ball.zMedial) > Math.abs(arch.zMedial));

  // Tongue crest (t=0.42) is taller than ankle collar dip (t=0.22)
  assert.ok(upperTopYAt(0.42) > upperTopYAt(0.22));
});

test('explode offset combines explode vector and custom offset accurately', () => {
  const outsole = getPartDefinition('outsole');
  const zero = computePartTargetOffset(outsole, 0, { x: 0, y: 0, z: 0 });
  assert.deepEqual(zero, { x: 0, y: 0, z: 0 });

  const exploded = computePartTargetOffset(outsole, 0.5, { x: 0.1, y: -0.1, z: 0.2 });
  assert.ok(Math.abs(exploded.x - 0.1) < 1e-6);
  assert.ok(Math.abs(exploded.y - (outsole.explodeVector.y * 0.5 - 0.1)) < 1e-6);
  assert.ok(Math.abs(exploded.z - 0.2) < 1e-6);

  // Clamping prevents extreme explode inputs
  const clamped = computePartTargetOffset(outsole, 3, { x: 0, y: 0, z: 0 });
  assert.deepEqual(clamped, outsole.explodeVector);
});

test('part visibility, isolate, and reset transitions work cleanly', () => {
  let state = createInitialPartsState();
  assert.equal(Object.keys(state).length, SHOE_PARTS.length);
  assert.equal(state.side_logo.visible, true);

  state = togglePartVisibility(state, 'side_logo');
  assert.equal(state.side_logo.visible, false);

  // Isolating a part hides all others and shows the target part
  state = isolatePart(state, 'bungee_laces');
  assert.equal(state.bungee_laces.visible, true);
  assert.equal(state.upper_mesh.visible, false);
  assert.equal(state.outsole.visible, false);

  // Isolating the same already-isolated part restores all parts
  state = isolatePart(state, 'bungee_laces');
  assert.equal(state.upper_mesh.visible, true);
  assert.equal(state.outsole.visible, true);

  // Mutate and reset single part
  state = {
    ...state,
    outsole: {
      visible: false,
      offset: { x: 0.5, y: 0.2, z: -0.3 },
      rotation: { x: 0.4, y: 0.1, z: 0 },
      color: '#111111',
    },
  };
  state = resetSinglePart(state, 'outsole');
  assert.equal(state.outsole.visible, true);
  assert.deepEqual(state.outsole.offset, { x: 0, y: 0, z: 0 });
  assert.equal(state.outsole.color, getPartDefinition('outsole').defaultColor);
});

test('clampOffset bounds offsets and camera presets resolve cleanly', () => {
  const clamped = clampOffset({ x: 5, y: -4, z: 0.5 }, 1.5);
  assert.deepEqual(clamped, { x: 1.5, y: -1.5, z: 0.5 });
  assert.equal(getCameraPreset('hero').id, 'hero');
  assert.equal(getCameraPreset('lateral').id, 'lateral');
});
