'use client';

import dynamic from 'next/dynamic';

const HomePageInner = dynamic(() => import('./_HomePageInner'), {
  ssr: false,
  loading: () => (
    <div className="max-w-md mx-auto min-h-screen p-4 flex items-center justify-center">
      <div className="text-text-muted">加载中…</div>
    </div>
  ),
});

export default function HomePage() {
  return <HomePageInner />;
}