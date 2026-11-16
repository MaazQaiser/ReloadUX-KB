"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dictationError, dictationLanguage, withTranscript } from "@/lib/dictation";

/**
 * Voice dictation with the browser's own speech recognition (the Web Speech
 * API): free, no backend. Words land in the box as they're heard; nothing is
 * sent until the person presses Enter. Only the parts of the API this uses are
 * typed here, since browsers still ship it prefixed.
 */

interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: { readonly transcript: string };
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { readonly results: { readonly length: number; readonly [index: number]: RecognitionResult } }) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const noSubscription = () => () => {};

export interface Dictation {
  /** The browser can do it; the mic only shows when it can (Pulse). Unknown on the server, so false there. */
  supported: boolean;
  listening: boolean;
  /** The words still being heard, not yet settled; they sit at the end of the box's text. */
  heard: string;
  /** Plain words for what went wrong, until the next try. */
  error: string | null;
  start: (base: string, onText: (text: string) => void) => void;
  stop: () => void;
}

export function useDictation(): Dictation {
  const supported = useSyncExternalStore(noSubscription, () => Boolean(recognitionClass()), () => false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<Recognition | null>(null);

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback((base: string, onText: (text: string) => void) => {
    const Recognizer = recognitionClass();
    if (!Recognizer || recognition.current) return;
    const recognizer = new Recognizer();
    recognizer.lang = dictationLanguage(navigator.language);
    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.onresult = ({ results }) => {
      let final = "";
      let interim = "";
      for (let index = 0; index < results.length; index++) {
        const result = results[index];
        const words = result?.[0]?.transcript ?? "";
        if (result?.isFinal) final += `${words} `;
        else interim += words;
      }
      onText(withTranscript(base, final, interim));
      setHeard(interim);
    };
    recognizer.onerror = ({ error: code }) => setError(dictationError(code));
    recognizer.onend = () => {
      recognition.current = null;
      setListening(false);
      setHeard("");
    };
    recognition.current = recognizer;
    setError(null);
    setHeard("");
    setListening(true);
    try {
      recognizer.start();
    } catch {
      // Starting twice, or a browser that lists the API but can't run it here.
      recognition.current = null;
      setListening(false);
      setError(dictationError("network"));
    }
  }, []);

  // Leaving the page mid-sentence stops listening; the microphone never stays on behind the person's back.
  useEffect(() => () => recognition.current?.abort(), []);

  return { supported, listening, heard, error, start, stop };
}
