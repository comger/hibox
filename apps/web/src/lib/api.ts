// SSE 客户端
export interface SSEEvent {
  event: string;
  data: any;
}

// 同源 API（Next.js dev server 通过 rewrites 代理到后端 8787）
const API_BASE = '';

export async function* sendChat(text: string, sessionId = 'default'): AsyncGenerator<SSEEvent> {
  const resp = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, session_id: sessionId }),
  });

  if (!resp.ok || !resp.body) {
    yield { event: 'error', data: { message: `HTTP ${resp.status}` } };
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // 解析 SSE 格式（event: ...\ndata: ...\n\n）
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';

    for (const part of parts) {
      const lines = part.split('\n');
      let eventName = 'message';
      let dataLine = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
      }
      if (dataLine) {
        try {
          yield { event: eventName, data: JSON.parse(dataLine) };
        } catch {
          yield { event: eventName, data: dataLine };
        }
      }
    }
  }
}

// REST 辅助（同源）
export async function apiGet<T = any>(path: string): Promise<T> {
  const resp = await fetch(`${API_BASE}${path}`);
  return resp.json();
}

export async function apiPost<T = any>(path: string, body?: any): Promise<T> {
  const resp = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return resp.json();
}

export async function apiDelete<T = any>(path: string): Promise<T> {
  const resp = await fetch(`${API_BASE}${path}`, { method: 'DELETE' });
  return resp.json();
}