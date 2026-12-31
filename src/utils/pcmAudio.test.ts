import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base64ToFloat32Pcm,
  computeRms,
  downsampleFloat32,
  float32ToInt16PcmBase64,
} from './pcmAudio.ts';

test('float32ToInt16PcmBase64 and base64ToFloat32Pcm round-trip audio faithfully', () => {
  const input = new Float32Array([0, 0.5, -0.5, 0.99, -0.99, 0.25]);
  const b64 = float32ToInt16PcmBase64(input);
  const decoded = base64ToFloat32Pcm(b64);

  assert.equal(decoded.length, input.length);
  for (let i = 0; i < input.length; i++) {
    assert.ok(Math.abs(decoded[i] - input[i]) < 0.001, `Sample ${i} drifted`);
  }
});

test('downsampleFloat32 halves buffer length from 32kHz to 16kHz', () => {
  const input = new Float32Array(320).fill(0.5);
  const out = downsampleFloat32(input, 32000, 16000);
  assert.equal(out.length, 160);
  assert.ok(Math.abs(out[0] - 0.5) < 0.001);
});

test('computeRms returns 0 for silence and clamps loud audio to 1', () => {
  assert.equal(computeRms(new Float32Array(64)), 0);
  assert.equal(computeRms(new Float32Array(64).fill(1)), 1);
  const mild = computeRms(new Float32Array(64).fill(0.1));
  assert.ok(mild > 0 && mild < 1);
});
