'use strict';

// Minimal TTFT tester using direct fetch to OpenAI API (bypasses our server/app)
// Usage: OPENAI_API_KEY=sk-... node tools/ttft-test.js

const models = [
  'gpt-5-2025-08-07',
  'gpt-5-mini-2025-08-07',
  'gpt-5-nano-2025-08-07',
];

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function testNonStreamingTTFB(model) {
  const url = 'https://api.openai.com/v1/chat/completions';
  const headers = {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  };
  const body = {
    model,
    messages: [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Say hi.' },
    ],
    temperature: 0,
    max_tokens: 8,
    stream: false,
  };

  const start = performance.now();
  const resp = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  const headersReceivedMs = Math.round(performance.now() - start);
  // Drain body to avoid socket leaks
  await resp.arrayBuffer();
  return headersReceivedMs; // close proxy to TTFB for non-streaming
}

async function testStreamingTTFT(model) {
  const url = 'https://api.openai.com/v1/chat/completions';
  const headers = {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  };
  const body = {
    model,
    messages: [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Say hi.' },
    ],
    temperature: 0,
    max_tokens: 8,
    stream: true,
  };

  const start = performance.now();
  const resp = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!resp.ok || !resp.body) {
    const text = await resp.text();
    throw new Error(`HTTP ${resp.status}: ${text}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n');
    // Keep last partial line in buffer
    buffer = parts.pop() || '';
    for (const line of parts) {
      if (line.startsWith('data: ')) {
        const payload = line.slice(6).trim();
        if (payload === '[DONE]') {
          return Math.round(performance.now() - start);
        }
        try {
          const json = JSON.parse(payload);
          const delta = json.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            return Math.round(performance.now() - start);
          }
        } catch (_) {
          // Non-JSON keep-alive or heartbeat lines – ignore
        }
      }
    }
  }
  return Math.round(performance.now() -start);
}

async function runOnce(model) {
  const out = { model };
  try {
    out.nonStreamingMs = await testNonStreamingTTFB(model);
  } catch (e) {
    out.nonStreamingError = e.message || String(e);
  }
  // Small pause between tests
  await sleep(300);
  try {
    out.streamingTTFTMs = await testStreamingTTFT(model);
  } catch (e) {
    out.streamingError = e.message || String(e);
  }
  return out;
}

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    console.error('Missing OPENAI_API_KEY');
    process.exit(1);
  }
  console.log('Testing TTFT directly against OpenAI (no app/server)...');
  const results = [];
  for (const model of models) {
    const r = await runOnce(model);
    results.push(r);
  }
  console.table(results);
  console.log('\nTip: You can also use curl to view raw TTFB (time_starttransfer):');
  console.log(`curl -s -o /dev/null -w "TTFB: %{time_starttransfer}s\nTotal: %{time_total}s\n" -H "Authorization: Bearer $OPENAI_API_KEY" -H "Content-Type: application/json" -d '{"model":"gpt-5-2025-08-07","messages":[{"role":"user","content":"Say hi."}]}' https://api.openai.com/v1/chat/completions`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});




