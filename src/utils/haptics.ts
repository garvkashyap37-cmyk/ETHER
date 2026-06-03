/**
 * Web Audio API synthesizer for premium, organic UI sound feedback.
 * Provides soft tab clicks and rewards check-in chimes.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    // @ts-ignore
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

/**
 * Plays a ultra-soft, premium tactile click sound.
 * Similar to iOS lock or keyboard tap, but softer and organic.
 */
export function playTabTap() {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Resume context if suspended (browser security autoplays)
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  // Pitch curve from 350Hz down to 120Hz for organic bottom tap
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);

  // Quick decay volume envelope
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.05);
}

/**
 * Plays an ascending premium crystal chime arpeggio.
 * Used for successful daily wellness streak check-ins.
 */
export function playChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const now = ctx.currentTime;
  
  // Pentatonic scale arpeggio notes: F5 (698.46 Hz), Ab5 (830.61 Hz), Bb5 (932.33 Hz), C6 (1046.50 Hz), Eb6 (1244.51 Hz)
  const notes = [698.46, 830.61, 932.33, 1046.50, 1244.51];
  const noteDuration = 0.28;
  const noteInterval = 0.06; // Delay between notes

  notes.forEach((freq, idx) => {
    const noteTime = now + idx * noteInterval;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, noteTime);
    
    // Add subtle frequency vibrato/glissando
    osc.frequency.linearRampToValueAtTime(freq * 1.002, noteTime + noteDuration);

    // Fade envelope: rapid attack, smooth exponential decay
    gain.gain.setValueAtTime(0.0001, noteTime);
    gain.gain.linearRampToValueAtTime(0.08, noteTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + noteDuration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteTime);
    osc.stop(noteTime + noteDuration);
  });
}
