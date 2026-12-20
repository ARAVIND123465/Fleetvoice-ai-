/**
 * AudioWorkletProcessor capturing browser microphone audio into mono 16kHz signed PCM16 LE chunks.
 * Resamples accurately from hardware sampleRate using continuous phase linear interpolation.
 */
class FleetVoicePcmProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = (options && options.processorOptions) || {};
    this._targetRate = Number(opts.targetSampleRate) || 16000;
    this._chunkMs = Number(opts.chunkMs) || 100;
    this._chunkSamples = Math.max(160, Math.round((this._targetRate * this._chunkMs) / 1000));

    this._muted = false;
    this._paused = false;
    this._phase = 0;
    this._prevSample = 0;
    this._hasPrev = false;

    this._outBuffer = new Int16Array(this._chunkSamples);
    this._outOffset = 0;

    this.port.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'mute') {
        this._muted = Boolean(msg.muted);
        if (this._muted) this._resetBuffer();
      } else if (msg.type === 'pause') {
        this._paused = Boolean(msg.paused);
        if (this._paused) this._resetBuffer();
      } else if (msg.type === 'flush') {
        this._emitPartial();
      }
    };
  }

  _resetBuffer() {
    this._outOffset = 0;
  }

  _emitPartial() {
    if (this._outOffset <= 0) return;
    const chunk = this._outBuffer.slice(0, this._outOffset);
    this._outOffset = 0;
    this.port.postMessage({ type: 'pcm16', buffer: chunk.buffer }, [chunk.buffer]);
  }

  _pushInt16(sampleFloat) {
    const clamped = Math.max(-1, Math.min(1, sampleFloat));
    const pcm16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    this._outBuffer[this._outOffset++] = pcm16;
    if (this._outOffset >= this._chunkSamples) {
      const completed = new Int16Array(this._outBuffer);
      this._outOffset = 0;
      this.port.postMessage({ type: 'pcm16', buffer: completed.buffer }, [completed.buffer]);
    }
  }

  process(inputs) {
    if (this._muted || this._paused) {
      return true;
    }

    const inputGroup = inputs[0];
    if (!inputGroup || inputGroup.length === 0) {
      return true;
    }

    const primary = inputGroup[0];
    if (!primary || primary.length === 0) {
      return true;
    }

    // Mix down multi-channel mic safely to mono
    const channels = inputGroup.length;
    const mono = new Float32Array(primary.length);
    if (channels === 1) {
      mono.set(primary);
    } else {
      for (let i = 0; i < primary.length; i += 1) {
        let sum = 0;
        for (let ch = 0; ch < channels; ch += 1) {
          sum += inputGroup[ch][i] || 0;
        }
        mono[i] = sum / channels;
      }
    }

    // Fast path when hardware sample rate already matches target 16kHz
    if (sampleRate === this._targetRate) {
      for (let i = 0; i < mono.length; i += 1) {
        this._pushInt16(mono[i]);
      }
      return true;
    }

    // Continuous linear-interpolation resampling from hardware sampleRate -> 16000Hz
    const step = sampleRate / this._targetRate;
    let pos = this._phase;

    while (pos < mono.length) {
      const floorIdx = Math.floor(pos);
      const frac = pos - floorIdx;
      const s0 = floorIdx < 0 ? (this._hasPrev ? this._prevSample : mono[0]) : mono[floorIdx];
      const nextIdx = floorIdx + 1;
      const s1 = nextIdx < mono.length ? mono[nextIdx] : mono[mono.length - 1];
      this._pushInt16(s0 + (s1 - s0) * frac);
      pos += step;
    }

    this._prevSample = mono[mono.length - 1];
    this._hasPrev = true;
    this._phase = pos - mono.length;

    return true;
  }
}

registerProcessor('fleetvoice-pcm-processor', FleetVoicePcmProcessor);
