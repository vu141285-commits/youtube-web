import type { EqSettings } from '../types/media';
import { EQ_BAND_FREQS } from './player';

/**
 * Web Audio API 10-band graphic equalizer + preamp + bass boost + stereo width virtualizer.
 * Connects to a local HTMLMediaElement (<audio> / <video>) once so users get genuine DSP sound processing.
 */
class WebAudioEqEngine {
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private attachedEl: HTMLMediaElement | null = null;
  private preampNode: GainNode | null = null;
  private bassNode: BiquadFilterNode | null = null;      // 80 Hz Sub-Bass lowshelf
  private clarityNode: BiquadFilterNode | null = null;   // 6 kHz Clarity / Treble
  private echoWetGain: GainNode | null = null;           // Ambience echo wet mix
  private compressorNode: DynamicsCompressorNode | null = null;
  private makeupGain: GainNode | null = null;            // Dynamic boost makeup gain
  private midGain: GainNode | null = null;
  private sideGain: GainNode | null = null;              // Extrastereo width
  private lfoDepthGain: GainNode | null = null;          // Stereo motion (Pulsator) depth
  private bandFilters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;

  private previewGain: GainNode | null = null;
  private previewOscs: OscillatorNode[] = [];
  private previewTimer: number | null = null;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.preampNode) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = this.ctx ?? new AudioCtx();
    const preamp = ctx.createGain();

    // 1. Sub-Bass 80 Hz lowshelf
    const bass = ctx.createBiquadFilter();
    bass.type = 'lowshelf';
    bass.frequency.value = 80;

    // 2. Clarity 6 kHz highshelf / presence
    const clarity = ctx.createBiquadFilter();
    clarity.type = 'highshelf';
    clarity.frequency.value = 6000;

    // Legacy 10-band filter nodes kept neutral when using 6-channel DSP mode
    const bands = EQ_BAND_FREQS.map((freq, idx) => {
      const filter = ctx.createBiquadFilter();
      filter.type =
        idx === 0 ? 'lowshelf' : idx === EQ_BAND_FREQS.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = idx === 0 || idx === EQ_BAND_FREQS.length - 1 ? 0.7 : 1.4;
      filter.gain.value = 0;
      return filter;
    });

    // 3. Ambience / Space Echo (delay + damped feedback)
    const dryGain = ctx.createGain();
    dryGain.gain.value = 1;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.24;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 3800;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.36;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0;
    const echoSum = ctx.createGain();

    // 4. Dynamic Boost (Compressor + Makeup Gain)
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    const makeup = ctx.createGain();
    makeup.gain.value = 1;

    // 5. Surround Sound (Mid/Side Extrastereo matrix)
    const splitter = ctx.createChannelSplitter(2);
    const merger = ctx.createChannelMerger(2);
    const midSum = ctx.createGain();
    const sideDiff = ctx.createGain();
    const sideNeg = ctx.createGain();
    sideNeg.gain.value = -1;
    const midOut = ctx.createGain();
    const sideOut = ctx.createGain();
    const sideOutNeg = ctx.createGain();
    sideOutNeg.gain.value = -1;

    // 6. Stereo Motion (3D Left-Right Pulsator via LFO -> StereoPannerNode)
    const pulsatorPanner = ctx.createStereoPanner();
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.35; // gentle 3D sweep
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0;
    lfo.connect(lfoDepth);
    lfoDepth.connect(pulsatorPanner.pan);
    lfo.start();

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;

    // Wire series EQ chain
    preamp.connect(bass);
    bass.connect(clarity);
    let prev: AudioNode = clarity;
    for (const b of bands) {
      prev.connect(b);
      prev = b;
    }

    // Wire Ambience Echo parallel wet/dry bus
    prev.connect(dryGain);
    dryGain.connect(echoSum);
    prev.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(echoWet);
    echoWet.connect(echoSum);

    // Wire Compressor + Makeup
    echoSum.connect(compressor);
    compressor.connect(makeup);

    // Wire Mid/Side Extrastereo
    makeup.connect(splitter);
    splitter.connect(midSum, 0);
    splitter.connect(midSum, 1);
    splitter.connect(sideDiff, 0);
    splitter.connect(sideNeg, 1);
    sideNeg.connect(sideDiff);

    midSum.gain.value = 0.5;
    sideDiff.gain.value = 0.5;
    midSum.connect(midOut);
    sideDiff.connect(sideOut);
    sideOut.connect(sideOutNeg);

    midOut.connect(merger, 0, 0);
    midOut.connect(merger, 0, 1);
    sideOut.connect(merger, 0, 0);
    sideOutNeg.connect(merger, 0, 1);

    // Wire 3D Pulsator Panner -> Analyser -> Output
    merger.connect(pulsatorPanner);
    pulsatorPanner.connect(analyser);
    analyser.connect(ctx.destination);

    this.ctx = ctx;
    this.preampNode = preamp;
    this.bassNode = bass;
    this.clarityNode = clarity;
    this.echoWetGain = echoWet;
    this.bandFilters = bands;
    this.compressorNode = compressor;
    this.makeupGain = makeup;
    this.midGain = midOut;
    this.sideGain = sideOut;
    this.lfoDepthGain = lfoDepth;
    this.analyser = analyser;

    return ctx;
  }

  attach(el: HTMLMediaElement): void {
    if (this.attachedEl === el) return;
    try {
      const ctx = this.ensureGraph();
      if (!ctx || !this.preampNode) return;
      const source = ctx.createMediaElementSource(el);
      source.connect(this.preampNode);
      this.sourceNode = source;
      this.attachedEl = el;
    } catch {
      // Ignore if element is already attached or browser forbids Web Audio capture
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  apply(eq: EqSettings, stableVolume: boolean): void {
    if (!this.ctx || !this.preampNode || !this.bassNode) return;
    const now = this.ctx.currentTime;
    const active = eq.enabled;
    const dsp = eq.dsp ?? {
      clarity: 0,
      ambience: 0,
      surround: 0,
      stereoMotion: 0,
      dynamicBoost: 0,
      bassBoost: 0,
    };

    const preampLinear = active ? Math.pow(10, eq.preampDb / 20) : 1;
    this.preampNode.gain.setTargetAtTime(preampLinear, now, 0.03);

    // Sub-Bass (80Hz): 0..100% -> 0..+14 dB
    this.bassNode.gain.setTargetAtTime(active ? (dsp.bassBoost / 100) * 14 : 0, now, 0.03);

    // Clarity (6kHz): 0..100% -> 0..+12 dB
    if (this.clarityNode) {
      this.clarityNode.gain.setTargetAtTime(active ? (dsp.clarity / 100) * 12 : 0, now, 0.03);
    }

    // Ambience Echo: 0..100% -> 0..0.42 wet gain
    if (this.echoWetGain) {
      this.echoWetGain.gain.setTargetAtTime(active ? (dsp.ambience / 100) * 0.42 : 0, now, 0.04);
    }

    // Surround Extrastereo: 0..100% -> 1.0..2.5 width
    if (this.midGain && this.sideGain) {
      const width = active ? 1.0 + (dsp.surround / 100) * 1.5 : 1.0;
      this.midGain.gain.setTargetAtTime(1, now, 0.03);
      this.sideGain.gain.setTargetAtTime(width, now, 0.03);
    }

    // Stereo Motion Pulsator LFO depth: 0..100% -> 0..0.85 pan sweep
    if (this.lfoDepthGain) {
      this.lfoDepthGain.gain.setTargetAtTime(active ? (dsp.stereoMotion / 100) * 0.85 : 0, now, 0.05);
    }

    // Dynamic Boost Compressor + makeup gain
    if (this.compressorNode && this.makeupGain) {
      const amount = active ? dsp.dynamicBoost / 100 : 0;
      const effectiveRatio = Math.max(stableVolume ? 3 : 1, 1 + amount * 7);
      const effectiveThreshold = amount > 0 ? -amount * 26 : stableVolume ? -14 : 0;
      this.compressorNode.ratio.setTargetAtTime(effectiveRatio, now, 0.05);
      this.compressorNode.threshold.setTargetAtTime(effectiveThreshold, now, 0.05);
      this.makeupGain.gain.setTargetAtTime(1 + amount * 0.45, now, 0.05);
    }

    this.bandFilters.forEach((filter) => {
      filter.gain.setTargetAtTime(0, now, 0.03);
    });
  }

  /**
   * Starts a gentle full-spectrum musical chord + rhythmic pulse through the exact 10-band EQ bus
   * so users can audition low/mid/high frequency changes immediately without a local file.
   */
  startPreview(eq: EqSettings, stableVolume: boolean): void {
    this.stopPreview();
    const ctx = this.ensureGraph();
    if (!ctx || !this.preampNode) return;
    this.resume();
    this.apply(eq, stableVolume);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.15);
    master.connect(this.preampNode);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 12000;
    lp.connect(master);

    // Rich harmonic spread covering sub-bass (65 Hz) through air (8-16 kHz)
    const freqs = [65.41, 130.81, 196.0, 261.63, 329.63, 493.88, 987.77];
    const oscs: OscillatorNode[] = freqs.map((hz, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : i < 3 ? 'triangle' : 'sawtooth';
      osc.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.55 : i < 3 ? 0.22 : 0.045;
      const pan = ctx.createStereoPanner();
      pan.pan.value = i === 0 ? 0 : (i % 2 === 0 ? -0.45 : 0.45);
      osc.connect(g);
      g.connect(pan);
      pan.connect(lp);
      osc.start();
      return osc;
    });

    // Subtle harmonic pulse so highs and dynamics feel alive
    const pulse = () => {
      if (!this.ctx || !this.previewGain) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.28);
    };

    this.previewGain = master;
    this.previewOscs = oscs;
    pulse();
    this.previewTimer = window.setInterval(pulse, 750);
  }

  stopPreview(): void {
    if (this.previewTimer !== null) {
      window.clearInterval(this.previewTimer);
      this.previewTimer = null;
    }
    for (const osc of this.previewOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    this.previewOscs = [];
    if (this.previewGain) {
      try {
        this.previewGain.disconnect();
      } catch {
        // ignore
      }
      this.previewGain = null;
    }
  }

  isPreviewPlaying(): boolean {
    return this.previewGain !== null;
  }

  readSpectrum(bins = 24): number[] {
    if (!this.analyser) return [];
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const out: number[] = [];
    const step = Math.max(1, Math.floor(data.length / bins));
    for (let i = 0; i < bins; i++) {
      let sum = 0;
      const start = i * step;
      for (let j = 0; j < step; j++) {
        sum += data[start + j] ?? 0;
      }
      out.push(sum / (step * 255));
    }
    return out;
  }

  getNodeStatus(): boolean {
    return this.sourceNode !== null || this.previewGain !== null;
  }
}

export const audioEqEngine = new WebAudioEqEngine();
