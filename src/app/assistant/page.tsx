'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  Sparkles,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  History
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  intent?: string;
  amount?: number;
  customer?: string;
  timestamp: string;
}

export default function AssistantPage() {
  const { language, t, speakText, showToast } = useApp();

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTTSActive, setIsTTSActive] = useState(true);

  const [analysisResult, setAnalysisResult] = useState<IntentAnalysisResult | null>(null);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);

  const [history, setHistory] = useState<ChatMessage[]>([
    {
      id: 'msg-0',
      sender: 'assistant',
      text:
        language === 'hi'
          ? 'नमस्ते! मैं वेंडोरा हूँ। आप बोलकर अपनी दुकान का हिसाब, उधार, बिक्री या स्टॉक प्रबंधित कर सकते हैं।'
          : language === 'gu'
          ? 'નમસ્તે! હું વેન્ડોરા છું. તમે બોલીને તમારી દુકાનનો હિસાબ, ઉધાર કે સ્ટોક મેનેજ કરી શકો છો.'
          : 'Namaste! I am Vendora. Speak naturally to record sales, manage customer udhaar, track stock or get business advice.',
      timestamp: 'Just now'
    }
  ]);

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>('');
  const hasProcessedRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setExecutionResult(null);
    setAnalysisResult(null);
    setTranscript('');
    transcriptRef.current = '';
    hasProcessedRef.current = false;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Speech Recognition not supported in this browser. Please type commands below.', 'info');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      if (language === 'hi') {
        recognition.lang = 'hi-IN';
      } else if (language === 'gu') {
        recognition.lang = 'gu-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let current = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
          if (event.results[i].isFinal) isFinal = true;
        }
        transcriptRef.current = current;
        setTranscript(current);

        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

        silenceTimerRef.current = setTimeout(() => {
          if (transcriptRef.current && transcriptRef.current.trim() && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            try { recognition.stop(); } catch (e) {}
            setIsRecording(false);
            handleProcessCommand(transcriptRef.current);
          }
        }, isFinal ? 500 : 900);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (event.error === 'not-allowed') {
          showToast('Microphone access denied. You can type commands below.', 'error');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        const text = transcriptRef.current;
        if (text && text.trim() && !hasProcessedRef.current) {
          hasProcessedRef.current = true;
          handleProcessCommand(text);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    setIsRecording(false);
    const text = transcriptRef.current;
    if (text && text.trim() && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      handleProcessCommand(text);
    }
  };

  const handleProcessCommand = async (commandText: string) => {
    if (!commandText || !commandText.trim()) return;

    setIsProcessing(true);
    setAnalysisResult(null);
    setExecutionResult(null);

    setHistory(prev => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'user',
        text: commandText,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: commandText,
          language
        })
      });

      if (!res.ok) throw new Error('Failed to understand command');

      const data: IntentAnalysisResult = await res.json();
      setAnalysisResult(data);

      const spoken = data.spoken_response[language] || data.spoken_response.en;
      if (isTTSActive && spoken) {
        speakText(spoken, language);
      }

      setHistory(prev => [
        ...prev,
        {
          id: `msg-resp-${Date.now()}`,
          sender: 'assistant',
          text: spoken,
          intent: data.intent,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      if (!data.requires_confirmation && data.intent !== 'UNKNOWN') {
        const result = await executeConfirmedIntent(data, language);
        setExecutionResult(result);
      }
    } catch (err: any) {
      showToast(err.message || 'Error processing command', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!analysisResult) return;

    setIsProcessing(true);
    try {
      const result = await executeConfirmedIntent(analysisResult, language);
      setExecutionResult(result);

      if (result.success) {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        const successText = language === 'hi'
          ? 'कार्रवाई सफलतापूर्वक सुरक्षित की गई!'
          : language === 'gu'
          ? 'ક્રિયા સફળતાપૂર્વક સાચવવામાં આવી!'
          : 'Operation successfully recorded!';

        if (isTTSActive) speakText(successText, language);

        setHistory(prev => [
          ...prev,
          {
            id: `msg-success-${Date.now()}`,
            sender: 'assistant',
            text: `✓ ${result.message}`,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (e: any) {
      showToast(e.message || 'Confirmation error', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <span>{t.assistant.title}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--emerald-soft)] text-[var(--emerald-primary)] border border-[var(--emerald-border)] font-bold uppercase font-mono">
              Live NLU
            </span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Natural voice control in Hindi, Gujarati, Hinglish and English.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsTTSActive(!isTTSActive)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              isTTSActive
                ? 'bg-[var(--emerald-soft)] text-[var(--emerald-primary)] border-[var(--emerald-border)]'
                : 'matte-glass-secondary text-[var(--text-muted)] border-[var(--border-glass)]'
            }`}
          >
            {isTTSActive ? <Volume2 className="w-4 h-4 text-[var(--emerald-primary)]" /> : <VolumeX className="w-4 h-4" />}
            <span>{isTTSActive ? 'Speech Response: ON' : 'Speech: Muted'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Microphone Focus Center (7 Columns) */}
        <div className="lg:col-span-7 matte-glass-primary rounded-3xl p-8 flex flex-col items-center justify-between min-h-[560px] text-center relative overflow-hidden transition-colors">
          {/* Top Status */}
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
              Active Voice Model
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {isRecording ? 'Listening carefully...' : 'Ready for Voice Command'}
            </h3>
          </div>

          {/* Giant Animated Microphone Button */}
          <div className="relative z-10 my-8 flex flex-col items-center">
            {isRecording && (
              <>
                <div className="absolute w-52 h-52 rounded-full bg-[var(--emerald-primary)]/15 animate-ping" />
                <div className="absolute w-44 h-44 rounded-full bg-[var(--emerald-primary)]/25 animate-pulse" />
              </>
            )}

            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`relative z-10 w-36 h-36 rounded-full flex flex-col items-center justify-center shadow-xl transition-all transform active:scale-95 ${
                isRecording
                  ? 'bg-rose-500 text-white shadow-rose-500/40 scale-105 animate-pulse'
                  : 'bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white shadow-[0_12px_36px_rgba(8,127,91,0.35)] hover:scale-105'
              }`}
              aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
            >
              {isRecording ? (
                <MicOff className="w-14 h-14" />
              ) : (
                <Mic className="w-14 h-14" />
              )}
            </button>

            <span className="mt-4 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {isRecording ? 'Tap to Stop & Process' : 'Tap to Speak Command'}
            </span>
          </div>

          {/* Real-time Transcription Stream */}
          <div className="relative z-10 w-full">
            {(isRecording || transcript) && (
              <div className="p-4 rounded-2xl bg-[var(--emerald-soft)] border border-[var(--emerald-border)] text-[var(--text-primary)] text-sm font-medium mb-4 flex items-center justify-between gap-3">
                <span className="italic flex-1 text-left">&ldquo;{transcript || 'Listening to your voice...'}&rdquo;</span>
                {transcript && !isProcessing && (
                  <button
                    onClick={() => {
                      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                      if (recognitionRef.current) {
                        try { recognitionRef.current.stop(); } catch (e) {}
                      }
                      setIsRecording(false);
                      handleProcessCommand(transcript);
                    }}
                    className="shrink-0 px-3.5 py-1.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs active:scale-95 transition-all"
                  >
                    Process Now
                  </button>
                )}
              </div>
            )}

            {/* Processing Spinner */}
            {isProcessing && (
              <div className="p-4 rounded-2xl matte-glass-secondary border border-[var(--border-glass)] text-[var(--text-primary)] text-sm font-semibold flex items-center justify-center gap-2.5 mb-4 animate-pulse">
                <div className="w-4 h-4 border-2 border-[var(--emerald-primary)] border-t-transparent rounded-full animate-spin" />
                <span>Vendora is understanding your command...</span>
              </div>
            )}

            {/* Guidance for Unknown Command */}
            {analysisResult && analysisResult.intent === 'UNKNOWN' && !executionResult && (
              <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-left text-sm mb-4 animate-in fade-in">
                <div className="flex items-center gap-2 text-[var(--color-warning)] font-bold mb-1">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Command Guidance</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {analysisResult.confirmation_prompt[language] || analysisResult.confirmation_prompt.en}
                </p>
              </div>
            )}

            {/* Confirmation Card inside main screen */}
            {analysisResult && analysisResult.requires_confirmation && !executionResult && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-left space-y-3 animate-in fade-in mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-warning)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Confirm Financial Action</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/20 text-[var(--color-warning)] font-mono">
                    {analysisResult.intent}
                  </span>
                </div>

                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {analysisResult.confirmation_prompt[language] || analysisResult.confirmation_prompt.en}
                </p>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={handleConfirmAction}
                    disabled={isProcessing}
                    className="flex-1 py-2.5 rounded-xl bg-[var(--emerald-primary)] hover:bg-[var(--emerald-hover)] text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    Confirm & Save to Records
                  </button>
                  <button
                    onClick={() => setAnalysisResult(null)}
                    disabled={isProcessing}
                    className="px-4 py-2.5 rounded-xl matte-glass-secondary border border-[var(--border-glass)] text-[var(--text-secondary)] font-bold text-xs hover:bg-[var(--glass-card-hover)] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Execution Result */}
            {executionResult && (
              <div className={`p-4 rounded-2xl border text-left text-sm font-semibold mb-4 animate-in fade-in ${
                executionResult.success ? 'bg-[var(--emerald-soft)] border-[var(--emerald-border)] text-[var(--emerald-primary)]' : 'bg-rose-500/10 border-rose-500/20 text-[var(--color-error)]'
              }`}>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[var(--emerald-primary)] shrink-0" />
                  <p className="font-bold text-[var(--text-primary)]">{executionResult.message}</p>
                </div>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2.5 text-xs text-[var(--emerald-primary)] font-bold underline"
                  >
                    <span>Open WhatsApp to deliver message</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Manual text form */}
            <form
              onSubmit={e => {
                e.preventDefault();
                handleProcessCommand(manualText);
                setManualText('');
              }}
              className="flex items-center gap-2 mt-4"
            >
              <input
                type="text"
                value={manualText}
                onChange={e => setManualText(e.target.value)}
                placeholder="Or type Hindi/English command (e.g. Ramesh ko 500 udhaar diye)..."
                className="flex-1 matte-glass-card rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald-primary)]/20"
              />
              <button
                type="submit"
                disabled={!manualText.trim() || isProcessing}
                className="p-2.5 rounded-xl bg-[var(--emerald-primary)] text-white disabled:opacity-40 hover:bg-[var(--emerald-hover)] shadow-xs transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Conversation Log & Realistic Test Triggers (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Voice Triggers Card */}
          <div className="matte-glass-primary rounded-3xl p-6 space-y-3 transition-colors">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--emerald-primary)]">
              <Sparkles className="w-4 h-4" />
              <span>Try Saying Naturally</span>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { title: 'Credit (Udhaar)', text: 'Ramesh ko 500 rupaye udhaar diye' },
                { title: 'Repayment', text: 'Suresh ne 400 rupaye wapas diye' },
                { title: 'Sale Bill', text: 'Aaj 2500 rupaye ki sale hui' },
                { title: 'Stock Check', text: 'Mera kitna stock bacha hai?' },
                { title: 'Add Inventory', text: '5 packets Maggi stock add karo' },
                { title: 'WhatsApp Reminder', text: 'Ramesh ko payment reminder bhejo' },
                { title: 'Profit Question', text: 'Aaj ka total profit batao' }
              ].map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setTranscript(item.text);
                    handleProcessCommand(item.text);
                  }}
                  className="w-full text-left p-3 rounded-2xl matte-glass-card hover:bg-[var(--emerald-soft)] hover:text-[var(--emerald-primary)] text-[var(--text-primary)] font-medium transition-all flex items-center justify-between group"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--emerald-primary)] block">
                      {item.title}
                    </span>
                    <span className="text-xs font-semibold">"{item.text}"</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--emerald-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Conversation History Stream */}
          <div className="matte-glass-primary rounded-3xl p-6 space-y-3 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <History className="w-4 h-4" />
                <span>Assistant History</span>
              </div>
              <button
                onClick={() => setHistory([])}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                Clear
              </button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {history.map(msg => (
                <div
                  key={msg.id}
                  className={`p-3 rounded-2xl text-xs ${
                    msg.sender === 'user'
                      ? 'bg-[var(--emerald-primary)] text-white ml-6 font-medium shadow-xs'
                      : 'matte-glass-secondary text-[var(--text-primary)] mr-6'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span className={`block text-[10px] mt-1 ${
                    msg.sender === 'user' ? 'text-white/80' : 'text-[var(--text-muted)]'
                  }`}>
                    {msg.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
