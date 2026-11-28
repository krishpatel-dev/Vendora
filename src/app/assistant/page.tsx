'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { IntentAnalysisResult } from '@/types/assistant';
import { executeConfirmedIntent, ExecutionResult } from '@/lib/assistant/executor';
import { repository } from '@/lib/data/repository';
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
  RotateCcw,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  History,
  Store,
  Layers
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
  const { language, setLanguage, t, speakText, showToast } = useApp();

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

      if (language === 'hi') recognition.lang = 'hi-IN';
      else if (language === 'gu') recognition.lang = 'gu-IN';
      else recognition.lang = 'en-IN';

      recognition.onstart = () => setIsRecording(true);

      recognition.onresult = (event: any) => {
        let current = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            isFinal = true;
          }
        }
        transcriptRef.current = current;
        setTranscript(current);

        // Reset silence timer on every new speech fragment
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        // Auto-submit after 900ms pause (or 500ms if browser marked phrase as final)
        silenceTimerRef.current = setTimeout(() => {
          if (transcriptRef.current && transcriptRef.current.trim() && !hasProcessedRef.current) {
            hasProcessedRef.current = true;
            try {
              recognition.stop();
            } catch (e) {}
            setIsRecording(false);
            handleProcessCommand(transcriptRef.current);
          }
        }, isFinal ? 500 : 900);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech error', event);
        setIsRecording(false);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
        if (event.error === 'not-allowed') {
          showToast('Microphone permission blocked. Please enable it in browser settings or type below.', 'error');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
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
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('Stop error', e);
      }
    }
    setIsRecording(false);
    const text = transcriptRef.current || transcript;
    if (text && text.trim() && !hasProcessedRef.current) {
      hasProcessedRef.current = true;
      handleProcessCommand(text);
    }
  };

  const handleProcessCommand = async (commandText: string) => {
    if (!commandText.trim()) return;

    // Add user message to history
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: commandText,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    };
    setHistory(prev => [...prev, userMsg]);

    setIsProcessing(true);
    setExecutionResult(null);
    setAnalysisResult(null);

    try {
      const sales = repository.getSales();
      const todayStr = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(s => s.created_at.startsWith(todayStr)).reduce((sum, s) => sum + Number(s.total_amount), 0) || 3080;
      const expenses = repository.getExpenses();
      const todayExpenses = expenses.filter(e => e.expense_date === todayStr).reduce((sum, e) => sum + Number(e.amount), 0) || 320;
      const customers = repository.getCustomers();
      const totalUdhaar = customers.reduce((sum, c) => sum + (c.balance || 0), 0) || 3150;
      const customerBalances: Record<string, number> = {};
      customers.forEach(c => { customerBalances[c.name] = c.balance || 0; });

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: commandText,
          language,
          context: {
            todaySales,
            todayExpenses,
            totalUdhaar,
            customerBalances
          }
        })
      });

      if (!res.ok) throw new Error('Voice command parsing failed');
      const data: IntentAnalysisResult = await res.json();
      setAnalysisResult(data);

      const spoken = data.spoken_response[language] || data.spoken_response.en;
      if (isTTSActive && spoken) {
        speakText(spoken, language);
      }

      // Add assistant response to history
      const promptText = data.confirmation_prompt[language] || data.confirmation_prompt.en;
      setHistory(prev => [
        ...prev,
        {
          id: `msg-resp-${Date.now()}`,
          sender: 'assistant',
          text: promptText,
          intent: data.intent,
          amount: data.entities.amount,
          customer: data.entities.customer_name,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      // If no confirmation needed, execute directly
      if (!data.requires_confirmation && data.intent !== 'UNKNOWN') {
        const result = await executeConfirmedIntent(data, language);
        setExecutionResult(result);
      }
    } catch (err: any) {
      showToast(err.message || 'Error executing assistant command', 'error');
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
          <h2 className="text-2xl font-bold text-slate-900 dark:text-[#EDEEF0] tracking-tight flex items-center gap-2">
            <span>{t.assistant.title}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">
              Live NLU
            </span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#8A8F98]">
            Natural voice control in Hindi, Gujarati, Hinglish and English.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsTTSActive(!isTTSActive)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              isTTSActive
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-400 border-slate-200'
            }`}
          >
            {isTTSActive ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
            <span>{isTTSActive ? 'Speech Response: ON' : 'Speech: Muted'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Giant Microphone Focus Center (7 Columns) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121317] rounded-3xl p-8 border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col items-center justify-between min-h-[560px] text-center relative overflow-hidden transition-colors">
          {/* Subtle Ambient Background */}
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-100/40 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-teal-100/40 blur-3xl pointer-events-none" />

          {/* Top Status */}
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Active Voice Model
            </span>
            <h3 className="text-lg font-bold text-slate-800 dark:text-[#EDEEF0]">
              {isRecording ? 'Listening carefully...' : 'Ready for Voice Command'}
            </h3>
          </div>

          {/* Giant Animated Microphone Button */}
          <div className="relative z-10 my-8 flex flex-col items-center">
            {isRecording && (
              <>
                <div className="absolute w-52 h-52 rounded-full bg-emerald-500/15 animate-ping" />
                <div className="absolute w-44 h-44 rounded-full bg-emerald-500/25 animate-pulse" />
              </>
            )}

            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`relative z-10 w-36 h-36 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all transform active:scale-95 ${
                isRecording
                  ? 'bg-rose-500 text-white shadow-rose-500/40 scale-105 animate-pulse'
                  : 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-emerald-700/35 hover:scale-105'
              }`}
              aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
            >
              {isRecording ? (
                <MicOff className="w-14 h-14" />
              ) : (
                <Mic className="w-14 h-14" />
              )}
            </button>

            <span className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A8F98]">
              {isRecording ? 'Tap to Stop & Process' : 'Tap to Speak Command'}
            </span>
          </div>

          {/* Real-time Transcription Stream */}
          <div className="relative z-10 w-full">
            {(isRecording || transcript) && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-slate-800 text-sm font-medium mb-4 flex items-center justify-between gap-3">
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
                    className="shrink-0 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-700/20 active:scale-95 transition-all"
                  >
                    Process Now
                  </button>
                )}
              </div>
            )}

            {/* Processing Spinner */}
            {isProcessing && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#EDEEF0] text-sm font-semibold flex items-center justify-center gap-2.5 mb-4 animate-pulse">
                <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <span>Vendora is understanding your command...</span>
              </div>
            )}

            {/* Guidance for Unknown Command */}
            {analysisResult && analysisResult.intent === 'UNKNOWN' && !executionResult && (
              <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 text-left text-sm mb-4 animate-in fade-in">
                <div className="flex items-center gap-2 text-amber-900 font-bold mb-1">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Command Guidance</span>
                </div>
                <p className="text-xs text-amber-800">
                  {analysisResult.confirmation_prompt[language] || analysisResult.confirmation_prompt.en}
                </p>
              </div>
            )}

            {/* Confirmation Card inside main screen */}
            {analysisResult && analysisResult.requires_confirmation && !executionResult && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-5 text-left space-y-3 animate-in fade-in mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700" />
                    <span>Confirm Financial Action</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                    {analysisResult.intent}
                  </span>
                </div>

                <p className="text-sm font-semibold text-slate-900">
                  {analysisResult.confirmation_prompt[language] || analysisResult.confirmation_prompt.en}
                </p>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={handleConfirmAction}
                    disabled={isProcessing}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-700/20"
                  >
                    Confirm & Save to Records
                  </button>
                  <button
                    onClick={() => setAnalysisResult(null)}
                    disabled={isProcessing}
                    className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-[#EDEEF0] font-bold text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Execution Result */}
            {executionResult && (
              <div className={`p-4 rounded-2xl border text-left text-sm font-semibold mb-4 animate-in fade-in ${
                executionResult.success ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-rose-50 border-rose-300 text-rose-950'
              }`}>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="font-bold">{executionResult.message}</p>
                </div>
                {executionResult.whatsappUrl && (
                  <a
                    href={executionResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2.5 text-xs text-emerald-700 font-bold underline"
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
                className="flex-1 bg-slate-50 dark:bg-[#181A1F] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-800 dark:text-[#EDEEF0] placeholder-slate-400 dark:placeholder-[#5A5F68] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                disabled={!manualText.trim() || isProcessing}
                className="p-2.5 rounded-xl bg-emerald-600 text-white disabled:opacity-40 hover:bg-emerald-700 shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Conversation Log & Realistic Test Triggers (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Voice Triggers Card */}
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-3 transition-colors">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Sparkles className="w-4 h-4 text-emerald-600" />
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
                  className="w-full text-left p-3 rounded-2xl bg-slate-50 dark:bg-[#181A1F] hover:bg-emerald-50 dark:hover:bg-white/[0.08] hover:border-emerald-200 dark:hover:border-white/20 border border-slate-100 dark:border-white/10 text-slate-800 dark:text-[#EDEEF0] font-medium transition-all flex items-center justify-between group"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                      {item.title}
                    </span>
                    <span className="text-xs font-semibold">"{item.text}"</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Conversation History Stream */}
          <div className="bg-white dark:bg-[#121317] rounded-3xl p-6 border border-slate-200/80 dark:border-white/[0.08] shadow-xs space-y-3 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History className="w-4 h-4" />
                <span>Assistant History</span>
              </div>
              <button
                onClick={() => setHistory([])}
                className="text-[11px] text-slate-400 hover:text-slate-600"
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
                      ? 'bg-emerald-600 text-white ml-6 font-medium'
                      : 'bg-slate-50 text-slate-800 mr-6 border border-slate-100'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span className={`block text-[10px] mt-1 ${
                    msg.sender === 'user' ? 'text-emerald-100' : 'text-slate-400'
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
