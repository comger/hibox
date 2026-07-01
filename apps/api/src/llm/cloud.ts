// Claude API 客户端 + 网络降级
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? '';
const MODEL = 'claude-haiku-4-5';

interface ClaudeRequest {
  system?: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  maxTokens?: number;
}

export async function callCloudLLM(req: ClaudeRequest): Promise<string> {
  // 无 API Key → 降级到固定回复
  if (!ANTHROPIC_API_KEY) {
    return mockCloudReply(req);
  }

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: req.maxTokens ?? 512,
        system: req.system ?? '你是水站助手，简洁回答用户问题。',
        messages: req.messages,
      }),
    });

    if (!resp.ok) {
      console.warn(`[llm] API ${resp.status}, fallback`);
      return mockCloudReply(req);
    }

    const data = await resp.json();
    return data.content?.[0]?.text ?? mockCloudReply(req);
  } catch (err) {
    console.warn(`[llm] network error: ${err}, fallback`);
    return mockCloudReply(req);
  }
}

// 降级回复（演示用，避免依赖网络）
function mockCloudReply(req: ClaudeRequest): string {
  const last = req.messages[req.messages.length - 1]?.content ?? '';

  if (last.includes('你好') || last.includes('介绍')) {
    return '我是水站助手，帮一线运维员远程管理水位站。';
  }
  if (last.includes('今天') || last.includes('总结') || last.includes('还有啥')) {
    return '当前 5 号站水位 5.82 米，超警 0.32 米，建议派人核实。整体运行稳定。';
  }
  if (last.includes('刚才')) {
    return '刚才改的是告警阈值（演示）。';
  }

  return '收到。';
}