// Subtle synthesized parchment page-turn audio using Web Audio API.
// Disabled by default and only triggered when explicitly enabled by the user.

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playPaperFlipSound(intensity: 'soft' | 'full' = 'full'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = intensity === 'full' ? 0.34 : 0.22;
    const sampleRate = ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Textured paper friction envelope
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      const bell = Math.sin(progress * Math.PI);
      const crispness = Math.sin(progress * Math.PI * 5) * 0.12 + 0.88;
      data[i] = (Math.random() * 2 - 1) * bell * crispness * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1400, now);
    bandpass.frequency.exponentialRampToValueAtTime(2900, now + duration * 0.45);
    bandpass.frequency.exponentialRampToValueAtTime(950, now + duration);
    bandpass.Q.value = 1.1;

    const highshelf = ctx.createBiquadFilter();
    highshelf.type = 'highshelf';
    highshelf.frequency.value = 3200;
    highshelf.gain.value = -6;

    const gain = ctx.createGain();
    const peakGain = intensity === 'full' ? 0.085 : 0.05;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(bandpass);
    bandpass.connect(highshelf);
    highshelf.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}
