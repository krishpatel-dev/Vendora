'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  PageHeader,
  Surface,
  Button,
  Badge,
  inputClass
} from '@/components/ui/Primitives';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  intent?: string;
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
          : 'Namaste! Speak naturally to record sales, manage customer udhaar, update stock, or check business totals.',
      timestamp: 'Ready'
    }
  ]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef<string>('');
  const hasProcessedRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore abort errors during unmount
        }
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

    const w = window as SpeechWindow;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Speech Recognition not supported in this browser. Please type commands below.', 'info');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'gu' ? 'gu-IN' : 'en-IN';

      recognition.onstart = () => setIsRecording(true);

      recognition.onresult = event => {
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
            try {
              recognition.stop();
            } catch {
              // ignore stop error
            }
            setIsRecording(false);
            handleProcessCommand(transcriptRef.current);
          }
        }, isFinal ? 500 : 900);
      };

      recognition.onerror = event => {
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
    } catch {
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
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
        body: JSON.stringify({ transcript: commandText, language })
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
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error processing command', 'error');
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
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        const successText =
          language === 'hi'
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
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Confirmation error', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <PageHeader
        title={t.assistant.title}
        subtitle="Speak naturally in Hindi, Gujarati, Hinglish, or English to record entries"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsTTSActive(!isTTSActive)}
          >
            {isTTSActive ? (
              <Volume2 className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            )}
            <span>{isTTSActive ? 'Speech Output: On' : 'Speech Output: Muted'}</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Voice Control Workspace */}
        <Surface className="lg:col-span-7 p-6 flex flex-col justify-between min-h-[500px]">
          <div className="text-center py-6 space-y-3">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-24 h-24 rounded-full inline-flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                isRecording
                  ? 'bg-[var(--error-text)] text-white ring-8 ring-[var(--error-bg)] scale-105'
                  : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white'
              }`}
              aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
            >
              {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>

            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isRecording ? 'Listening to your command...' : 'Tap Microphone to Speak'}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                All financial actions ask for your confirmation before saving
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {(isRecording || transcript) && (
              <div className="p-3 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-border)] text-xs text-[var(--text-primary)] flex items-center justify-between gap-2">
                <span className="italic flex-1">&ldquo;{transcript || 'Listening...'}&rdquo;</span>
                {transcript && !isProcessing && (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                      if (recognitionRef.current) {
                        try {
                          recognitionRef.current.stop();
                        } catch {
                          // ignore stop error
                        }
                      }
                      setIsRecording(false);
                      handleProcessCommand(transcript);
                    }}
                  >
                    Process
                  </Button>
                )}
              </div>
            )}

            {isProcessing && (
              <div className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] flex items-center justify-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin" />
                <span>Understanding your command...</span>
              </div>
            )}

            {analysisResult && analysisResult.intent === 'UNKNOWN' && !executionResult && (
              <div className="p-3.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] text-xs">
                <div className="flex items-center gap-1.5 text-[var(--warn-text)] font-semibold mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Command Guidance</span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  {analysisResult.confirmation_prompt[language] ||
                    analysisResult.confirmation_prompt.en}
                </p>
              </div>
            )}

            {analysisResult && analysisResult.requires_confirmation && !executionResult && (
              <div className="rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--warn-text)] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Confirm Financial Entry</span>
                  </span>
                  <Badge tone="warning">{analysisResult.intent}</Badge>
                </div>

                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {analysisResult.confirmation_prompt[language] ||
                    analysisResult.confirmation_prompt.en}
                </p>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setAnalysisResult(null)}
                    disabled={isProcessing}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleConfirmAction} disabled={isProcessing}>
                    Confirm & Save Entry
                  </Button>
                </div>
              </div>
            )}

            {executionResult && (
              <div
                className={`p-3.5 rounded-lg border text-xs ${
                  executionResult.success
                    ? 'bg-[var(--ok-bg)] border-[var(--ok-border)]'
                    : 'bg-[var(--error-bg)] border-[var(--error-border)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      executionResult.success ? 'text-[var(--ok-text)]' : 'text-[var(--error-text)]'
                    }`}
                  />
                  <p className="font-medium text-[var(--text-primary)]">{executionResult.message}</p>
                </div>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[var(--brand-primary)] font-semibold hover:underline"
                  >
                    <span>Open WhatsApp</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                handleProcessCommand(manualText);
                setManualText('');
              }}
              className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <input
                type="text"
                value={manualText}
                onChange={e => setManualText(e.target.value)}
                placeholder="Or type a command (e.g. Ramesh ko 500 udhaar diye)..."
                className={inputClass}
              />
              <Button type="submit" disabled={!manualText.trim() || isProcessing} aria-label="Send">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </Surface>

        {/* Right Column: Examples & Transcript History */}
        <div className="lg:col-span-5 space-y-5">
          <Surface className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 text-xs font-semibold text-[var(--text-primary)]">
              Example Voice Commands
            </div>
            <div className="divide-y divide-[var(--border-subtle)] text-xs">
              {[
                { title: 'Credit (Udhaar)', text: 'Ramesh ko 500 rupaye udhaar diye' },
                { title: 'Repayment', text: 'Suresh ne 400 rupaye wapas diye' },
                { title: 'Sale Bill', text: 'Aaj 2500 rupaye ki sale hui' },
                { title: 'Add Inventory', text: '5 packets Maggi stock add karo' },
                { title: 'WhatsApp Reminder', text: 'Ramesh ko payment reminder bhejo' },
                { title: 'Profit Check', text: 'Aaj ka total profit batao' }
              ].map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setTranscript(item.text);
                    handleProcessCommand(item.text);
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[var(--bg-subtle)]/50 transition-colors text-left"
                >
                  <div>
                    <span className="text-[10px] font-medium uppercase text-[var(--brand-primary)] block">
                      {item.title}
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      &ldquo;{item.text}&rdquo;
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </button>
              ))}
            </div>
          </Surface>

          <Surface className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Session Log
              </span>
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Clear
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-64 overflow-y-auto text-xs">
              {history.length === 0 ? (
                <p className="text-center text-[var(--text-muted)] py-4">No session messages yet.</p>
              ) : (
                history.map(msg => (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-lg border ${
                      msg.sender === 'user'
                        ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--text-primary)] ml-6'
                        : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-primary)] mr-6'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span className="block text-[10px] text-[var(--text-muted)] mt-1">
                      {msg.timestamp}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
