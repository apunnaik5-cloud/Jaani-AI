/**
 * AudioStreamer handles recording from- and playback to- the browser's audio system.
 */
export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private scheduledTime = 0;
  private sampleRate = 24000; // Output sample rate from Gemini

  constructor(private onAudioData: (base64: string) => void) {}

  async startRecording() {
    this.audioContext = new AudioContext({ sampleRate: 16000 });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.source = this.audioContext.createMediaStreamSource(this.stream);
    
    // ScriptProcessor is deprecated but easier for simple PCM extraction in this environment
    // without bundling complex AudioWorklets.
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
    
    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmData = this.float32ToInt16(inputData);
      const base64 = this.arrayBufferToBase64(pcmData.buffer);
      this.onAudioData(base64);
    };

    this.source.connect(this.processor);
    this.processor.connect(this.audioContext.destination);
  }

  stopRecording() {
    this.processor?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach(track => track.stop());
    this.audioContext?.close();
    this.audioContext = null;
  }

  // Playback logic
  private getPlaybackContext() {
    if (!this.audioContext) {
      this.audioContext = new AudioContext({ sampleRate: this.sampleRate });
    }
    return this.audioContext;
  }

  playAudioChunk(base64Data: string) {
    const ctx = this.getPlaybackContext();
    const arrayBuffer = this.base64ToArrayBuffer(base64Data);
    const int16Data = new Int16Array(arrayBuffer);
    const float32Data = this.int16ToFloat32(int16Data);

    const audioBuffer = ctx.createBuffer(1, float32Data.length, this.sampleRate);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const currentTime = ctx.currentTime;
    if (this.scheduledTime < currentTime) {
      this.scheduledTime = currentTime + 0.1;
    }

    source.start(this.scheduledTime);
    this.scheduledTime += audioBuffer.duration;
  }

  clearPlaybackQueue() {
    this.scheduledTime = 0;
  }

  // Utilities
  private float32ToInt16(buffer: Float32Array): Int16Array {
    const l = buffer.length;
    const res = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        res[i] = Math.max(-1, Math.min(1, buffer[i])) * 0x7FFF;
    }
    return res;
  }

  private int16ToFloat32(buffer: Int16Array): Float32Array {
    const l = buffer.length;
    const res = new Float32Array(l);
    for (let i = 0; i < l; i++) {
        res[i] = buffer[i] / 0x7FFF;
    }
    return res;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
