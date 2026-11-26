import React, { useEffect, useRef } from "react";
import { Activity } from "lucide-react";

interface WaveformVisualizerProps {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export function WaveformVisualizer({ isPlaying, isMuted, volume, videoRef }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  
  const numBars = 36;
  const barHeights = useRef<number[]>(Array(numBars).fill(4));
  const targetHeights = useRef<number[]>(Array(numBars).fill(4));
  const phases = useRef<number[]>(Array.from({ length: numBars }, () => Math.random() * Math.PI * 2));

  // Initialize Web Audio API Analyser targeting the video element audio node
  useEffect(() => {
    const video = videoRef?.current;
    if (!video) return;

    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;

    const initAudio = () => {
      try {
        // Only connect the video node once in its lifetime to avoid DOM Exceptions
        if ((video as any).__audioCtxConnected) {
          if ((video as any).__audioAnalyser) {
            analyserRef.current = (video as any).__audioAnalyser;
            const bufferLength = analyserRef.current!.frequencyBinCount;
            dataArrayRef.current = new Uint8Array(bufferLength);
          }
          return;
        }

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;

        audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128; // Small fftSize to match our visualizer's 36 bars
        analyser.smoothingTimeConstant = 0.75;
        analyserRef.current = analyser;

        const bufferLength = analyser.frequencyBinCount;
        dataArrayRef.current = new Uint8Array(bufferLength);

        // Mark as connected on the video instance to safely query inside React restarts
        (video as any).__audioCtxConnected = true;
        (video as any).__audioAnalyser = analyser;

        const source = audioCtx.createMediaElementSource(video);
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
      } catch (err) {
        console.warn("Web Audio API binding failed (expected for remote file CORS or user gesture rules):", err);
      }
    };

    // Bind initialization to playback start & document gesture to bypass browser block
    const handleStart = () => {
      if (!analyserRef.current) {
        initAudio();
      }
      if (audioContextRef.current && audioContextRef.current.state === "suspended") {
        audioContextRef.current.resume();
      }
    };

    video.addEventListener("play", handleStart);
    video.addEventListener("playing", handleStart);
    window.addEventListener("click", handleStart);

    if (isPlaying) {
      initAudio();
    }

    return () => {
      video.removeEventListener("play", handleStart);
      video.removeEventListener("playing", handleStart);
      window.removeEventListener("click", handleStart);
    };
  }, [videoRef, isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = canvas.width;
    let height = canvas.height;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      width = canvas.width;
      height = canvas.height;
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(canvas);

    const render = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const effectiveVolume = isMuted || !isPlaying ? 0 : volume;
      const dpr = window.devicePixelRatio || 1;
      const paddingX = 4 * dpr;
      const usableWidth = width - paddingX * 2;
      const gap = 3 * dpr;
      const barWidth = (usableWidth - gap * (numBars - 1)) / numBars;

      // Extract real-time frequency data if available and audio is active
      let hasRealAudioData = false;
      if (analyserRef.current && dataArrayRef.current && isPlaying && !isMuted) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const sum = dataArrayRef.current.reduce((a, b) => a + b, 0);
        if (sum > 0) {
          hasRealAudioData = true;
        }
      }

      for (let i = 0; i < numBars; i++) {
        if (hasRealAudioData) {
          // Map index i to frequency bin
          const binIndex = Math.min(
            dataArrayRef.current!.length - 1,
            Math.floor((i / numBars) * dataArrayRef.current!.length * 0.95)
          );
          const rawValue = dataArrayRef.current![binIndex]; // 0 to 255
          const amplitude = rawValue / 255;
          
          // Outer bars are shorter, middle bars are taller (bell curve effect)
          const positionFactor = Math.sin((i / (numBars - 1)) * Math.PI);
          const loudnessScale = volume * 0.7 + 0.3;
          
          targetHeights.current[i] = Math.max(
            4 * dpr,
            amplitude * (height - 8 * dpr) * loudnessScale * (0.45 + 0.55 * positionFactor)
          );
        } else if (isPlaying && effectiveVolume > 0) {
          // Realistic fallback wave pattern: pseudo-spectrogram
          phases.current[i] += 0.08 + Math.random() * 0.04 + effectiveVolume * 0.04;
          const sineValue = (Math.sin(phases.current[i]) + 1) / 2; // 0 to 1
          
          const positionFactor = Math.sin((i / (numBars - 1)) * Math.PI);
          const loudness = effectiveVolume * 0.75 + 0.25;
          
          targetHeights.current[i] = Math.max(
            4 * dpr,
            sineValue * (height - 8 * dpr) * loudness * (0.3 + 0.7 * positionFactor)
          );
        } else if (isPlaying) {
          // Playing but muted: tiny uniform idle ripple
          targetHeights.current[i] = 4 * dpr + Math.sin(Date.now() * 0.005 + i * 0.4) * 1.5 * dpr;
        } else {
          // Idle completely stopped
          targetHeights.current[i] = 4 * dpr + Math.sin(Date.now() * 0.002 + i * 0.2) * 0.5 * dpr;
        }

        // Interpolate for ultra smooth movement
        barHeights.current[i] += (targetHeights.current[i] - barHeights.current[i]) * 0.18;

        const h = barHeights.current[i];
        const w = Math.max(2 * dpr, barWidth);
        const x = paddingX + i * (w + gap);
        const y = (height - h) / 2;

        ctx.save();
        
        // Gradient from rose-500 (voice resonance) to emerald-400 (base audio harmonics)
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, "#f43f5e"); // Rose-500
        grad.addColorStop(0.5, "#ec4899"); // Pink-500
        grad.addColorStop(1, "#34d399"); // Emerald-400
        
        ctx.strokeStyle = grad;
        ctx.lineWidth = w;
        ctx.lineCap = "round";

        const halfW = w / 2;
        if (h > w) {
          ctx.beginPath();
          ctx.moveTo(x + halfW, y + halfW);
          ctx.lineTo(x + halfW, y + h - halfW);
          ctx.stroke();
        } else {
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x + halfW, y + halfW, halfW, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.restore();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      resizeObserver.disconnect();
    };
  }, [isPlaying, isMuted, volume]);

  return (
    <div className="w-full bg-slate-950 p-3.5 rounded-xl border border-slate-900 space-y-2 mt-2">
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span className="flex items-center gap-1.5 font-semibold text-slate-300">
          <Activity className={`w-3.5 h-3.5 ${isPlaying && !isMuted ? "text-rose-500 animate-pulse" : "text-slate-500"}`} />
          Spectrogramme Audio Temps Réel
        </span>
        <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
          isPlaying && !isMuted 
            ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 font-semibold" 
            : "bg-slate-900 text-slate-500 border border-slate-800"
        }`}>
          {isPlaying && !isMuted ? "PRO ASSISTÉ EN DIRECT" : isPlaying ? "SANS SON" : "EN PAUSE"}
        </span>
      </div>
      <div className="h-10 relative w-full overflow-hidden bg-slate-950 rounded-lg border border-slate-900/80">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
      <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 pt-0.5">
        <span>Analyseur intelligent Matrix-V3</span>
        <span>Volume d'analyse : {Math.round((isMuted ? 0 : volume) * 100)}%</span>
      </div>
    </div>
  );
}
