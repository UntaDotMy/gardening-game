// Tiny WebAudio sound effects for TerraBloom Garden: no audio files,
// just short oscillator blips made in the browser.
let audio = null;

export function playSound(kind) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const now = audio.currentTime;
    const notes = {
      plant: [[520, 0], [660, 0.07]],
      water: [[880, 0], [740, 0.09], [620, 0.18]],
      harvest: [[523, 0], [659, 0.08], [784, 0.16]],
      pull: [[300, 0], [240, 0.06]],
      day: [[392, 0], [523, 0.12]],
      error: [[180, 0]],
    }[kind] ?? [[440, 0]];
    for (const [freq, delay] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.18);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.2);
    }
  } catch {
    // Sound is decoration; a browser without audio still plays fine.
  }
}
