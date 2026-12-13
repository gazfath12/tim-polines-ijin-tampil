"use client";

export interface SpeechCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onBoundary?: () => void;
}

export function stopSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  window.speechSynthesis.cancel();
}

export function speakIndonesian(
  text: string,
  muted: boolean,
  callbacks?: SpeechCallbacks,
): void {
  if (
    muted ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window)
  ) {
    callbacks?.onEnd?.();
    return;
  }

  // Hentikan audio sebelumnya agar suara tidak pernah bertumpuk
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "id-ID";
  utterance.rate = 0.98;
  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
  if (idVoice) {
    utterance.voice = idVoice;
  }
  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onboundary = () => callbacks?.onBoundary?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onEnd?.();
  window.speechSynthesis.speak(utterance);
}
