class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
  }

  process(inputs) {
    const input = inputs[0][0];
    if (input) {
      // Send Float32Array to main thread
      this.port.postMessage(input);
    }
    return true;
  }
}

registerProcessor("mic-processor", MicProcessor);
