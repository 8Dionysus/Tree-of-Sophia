import {requestAndroid,sendToAndroid} from '../platform/android.mjs';

// The Android build uses the exact German sentence that the reader lights. The packager rejects
// key collisions and generates all cuts that the available translation alignments can request.
export function audioKey(text) {
  let hash = 14695981039346656037n;
  for (const byte of new TextEncoder().encode(text)) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 1099511628211n);
  return hash.toString(16).padStart(16, '0');
}

export function localChapterSpeech() {
  const voice = {lang: 'de-DE', name: 'Thorsten'};
  let current = null;
  class Utterance {
    constructor(text) { this.text = text; }
  }
  return {Utterance, speech: {
    getVoices: () => [voice],
    prepare(text, rate) {
      if (text) sendToAndroid('voice.prepare', {key: audioKey(text), rate});
    },
    speak(utterance) {
      current = utterance;
      const done = () => { if (current === utterance) utterance.onend?.(); };
      if (!utterance.text) { queueMicrotask(done); return; }
      void requestAndroid('voice.play', {key: audioKey(utterance.text), rate: utterance.rate}, 180000)
        .then(done, () => { if (current === utterance) utterance.onerror?.(); });
    },
    cancel() {
      current = null;
      sendToAndroid('voice.cancel');
    },
  }};
}
