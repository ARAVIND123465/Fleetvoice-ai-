const FVA1_MAGIC = 0x46564131; // "FVA1"
const FVA1_HEADER_BYTES = 12;

export function resampleFloat32ToMono(
  input: Float32Array,
  sourceRate: number,
  targetRate: number,
): Float32Array {
  if (input.length === 0) return new Float32Array(0);
  if (sourceRate <= 0 || targetRate <= 0) {
    throw new Error('Sample rates must be positive numbers.');
  }
  if (sourceRate === targetRate) {
    return new Float32Array(input);
  }

  const ratio = sourceRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i += 1) {
    const srcPos = i * ratio;
    const lo = Math.floor(srcPos);
    const hi = Math.min(input.length - 1, lo + 1);
    const frac = srcPos - lo;
    output[i] = input[lo] + (input[hi] - input[lo]) * frac;
  }
  return output;
}

export function float32ToPcm16Bytes(samples: Float32Array): Uint8Array {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }
  return bytes;
}

export function pcm16BytesToFloat32(bytes: Uint8Array): Float32Array<ArrayBuffer> {
  const usableSamples = Math.floor(bytes.byteLength / 2);
  const output = new Float32Array(new ArrayBuffer(usableSamples * 4));
  const view = new DataView(bytes.buffer, bytes.byteOffset, usableSamples * 2);
  for (let i = 0; i < usableSamples; i += 1) {
    const sample = view.getInt16(i * 2, true);
    output[i] = sample < 0 ? sample / 0x8000 : sample / 0x7fff;
  }
  return output;
}

export interface ParsedStreamingAudioFrame {
  audioStreamId: number;
  chunkSeq: number;
  payload: Uint8Array;
}

export function parseFva1AudioFrame(buffer: ArrayBuffer): ParsedStreamingAudioFrame | null {
  if (buffer.byteLength < FVA1_HEADER_BYTES) return null;
  const view = new DataView(buffer);
  const magic = view.getUint32(0, false);
  if (magic !== FVA1_MAGIC) return null;

  const audioStreamId = view.getUint32(4, false);
  const chunkSeq = view.getUint32(8, false);
  const payload = new Uint8Array(buffer, FVA1_HEADER_BYTES);
  return { audioStreamId, chunkSeq, payload };
}

export function toWebSocketBaseUrl(httpBaseUrl: string): string {
  const trimmed = httpBaseUrl.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('https://')) {
    return `wss://${trimmed.slice('https://'.length)}`;
  }
  if (trimmed.startsWith('http://')) {
    return `ws://${trimmed.slice('http://'.length)}`;
  }
  if (trimmed.startsWith('wss://') || trimmed.startsWith('ws://')) {
    return trimmed;
  }
  if (typeof window !== 'undefined' && window.location) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  }
  return 'ws://localhost:8000';
}
