"use client";

import { useEffect, useRef, useState } from "react";
import { WAVE_BARS, WAVE_STEP_MS, barScale, voiceLevel } from "@/lib/voice-level";
import { cn } from "@/lib/utils";

/**
 * The live voice wave while dictating: bars that follow how loud you're
 * speaking, newest on the right, so you can see the mic is hearing you. It only
 * reads the microphone's loudness (nothing is recorded or sent) and lets go of
 * the microphone as soon as listening stops. Where the loudness can't be read
 * (access blocked, or the chat states example), the bars drift in a slow idle
 * wave instead.
 */
export function VoiceWave({ live }: { live: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    let frame = 0;
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;

    const release = () => {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      void context?.close();
    };

    async function follow() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch {
        // Blocked or no microphone: dictation says what's wrong in plain words; the bars idle meanwhile.
        return;
      }
      if (cancelled) return release();
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const levels = Array.from({ length: WAVE_BARS }, () => 0);
      let peak = 0;
      let last = 0;
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        analyser.getByteTimeDomainData(samples);
        // The loudest moment since the last bar, so short syllables still show.
        peak = Math.max(peak, voiceLevel(samples));
        if (now - last < WAVE_STEP_MS) return;
        last = now;
        levels.shift();
        levels.push(peak);
        peak = 0;
        // Straight to the bars, not through React: this runs about 14 times a second.
        levels.forEach((level, index) => {
          const bar = bars.current[index];
          if (bar) bar.style.transform = `scaleY(${barScale(level)})`;
        });
      };
      setFollowing(true);
      frame = requestAnimationFrame(tick);
    }

    void follow();
    return () => {
      cancelled = true;
      release();
    };
  }, [live]);

  return (
    <span
      aria-hidden
      data-voice-wave={following ? "live" : "idle"}
      // Older bars fade out to the left, so the newest sound reads first.
      className="flex h-6 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden mask-[linear-gradient(to_right,transparent,#000_40%)]"
    >
      {Array.from({ length: WAVE_BARS }, (_, index) => (
        <span
          key={index}
          ref={(bar) => {
            bars.current[index] = bar;
          }}
          // Each bar a beat behind the next, so the idle drift travels across the wave.
          style={{ transform: `scaleY(${barScale(0)})`, animationDelay: following ? undefined : `${(index - WAVE_BARS) * 90}ms` }}
          className={cn(
            "h-full w-[3px] shrink-0 rounded-full bg-pulse-accent transition-transform duration-100 ease-out motion-reduce:transition-none",
            !following && "voice-idle",
          )}
        />
      ))}
    </span>
  );
}
