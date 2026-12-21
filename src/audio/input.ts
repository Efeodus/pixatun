// Microphone / audio interface input with device selection and software gain.
export interface InputDevice { deviceId: string; label: string }

export class AudioInput {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private src: MediaStreamAudioSourceNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private gainNode: GainNode | null = null;
  gain = 1;
  buf = new Float32Array(8192);

  get sampleRate() { return this.ctx?.sampleRate ?? 48000; }

  async start(deviceId?: string): Promise<void> {
    this.stop();
    const base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 } } as MediaTrackConstraints;
    const wanted = deviceId ? { ...base, deviceId: { exact: deviceId } } : base;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: wanted });
    } catch (e) {
      if (deviceId && (e as DOMException).name === 'OverconstrainedError') this.stream = await navigator.mediaDevices.getUserMedia({ audio: base });
      else throw e;
    }
    this.ctx = this.ctx ?? new AudioContext({ latencyHint: 'interactive' });
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 8192;
    this.analyser.smoothingTimeConstant = 0;
    // Sum both channels (an interface often delivers the guitar on one side only; plain downmix would halve it),
    // then apply software gain before analysis.
    this.splitter = this.ctx.createChannelSplitter(2);
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = this.gain;
    this.src.connect(this.splitter);
    this.splitter.connect(this.gainNode, 0);
    this.splitter.connect(this.gainNode, 1);
    this.gainNode.connect(this.analyser);
  }

  setGain(g: number) {
    this.gain = g;
    if (this.gainNode && this.ctx) this.gainNode.gain.setTargetAtTime(g, this.ctx.currentTime, 0.03);
  }

  /** Fill and return the last `n` samples. */
  read(n: number): Float32Array {
    this.analyser?.getFloatTimeDomainData(this.buf);
    return this.buf.subarray(this.buf.length - n);
  }

  get activeDeviceId(): string { return this.stream?.getAudioTracks()[0]?.getSettings().deviceId ?? ''; }

  stop() {
    this.src?.disconnect(); this.splitter?.disconnect(); this.gainNode?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.src = null; this.splitter = null; this.gainNode = null; this.stream = null; this.analyser = null;
  }
}

export async function listInputs(): Promise<InputDevice[]> {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === 'audioinput').map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Mikrofon ${i + 1}` }));
}
