'use client';

import { useChatStore } from '@/stores/chatStore';
import { useState, useRef, useEffect } from 'react';

export function ChatInput() {
  const send = useChatStore((s) => s.send);
  const sending = useChatStore((s) => s.sending);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setText('');
    await send(t);
  };

  return (
    <div className="flex gap-2">
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        placeholder="输入文字，如：现在水位多少"
        className="flex-1 bg-bg-card border border-white/10 rounded-xl px-4 text-body"
        style={{ height: '56px' }}
        disabled={sending}
      />
      <button
        onClick={handleSend}
        disabled={sending || !text.trim()}
        className="px-5 rounded-xl bg-status-blue disabled:opacity-50 text-body font-semibold"
        style={{ height: '56px' }}
      >
        发送
      </button>
    </div>
  );
}