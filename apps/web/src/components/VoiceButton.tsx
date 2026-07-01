'use client';

import { useState, useRef, useEffect } from 'react';

interface VoiceButtonProps {
  onTranscript?: (text: string) => void;
}

// 浏览器 Web Speech API（iOS Safari 16.4+ 需要用户手势触发）
export function VoiceButton({ onTranscript }: VoiceButtonProps) {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setMounted(true);
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSupported(!!SR);
  }, []);

  const handleStart = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError('当前浏览器不支持语音识别');
      // 降级到 mock
      setTimeout(() => {
        const mockText = '现在水位多少';
        setTranscript(mockText);
        onTranscript?.(mockText);
      }, 1500);
      return;
    }

    const recognition = new SR();
    recognition.lang = 'zh-CN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (e: any) => {
      const last = e.results[e.results.length - 1];
      const text = last[0].transcript;
      setTranscript(text);
      if (last.isFinal) {
        onTranscript?.(text);
        setRecording(false);
      }
    };

    recognition.onerror = (e: any) => {
      console.warn('[voice] error:', e.error);
      setError(`${e.error}，使用模拟输入`);
      setRecording(false);
      // 降级
      setTimeout(() => {
        const mockText = '现在水位多少';
        setTranscript(mockText);
        onTranscript?.(mockText);
      }, 800);
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
    setError(null);
    setTranscript('');
  };

  const handleStop = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={recording ? handleStop : handleStart}
        disabled={supported === false && recording}
        className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl transition-all ${
          recording
            ? 'bg-status-red scale-110 animate-pulse'
            : 'bg-status-blue hover:bg-status-blue/80 active:scale-95'
        }`}
        aria-label={recording ? '松开结束' : '点击说话'}
      >
        {recording ? '⏹' : '🎤'}
      </button>
      <div className="text-caption text-text-muted mt-2 text-center max-w-[200px]" suppressHydrationWarning>
        {error ? error :
         recording ? (transcript || '正在聆听…') :
         transcript || (mounted ? '点击说话' : ' ')}
      </div>
    </div>
  );
}