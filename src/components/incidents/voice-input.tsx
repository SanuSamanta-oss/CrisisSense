'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceInput({
  onTranscriptReady,
}: {
  onTranscriptReady: (transcript: string) => void;
}) {
  const [supported, setSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speechLang, setSpeechLang] = useState<string>('en-IN');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (win.SpeechRecognition || win.webkitSpeechRecognition) {
      setSupported(true);
    }
  }, []);

  const toggleRecording = () => {
    setError(null);
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Web Speech API is not supported in this browser.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = speechLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          parts.push(event.results[i][0].transcript);
        }
        // Populate draft box only; NEVER auto-submit
        onTranscriptReady(parts.join(' ').trim());
      };
      rec.onerror = (e) => {
        setError(`Microphone error: ${e.error}`);
        setRecording(false);
      };
      rec.onend = () => {
        setRecording(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError('Unable to access microphone. Check browser permissions.');
      setRecording(false);
    }
  };

  if (!supported) {
    return (
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <AlertCircle className="h-3.5 w-3.5" />
        <span>Voice dictation unavailable in this browser; type report manually.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Voice dictation language"
        value={speechLang}
        onChange={(e) => setSpeechLang(e.target.value)}
        disabled={recording}
        className="rounded-full bg-[var(--bg-elevated)] px-3 py-1.5 text-xs"
      >
        <option value="en-IN">Voice: English (IN)</option>
        <option value="hi-IN">Voice: Hindi (IN)</option>
        <option value="bn-IN">Voice: Bengali (IN)</option>
        <option value="ta-IN">Voice: Tamil (IN)</option>
        <option value="te-IN">Voice: Telugu (IN)</option>
        <option value="mr-IN">Voice: Marathi (IN)</option>
        <option value="es-ES">Voice: Spanish</option>
        <option value="fr-FR">Voice: French</option>
      </select>

      <button
        type="button"
        onClick={toggleRecording}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
          recording
            ? 'border-red-500/50 bg-red-500/15 text-red-400'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        )}
      >
        {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        <span>{recording ? 'Stop Dictation (Review Before Submit)' : 'Voice Dictate'}</span>
      </button>

      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  );
}
