// Tara, the companion in the corner. This file stays tiny: three.js and her model are only fetched
// when createCompanion() is first called, so the portrait can be shown straight away.
export { portraitSVG } from './companion-portrait.js';

/**
 * @returns {Promise<null | {mood(name, {ms}?), mouth(level), look(x, y), pause(), resume(), dispose()}>}
 * moods: idle, wave, listen, think, talk, celebrate, calm, concern. wave and celebrate end by themselves.
 */
export async function createCompanion(canvas, { reduced = false } = {}) {
  try {
    const { createRig } = await import('./companion-rig.js');
    return await createRig(canvas, { reduced });
  } catch (e) {
    console.warn('companion unavailable', e);
    return null;
  }
}
