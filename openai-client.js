'use strict';

const { Agent } = require('undici');
const { Readable } = require('stream');

// Create a persistent agent with optimized settings for low latency
const agent = new Agent({
  connect: {
    timeout: 5000, // Faster connection timeout
    keepAlive: true,
    keepAliveInitialDelay: 1000,
  },
  keepAliveTimeout: 30000, // Keep connections alive for 30s
  keepAliveMaxTimeout: 90000, // Max 90s
  pipelining: 0, // Disable pipelining for streaming
  connections: 50, // Higher connection pool
  maxRedirections: 0,
});

// Pre-warm the connection pool
async function warmup(apiKey) {
  try {
    const start = Date.now();
    const resp = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      dispatcher: agent,
    });
    await resp.text();
    console.log(`✅ OpenAI connection warmed up in ${Date.now() - start}ms`);
  } catch (e) {
    console.warn('⚠️ Failed to warm up OpenAI connection:', e.message);
  }
}

async function streamChat({ apiKey, model, messages, maxTokens = 4096, temperature = 1.0 }) {
  const startTime = Date.now();
  
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: true,
        max_completion_tokens: maxTokens,
      }),
      dispatcher: agent, // Use our optimized agent
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let firstTokenTime = null;

    // Return an async generator for streaming
    return {
      async *[Symbol.asyncIterator]() {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                if (data === '[DONE]') {
                  return;
                }
                
                try {
                  const json = JSON.parse(data);
                  const content = json.choices?.[0]?.delta?.content;
                  
                  if (content) {
                    if (firstTokenTime === null) {
                      firstTokenTime = Date.now() - startTime;
                      console.log(`⚡ TTFT: ${firstTokenTime}ms`);
                    }
                    yield content;
                  }
                } catch (e) {
                  // Ignore parse errors for keep-alive messages
                }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }
      }
    };
  } catch (error) {
    console.error('Stream error:', error);
    throw error;
  }
}

async function chat({ apiKey, model, messages, maxTokens = 4096, temperature = 1.0 }) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      stream: false,
      max_completion_tokens: maxTokens,
    }),
    dispatcher: agent,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

module.exports = {
  warmup,
  streamChat,
  chat,
  agent,
};