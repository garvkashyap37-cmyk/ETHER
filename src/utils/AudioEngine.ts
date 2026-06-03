// Web Audio API Sound Generator for Ether Wellness App
// Generates high-quality procedural audio for focus sessions without loading heavy assets.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterVolume: GainNode | null = null;
  private activeNodes: {
    source: AudioNode | null;
    filters: AudioNode[];
    lfo?: OscillatorNode;
  } = { source: null, filters: [] };

  private isPlaying = false;
  private currentType: 'rain' | 'static' | 'theta' | null = null;

  private init() {
    if (this.ctx) return;
    // @ts-ignore
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterVolume = this.ctx.createGain();
    this.masterVolume.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.masterVolume.connect(this.ctx.destination);
  }

  private createWhiteNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error('AudioContext not initialized');
    const bufferSize = 2 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setVolume(volume: number) {
    this.init();
    if (this.masterVolume && this.ctx) {
      this.masterVolume.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 0.1);
    }
  }

  public getPlayingType(): 'rain' | 'static' | 'theta' | null {
    return this.isPlaying ? this.currentType : null;
  }

  public start(type: 'rain' | 'static' | 'theta') {
    this.init();
    if (!this.ctx || !this.masterVolume) return;

    this.stop();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    this.currentType = type;

    try {
      if (type === 'static') {
        // Soft White/Pink Noise
        const buffer = this.createWhiteNoiseBuffer();
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // Bandpass filter to make it gentle and "soft static"
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, this.ctx.currentTime);
        filter.Q.setValueAtTime(0.7, this.ctx.currentTime);

        source.connect(filter);
        filter.connect(this.masterVolume);
        source.start(0);

        this.activeNodes = { source, filters: [filter] };
      } else if (type === 'rain') {
        // Synthesizing rain using filtered white noise modulated by a low-frequency oscillator (LFO)
        const buffer = this.createWhiteNoiseBuffer();
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // Lowpass filter for rumble
        const lowpass = this.ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(450, this.ctx.currentTime);

        // Highpass filter for droplets
        const highpass = this.ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.setValueAtTime(1000, this.ctx.currentTime);

        // Gain node for rain droplet density modulation (LFO)
        const modulator = this.ctx.createGain();
        modulator.gain.setValueAtTime(0.4, this.ctx.currentTime);

        const lfo = this.ctx.createOscillator();
        lfo.frequency.setValueAtTime(0.8, this.ctx.currentTime); // 0.8 Hz wave for swaying rain density

        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(0.2, this.ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(modulator.gain);

        source.connect(lowpass);
        source.connect(highpass);

        lowpass.connect(modulator);
        highpass.connect(modulator);

        modulator.connect(this.masterVolume);

        source.start(0);
        lfo.start(0);

        this.activeNodes = { source, filters: [lowpass, highpass, modulator, lfoGain], lfo };
      } else if (type === 'theta') {
        // Binaural Beats: 150Hz in Left ear, 154Hz in Right ear (4Hz Deep Theta difference)
        const splitter = this.ctx.createChannelMerger(2);

        // Left channel oscillator (150Hz)
        const oscL = this.ctx.createOscillator();
        oscL.type = 'sine';
        oscL.frequency.setValueAtTime(150, this.ctx.currentTime);

        // Right channel oscillator (154Hz)
        const oscR = this.ctx.createOscillator();
        oscR.type = 'sine';
        oscR.frequency.setValueAtTime(154, this.ctx.currentTime);

        // Create individual gains to route
        const gainL = this.ctx.createGain();
        const gainR = this.ctx.createGain();
        gainL.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gainR.gain.setValueAtTime(0.5, this.ctx.currentTime);

        oscL.connect(gainL);
        oscR.connect(gainR);

        // Connect left/right signals to separate channels in splitter
        gainL.connect(splitter, 0, 0);
        gainR.connect(splitter, 0, 1);

        // Apply a gentle lowpass filter to make the wave extremely warm and heavy
        const warmFilter = this.ctx.createBiquadFilter();
        warmFilter.type = 'lowpass';
        warmFilter.frequency.setValueAtTime(200, this.ctx.currentTime);

        splitter.connect(warmFilter);
        warmFilter.connect(this.masterVolume);

        oscL.start(0);
        oscR.start(0);

        // Store oscL as source, oscR is cleaned up by association
        this.activeNodes = {
          source: oscL,
          filters: [oscR, gainL, gainR, splitter, warmFilter]
        };
      }
    } catch (err) {
      console.error('Failed to start sound synthesized in Web Audio:', err);
    }
  }

  public stop() {
    this.isPlaying = false;
    this.currentType = null;

    if (this.activeNodes.source) {
      try {
        (this.activeNodes.source as any).stop?.();
      } catch (_) {}
      this.activeNodes.source = null;
    }

    if (this.activeNodes.lfo) {
      try {
        this.activeNodes.lfo.stop();
      } catch (_) {}
      this.activeNodes.lfo = undefined;
    }

    // Stop and disconnect any dependent nodes (like secondary oscillators or filters)
    this.activeNodes.filters.forEach(node => {
      try {
        (node as any).stop?.();
      } catch (_) {}
      try {
        node.disconnect();
      } catch (_) {}
    });
    this.activeNodes.filters = [];
  }
}

// Export a singleton instance
export const audioInstance = typeof window !== 'undefined' ? new AudioEngine() : null;
