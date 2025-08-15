// Direct OpenAI client-side streaming for minimal latency
// WARNING: This exposes your API key in the browser - use only for development/testing

export interface StreamMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class OpenAIDirectClient {
  private apiKey: string;
  private abortController: AbortController | null = null;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async *streamChat(
    messages: StreamMessage[],
    model: string = 'gpt-4.1-2025-04-14',
    temperature: number = 1.0
  ): AsyncGenerator<string, void, unknown> {
    const startTime = performance.now();
    
    this.abortController = new AbortController();
    
    try {
      console.log('[OpenAI Direct] Starting request...');
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          stream: true,
          max_completion_tokens: 4096,
        }),
        signal: this.abortController.signal,
      });

      const responseTime = performance.now() - startTime;
      console.log(`[OpenAI Direct] Response received in ${responseTime.toFixed(0)}ms`);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI API error: ${response.status} ${error}`);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let firstToken = true;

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
                if (firstToken) {
                  const ttft = performance.now() - startTime;
                  console.log(`[OpenAI Direct] TTFT: ${ttft.toFixed(0)}ms`);
                  firstToken = false;
                }
                yield content;
              }
            } catch (e) {
              // Ignore parse errors (keep-alive messages)
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('[OpenAI Direct] Request aborted');
      } else {
        console.error('[OpenAI Direct] Error:', error);
        throw error;
      }
    }
  }

  async chat(
    messages: StreamMessage[],
    model: string = 'gpt-4.1-2025-04-14',
    temperature: number = 1.0
  ): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: false,
        max_completion_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  }

  abort() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}

// Singleton instance with hardcoded key (for development only)
// In production, this should come from a secure backend or environment variable
const API_KEY = process.env.REACT_APP_OPENAI_API_KEY || '';

export const openAIClient = new OpenAIDirectClient(API_KEY);