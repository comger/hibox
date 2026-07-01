'use client';

import { useEffect, useState, useRef } from 'react';
import { useSiteStore } from '@/stores/siteStore';
import { useChatStore } from '@/stores/chatStore';
import { StatusCard } from '@/components/StatusCard';
import { FaultList } from '@/components/FaultList';
import { VideoPanel } from '@/components/VideoPanel';
import { ChatPanel } from '@/components/ChatPanel';
import { ChatInput } from '@/components/ChatInput';
import { VoiceButton } from '@/components/VoiceButton';
import { DemoConsole } from '@/components/DemoConsole';
import { ParamQueueBanner } from '@/components/ParamQueueBanner';
import { WaterLevelChart } from '@/components/WaterLevelChart';

export default function HomePageInner() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [chatFullscreen, setChatFullscreen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const refresh = useSiteStore((s) => s.refresh);
  const send = useChatStore((s) => s.send);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    refresh();
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (chatFullscreen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatFullscreen, useChatStore((s) => s.bubbles).length]);

  // ESC 关闭全屏对话
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && chatFullscreen) setChatFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chatFullscreen]);

  const handleVoice = (text: string) => {
    send(text);
  };

  return (
    <>
      {/* 主页面 */}
      <main className="max-w-md mx-auto min-h-screen p-4 pb-24">
        {/* 顶栏 */}
        <header className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <span className="text-body font-semibold">水站助手</span>
            <span className="text-caption text-status-green">📶 4G</span>
          </div>
          <button
            onClick={() => setDemoOpen(true)}
            className="px-4 py-2 rounded-lg bg-white/10 text-caption"
            style={{ height: '40px' }}
          >
            🎬 演示
          </button>
        </header>

        {/* 状态卡（吸顶） */}
        <div className="sticky top-0 z-10 -mx-4 px-4 pt-2 pb-3 bg-bg-base/95 backdrop-blur">
          <StatusCard />
        </div>

        {/* 调参队列横幅 */}
        <div className="mt-4">
          <ParamQueueBanner />
        </div>

        {/* 故障列表 */}
        <section className="mt-6">
          <h2 className="text-body font-semibold mb-3">🚨 故障与告警</h2>
          <FaultList />
        </section>

        {/* 视频 */}
        <section className="mt-6">
          <VideoPanel />
        </section>

        {/* 趋势图 */}
        {mounted && (
          <section className="mt-6">
            <WaterLevelChart />
          </section>
        )}

        {/* 快捷操作 */}
        <section className="mt-6 grid grid-cols-3 gap-3">
          <button className="bg-bg-card border border-white/10 rounded-xl text-caption" style={{ height: '56px' }}>
            📞 转发
          </button>
          <button className="bg-bg-card border border-white/10 rounded-xl text-caption" style={{ height: '56px' }}>
            📷 看现场
          </button>
          <button
            onClick={() => send('导出今天数据')}
            className="bg-bg-card border border-white/10 rounded-xl text-caption"
            style={{ height: '56px' }}
          >
            📊 导出
          </button>
        </section>
      </main>

      {/* 浮动按钮：展开对话（不覆盖内容） */}
      <button
        onClick={() => setChatFullscreen(true)}
        className="fixed bottom-6 right-6 w-16 h-16 rounded-full bg-status-blue shadow-lg shadow-status-blue/40 flex items-center justify-center text-2xl z-30 hover:scale-110 active:scale-95 transition-transform"
        aria-label="打开对话"
      >
        💬
      </button>

      {/* 全屏对话（覆盖式） */}
      {chatFullscreen && (
        <div className="fixed inset-0 z-50 bg-bg-base flex flex-col">
          {/* 对话顶部 */}
          <header className="flex justify-between items-center px-4 py-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-body font-semibold">💬 对话</span>
              <span className="text-caption text-text-muted">说或输入</span>
            </div>
            <button
              onClick={() => setChatFullscreen(false)}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-lg"
              aria-label="关闭对话"
            >
              ✕
            </button>
          </header>

          {/* 对话流（可滚动） */}
          <div className="flex-1 overflow-y-auto p-4">
            <ChatPanel />
            <div ref={chatEndRef} />
          </div>

          {/* 底部输入栏（全屏对话专用） */}
          <div className="border-t border-white/10 p-4 space-y-3 bg-bg-card">
            <ChatInput />
            <div className="flex justify-center">
              <VoiceButton onTranscript={handleVoice} />
            </div>
          </div>
        </div>
      )}

      {/* 演示控制台 */}
      <DemoConsole open={demoOpen} onClose={() => setDemoOpen(false)} />
    </>
  );
}