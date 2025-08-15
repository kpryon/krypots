const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const { getAvailablePort } = require('./port-utils');
const fs = require('fs');
const openAIClient = require('./openai-client');
const { fetch: undiciFetch } = require('undici');
require('dotenv').config();
const logger = require('./server-logger');
const { estimateTokens, calculateCost, formatTokenCount, checkContextLimit } = require('./utils/tokenCounter');

const app = express();

app.use(cors());
// Increase JSON body size limit to handle large search results
// Claude 3 Opus has 1M token context (roughly 4MB of text)
app.use(express.json({ limit: '10mb' }));

// Serve static files from React build
app.use(express.static(path.join(__dirname, 'client/build')));

// ==== Prompts Store (system and quick prompts) ====
const PROMPTS_PATH = path.join(__dirname, 'prompts_store.json');

const defaultPrompts = {
  systemPrompt: `You are an AI assistant specialized in analyzing Reddit content. 
        You help users understand discussions, trends, sentiment, and key insights from Reddit posts and comments.
        Provide comprehensive analysis including:
        - Main themes and topics
        - Community sentiment and opinions
        - Key discussions and debates
        - Notable posts and highly upvoted content
        - Patterns and trends in the data
        Format your responses using markdown for better readability.`,
  quickPrompts: {
    themes: `Analyze the main themes and discussion topics in these Reddit posts. 
        Provide in markdown format:
        1. **Top 5 Main Themes** - What are people primarily discussing?
        2. **Community Sentiment** - Overall tone and opinions
        3. **Key Debates** - Major points of disagreement or discussion
        4. **Most Engaged Topics** - Which posts/topics got the most comments and upvotes?
        5. **Emerging Trends** - Any patterns or new topics gaining traction`,
    patterns: `Identify patterns, recurring themes, or connections between different posts and discussions. 
        Format using markdown and look for:
        1. **Recurring Topics** - What subjects keep coming up?
        2. **Common Opinions** - Shared viewpoints across posts
        3. **Discussion Evolution** - How do conversations develop?
        4. **User Engagement Patterns** - What drives comments and upvotes?
        5. **Content Correlations** - Relationships between different topics`,
    summary: `Provide summaries of the top 5 most important or engaging posts.
        Format as markdown with:
        - **Post Title**
        - Brief summary of content
        - Key discussion points from comments
        - Why it's significant (high engagement, important topic, etc.)`
  }
};

function loadPrompts() {
  try {
    if (!fs.existsSync(PROMPTS_PATH)) {
      fs.writeFileSync(PROMPTS_PATH, JSON.stringify(defaultPrompts, null, 2));
      console.log('📝 Created new prompts_store.json with defaults');
      return defaultPrompts;
    }
    const raw = fs.readFileSync(PROMPTS_PATH, 'utf-8');
    const data = JSON.parse(raw);
    
    // Log if system prompt contains (Post n) instruction
    const hasPostInstruction = data.systemPrompt?.includes('(Post n)') || data.systemPrompt?.includes('(Post');
    console.log(`📋 Prompts loaded. Has (Post n) instruction: ${hasPostInstruction ? '✅ YES' : '❌ NO'}`);
    
    return {
      systemPrompt: data.systemPrompt || defaultPrompts.systemPrompt,
      quickPrompts: {
        themes: data.quickPrompts?.themes || defaultPrompts.quickPrompts.themes,
        patterns: data.quickPrompts?.patterns || defaultPrompts.quickPrompts.patterns,
        summary: data.quickPrompts?.summary || defaultPrompts.quickPrompts.summary,
      }
    };
  } catch (e) {
    console.error('❌ Failed to load prompts, using defaults:', e);
    return defaultPrompts;
  }
}

function savePrompts(prompts) {
  const merged = {
    systemPrompt: prompts.systemPrompt || defaultPrompts.systemPrompt,
    quickPrompts: {
      themes: prompts.quickPrompts?.themes || defaultPrompts.quickPrompts.themes,
      patterns: prompts.quickPrompts?.patterns || defaultPrompts.quickPrompts.patterns,
      summary: prompts.quickPrompts?.summary || defaultPrompts.quickPrompts.summary,
    }
  };
  fs.writeFileSync(PROMPTS_PATH, JSON.stringify(merged, null, 2));
  return merged;
}

// Test endpoint to verify new code is running
app.get('/api/test-logging', (req, res) => {
  logger.log('🧪 Test logging endpoint hit!');
  console.log('🧪 Test endpoint called - check server-debug.log');
  res.json({ 
    message: 'Logging test successful! Check server-debug.log file',
    timestamp: new Date().toISOString()
  });
});

// Prompts admin API
app.get('/api/prompts', (req, res) => {
  const prompts = loadPrompts();
  res.json(prompts);
});

app.put('/api/prompts', (req, res) => {
  try {
    const { systemPrompt, quickPrompts } = req.body || {};
    const existing = loadPrompts();
    const updated = {
      systemPrompt: typeof systemPrompt === 'string' ? systemPrompt : existing.systemPrompt,
      quickPrompts: {
        themes: typeof quickPrompts?.themes === 'string' ? quickPrompts.themes : existing.quickPrompts.themes,
        patterns: typeof quickPrompts?.patterns === 'string' ? quickPrompts.patterns : existing.quickPrompts.patterns,
        summary: typeof quickPrompts?.summary === 'string' ? quickPrompts.summary : existing.quickPrompts.summary,
      }
    };
    const saved = savePrompts(updated);
    res.json({ success: true, prompts: saved });
  } catch (error) {
    console.error('❌ Failed to save prompts:', error);
    res.status(500).json({ success: false, error: error.message || String(error) });
  }
});

// Helper function to run Python scripts
function runPythonScript(scriptPath, args = []) {
  return new Promise((resolve, reject) => {
    console.log('🐍 Spawning Python process...');
    const python = spawn('python3', [scriptPath, ...args]);
    let result = '';
    let error = '';

    python.stdout.on('data', (data) => {
      const chunk = data.toString();
      console.log('📤 Python stdout:', chunk.substring(0, 200));
      result += chunk;
    });

    python.stderr.on('data', (data) => {
      const chunk = data.toString();
      console.log('⚠️ Python stderr:', chunk);
      error += chunk;
    });

    python.on('error', (err) => {
      console.error('❌ Failed to start Python process:', err);
      reject(`Failed to start Python process: ${err.message}`);
    });

    python.on('close', (code) => {
      console.log(`🏁 Python process exited with code ${code}`);
      
      if (code !== 0) {
        console.error('❌ Python script failed');
        console.error('   Error output:', error);
        console.error('   Stdout output:', result);
        reject(error || result || `Process exited with code ${code}`);
      } else {
        try {
          console.log('📄 Raw result length:', result.length);
          if (result.trim()) {
            const jsonResult = JSON.parse(result);
            console.log('✅ Successfully parsed JSON result');
            resolve(jsonResult);
          } else {
            console.log('⚠️ Empty result from Python script');
            resolve([]);
          }
        } catch (e) {
          console.error('❌ Failed to parse JSON:', e.message);
          console.error('   Raw result:', result.substring(0, 500));
          reject(`Failed to parse Python output: ${e.message}`);
        }
      }
    });
  });
}

// API endpoint to search Reddit
app.post('/api/search', async (req, res) => {
  console.log('📥 /api/search endpoint hit');
  console.log('   Request body:', JSON.stringify(req.body, null, 2));
  
  try {
    const { query, subreddit, limit = 10, sort = 'relevance' } = req.body;
    
    if (!query) {
      console.error('❌ No search query provided');
      return res.status(400).json({ error: 'Search query is required' });
    }
    
    console.log(`🔍 Searching Reddit for: "${query}"`);
    console.log(`   - Subreddit: ${subreddit || 'all'}`);
    console.log(`   - Limit: ${limit}`);
    console.log(`   - Sort: ${sort}`);
    
    const scriptPath = path.join(__dirname, 'api_wrapper.py');
    const args = [
      'search',
      query,
      '--limit', limit.toString()
    ];
    
    if (subreddit) {
      args.push('--subreddit', subreddit);
    }
    
    if (sort) {
      args.push('--sort', sort);
    }

    console.log('🐍 Running Python script:', scriptPath);
    console.log('   Arguments:', args.join(' '));

    const results = await runPythonScript(scriptPath, args);
    
    console.log(`✅ Search returned ${Array.isArray(results) ? results.length : 0} results`);
    
    res.json(results);
  } catch (error) {
    console.error('❌ Search error:', error);
    console.error('   Error stack:', error.stack);
    res.status(500).json({ error: `Failed to search Reddit: ${error.message || error}` });
  }
});

// API endpoint to get post details
app.post('/api/post', async (req, res) => {
  try {
    const { permalink } = req.body;
    
    const scriptPath = path.join(__dirname, 'api_wrapper.py');
    const args = ['post', permalink];

    const results = await runPythonScript(scriptPath, args);
    res.json(results);
  } catch (error) {
    console.error('Post fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch post details' });
  }
});

// API endpoint to get user posts
app.post('/api/user', async (req, res) => {
  try {
    const { username, limit = 10, sort = 'new' } = req.body;
    
    const scriptPath = path.join(__dirname, 'api_wrapper.py');
    const args = [
      'user',
      username,
      '--limit', limit.toString(),
      '--sort', sort
    ];

    const results = await runPythonScript(scriptPath, args);
    res.json(results);
  } catch (error) {
    console.error('User fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch user posts' });
  }
});

// API endpoint to get subreddit posts
app.post('/api/subreddit', async (req, res) => {
  console.log('📥 /api/subreddit endpoint hit');
  console.log('   Request body:', JSON.stringify(req.body, null, 2));
  
  try {
    const { subreddit, limit = 10, sort = 'hot' } = req.body;
    
    if (!subreddit) {
      console.error('❌ No subreddit provided in request');
      return res.status(400).json({ error: 'Subreddit name is required' });
    }
    
    console.log(`📊 Fetching posts from r/${subreddit}:`);
    console.log(`   - Limit: ${limit}`);
    console.log(`   - Sort: ${sort}`);
    
    const scriptPath = path.join(__dirname, 'api_wrapper.py');
    const args = [
      'subreddit',
      subreddit,
      '--limit', limit.toString(),
      '--sort', sort
    ];
    
    console.log('🐍 Running Python script:', scriptPath);
    console.log('   Arguments:', args.join(' '));

    const results = await runPythonScript(scriptPath, args);
    
    console.log(`✅ Successfully fetched ${Array.isArray(results) ? results.length : 0} posts from r/${subreddit}`);
    
    res.json(results);
  } catch (error) {
    console.error('❌ Subreddit fetch error:', error);
    console.error('   Error stack:', error.stack);
    res.status(500).json({ error: `Failed to fetch subreddit posts: ${error.message || error}` });
  }
});

// OpenAI API key
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
console.log('🔑 OpenAI API key loaded:', OPENAI_API_KEY.substring(0, 20) + '...');

// Helper function to prepare context from Reddit posts with smart truncation
function prepareContext(posts, maxTokens = 500000) {
  if (!posts || posts.length === 0) {
    return "No Reddit data loaded.";
  }
  
  // Sort posts by relevance (score) to prioritize important content
  const sortedPosts = [...posts].sort((a, b) => (b.score || 0) - (a.score || 0));
  
  let context = `You have ${posts.length} Reddit posts loaded. `;
  let currentTokens = estimateTokens(context);
  let postsIncluded = 0;
  let truncatedPosts = [];
  
  // Try to include as many posts as possible within token limit
  for (const post of sortedPosts) {
    let postText = `\nPost ${postsIncluded + 1}:\n`;
    postText += `Title: ${post.title || 'Unknown'}\n`;
    postText += `Author: ${post.author || 'Unknown'}\n`;
    postText += `Score: ${post.score || 0}\n`;
    
    // Adaptive content truncation based on available space
    const remainingTokens = maxTokens - currentTokens;
    const contentMaxLength = remainingTokens > 10000 ? 1000 : 
                             remainingTokens > 5000 ? 500 : 
                             remainingTokens > 2000 ? 200 : 100;
    
    if (post.body) {
      const truncatedBody = post.body.length > contentMaxLength ? 
        post.body.substring(0, contentMaxLength) + '...' : 
        post.body;
      postText += `Content: ${truncatedBody}\n`;
    }
    
    if (post.comments_count) {
      postText += `Comments: ${post.comments_count}\n`;
    }
    postText += '---\n';
    
    const postTokens = estimateTokens(postText);
    
    // Check if adding this post would exceed our limit
    if (currentTokens + postTokens > maxTokens) {
      // If we haven't included any posts yet, include at least one (truncated)
      if (postsIncluded === 0) {
        const minimalPost = `\nPost 1:\nTitle: ${(post.title || 'Unknown').substring(0, 100)}\nScore: ${post.score || 0}\n---\n`;
        context += minimalPost;
        postsIncluded = 1;
      }
      break;
    }
    
    context += postText;
    currentTokens += postTokens;
    postsIncluded++;
    truncatedPosts.push(post);
  }
  
  // Add a note about how many posts were included
  if (postsIncluded < posts.length) {
    context = context.replace(
      `You have ${posts.length} Reddit posts loaded. `,
      `You have ${posts.length} Reddit posts loaded. Showing the top ${postsIncluded} most relevant posts (sorted by score). `
    );
  }
  
  return context;
}

// Token estimation endpoint
app.post('/api/ai/estimate-tokens', (req, res) => {
  const { query, posts, model = 'us.anthropic.claude-opus-4-1', quickAction } = req.body;
  
  try {
    // Prepare the same context that would be sent
    const context = prepareContext(posts);
    const prompts = loadPrompts();
    
    const quickAppend = (typeof quickAction === 'string' && prompts.quickPrompts && prompts.quickPrompts[quickAction])
      ? `\n\n${prompts.quickPrompts[quickAction]}`
      : '';
    
    const systemContent = `${prompts.systemPrompt}${quickAppend}`;
    const userContent = `${context}\n\nUser Query: ${query}`;
    
    // Estimate tokens
    const systemTokens = estimateTokens(systemContent, model);
    const userTokens = estimateTokens(userContent, model);
    const totalInputTokens = systemTokens + userTokens;
    
    // Estimate output tokens (rough estimate: 500-2000 tokens for typical response)
    const estimatedOutputTokens = 1000;
    
    // Calculate costs
    const costs = calculateCost(totalInputTokens, estimatedOutputTokens, model);
    
    // Check context limits
    const contextCheck = checkContextLimit(totalInputTokens, model);
    
    // Log the estimation
    console.log(`📊 Token Estimation for model ${model}:`);
    console.log(`   System prompt: ${formatTokenCount(systemTokens)}`);
    console.log(`   User content: ${formatTokenCount(userTokens)}`);
    console.log(`   Total input: ${formatTokenCount(totalInputTokens)}`);
    console.log(`   Context usage: ${contextCheck.usage}% of ${formatTokenCount(contextCheck.limit)}`);
    console.log(`   Estimated cost: $${costs.totalCost} (cached: $${costs.totalCostWithCache})`);
    
    res.json({
      tokens: {
        system: systemTokens,
        user: userTokens,
        totalInput: totalInputTokens,
        estimatedOutput: estimatedOutputTokens,
        formatted: {
          system: formatTokenCount(systemTokens),
          user: formatTokenCount(userTokens),
          totalInput: formatTokenCount(totalInputTokens),
          estimatedOutput: formatTokenCount(estimatedOutputTokens)
        }
      },
      costs,
      contextCheck,
      postsCount: posts?.length || 0,
      charactersCount: (systemContent + userContent).length
    });
  } catch (error) {
    console.error('Error estimating tokens:', error);
    res.status(500).json({ error: 'Failed to estimate tokens' });
  }
});

// AI Assistant endpoints
app.post('/api/ai/chat', async (req, res) => {
  console.log('🤖 /api/ai/chat endpoint hit');
  console.log('   Query:', req.body.query);
  console.log('   Stream:', req.body.stream);
  console.log('   Model:', req.body.model);
  console.log('   Posts count:', req.body.posts?.length || 0);
  
  try {
    const { query, posts, stream = false, model: requestedModel, quickAction } = req.body;
    const model = typeof requestedModel === 'string' && requestedModel.trim()
      ? requestedModel.trim()
      : 'gpt-5-2025-08-07';
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    // Prepare context from Reddit posts
    const context = prepareContext(posts);
    
    // Create messages for GPT
    const prompts = loadPrompts();
    
    // Debug log to verify prompt is loaded
    console.log('🔍 Loaded system prompt preview:', prompts.systemPrompt?.substring(0, 100) + '...');
    console.log('   Has (Post n) instruction:', prompts.systemPrompt?.includes('(Post n)') ? '✅ YES' : '❌ NO');
    
    // If a quick action was provided, append its long prompt to the system prompt
    const quickAppend = (typeof quickAction === 'string' && prompts.quickPrompts && prompts.quickPrompts[quickAction])
      ? `\n\n${prompts.quickPrompts[quickAction]}`
      : '';

    const systemContent = `${prompts.systemPrompt}${quickAppend}`;

    const messages = [
      {
        role: "system",
        content: systemContent
      },
      {
        role: "user",
        content: `${context}\n\nUser Query: ${query}`
      }
    ];
    
    // Log what's being sent to the AI
    logger.log('🎯 === AI REQUEST DETAILS ===');
    logger.log('📝 SYSTEM PROMPT:');
    logger.log(systemContent);
    if (quickAppend) {
      logger.log(`\n🧩 Quick action applied: ${quickAction}`);
    }
    logger.log('\n📊 CONTEXT (Posts provided):');
    logger.log(`Total posts: ${posts?.length || 0}`);
    logger.log('First 3 posts in context:');
    const contextLines = context.split('\n').slice(0, 15); // Show first few posts
    contextLines.forEach(line => logger.log('  ', line));
    logger.log('  ...');
    logger.log('\n❓ USER QUERY:');
    logger.log(query);
    
    // Log the exact messages array being sent to OpenAI
    logger.log('\n🔍 EXACT MESSAGES BEING SENT TO OPENAI:');
    logger.log('Messages array length:', messages.length);
    messages.forEach((msg, index) => {
      logger.log(`\nMessage ${index + 1}:`);
      logger.log(`  Role: ${msg.role}`);
      logger.log(`  Content (first 500 chars): ${msg.content.substring(0, 500)}...`);
    });
    
    logger.log('\n🎯 === END REQUEST DETAILS ===\n');
    
    // Also write a summary to console
    console.log(`🤖 AI Chat Request: "${query.substring(0, 50)}..." with ${posts?.length || 0} posts`);
    
    if (stream) {
      console.log('📡 Starting streaming response...');
      
      // Set up SSE headers for streaming
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'X-Accel-Buffering': 'no', // Disable Nginx buffering
      });
      
      // Flush headers immediately to minimize TTFT
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }
      
      // Send an initial event to open the stream quickly
      res.write(`data: ${JSON.stringify({ success: true, info: 'stream-start' })}\n\n`);
      
      try {
        console.log('🤖 Using GPT model:', model);
        console.log('📝 Message count:', messages.length);
        console.log('📝 Context length:', context.length);
        
        // Direct streaming without async generator overhead
        const startTime = Date.now();
        const timestamps = {
          start: startTime,
          beforeFetch: null,
          afterFetch: null,
          responseReceived: null,
          bodyReaderCreated: null,
          firstRead: null,
          firstDataLine: null,
          firstToken: null,
        };
        
        console.log(`⏱️ [T+0ms] Starting streaming request`);
        
        timestamps.beforeFetch = Date.now();
        console.log(`⏱️ [T+${timestamps.beforeFetch - startTime}ms] About to call fetch`);
        
        const response = await undiciFetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 1.0,
            stream: true,
            max_completion_tokens: 4096,
          }),
          dispatcher: openAIClient.agent, // Use connection pool
        });

        timestamps.afterFetch = Date.now();
        timestamps.responseReceived = timestamps.afterFetch;
        console.log(`⏱️ [T+${timestamps.afterFetch - startTime}ms] Fetch completed, response received`);
        console.log(`   Response status: ${response.status}`);
        console.log(`   Response headers:`, Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
          const errorText = await response.text();
          console.log(`❌ [T+${Date.now() - startTime}ms] Error response: ${errorText}`);
          throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
        }

        const reader = response.body.getReader();
        timestamps.bodyReaderCreated = Date.now();
        console.log(`⏱️ [T+${timestamps.bodyReaderCreated - startTime}ms] Body reader created`);
        
        const decoder = new TextDecoder();
        let buffer = '';
        let firstTokenTime = null;
        let readCount = 0;
        let totalBytesRead = 0;

        while (true) {
          const readStart = Date.now();
          const { done, value } = await reader.read();
          const readEnd = Date.now();
          readCount++;
          
          if (readCount === 1) {
            timestamps.firstRead = readEnd;
            console.log(`⏱️ [T+${timestamps.firstRead - startTime}ms] First read completed (${readEnd - readStart}ms for read)`);
          }
          
          if (done) {
            console.log(`⏱️ [T+${Date.now() - startTime}ms] Stream complete after ${readCount} reads`);
            break;
          }
          
          if (value) {
            totalBytesRead += value.length;
            console.log(`   [T+${readEnd - startTime}ms] Read #${readCount}: ${value.length} bytes (total: ${totalBytesRead})`);
          }
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              if (!timestamps.firstDataLine) {
                timestamps.firstDataLine = Date.now();
                console.log(`⏱️ [T+${timestamps.firstDataLine - startTime}ms] First data line received: ${line.substring(0, 100)}`);
              }
              
              const data = line.slice(6).trim();
              if (data === '[DONE]') {
                console.log(`⏱️ [T+${Date.now() - startTime}ms] [DONE] signal received`);
                break;
              }
              
              try {
                const json = JSON.parse(data);
                const content = json.choices?.[0]?.delta?.content;
                
                if (content) {
                  if (firstTokenTime === null) {
                    firstTokenTime = Date.now() - startTime;
                    timestamps.firstToken = Date.now();
                    console.log(`⚡ [T+${firstTokenTime}ms] FIRST TOKEN RECEIVED: "${content}"`);
                    console.log(`📊 Latency breakdown:`);
                    console.log(`   - Setup to fetch: ${timestamps.beforeFetch - timestamps.start}ms`);
                    console.log(`   - Fetch call (HTTP request): ${timestamps.afterFetch - timestamps.beforeFetch}ms`);
                    console.log(`   - Response to reader: ${timestamps.bodyReaderCreated - timestamps.afterFetch}ms`);
                    console.log(`   - Reader to first read: ${timestamps.firstRead - timestamps.bodyReaderCreated}ms`);
                    console.log(`   - First read to first data: ${timestamps.firstDataLine - timestamps.firstRead}ms`);
                    console.log(`   - First data to first token: ${timestamps.firstToken - timestamps.firstDataLine}ms`);
                  }
                  res.write(`data: ${JSON.stringify({ success: true, chunk: content })}\n\n`);
                }
              } catch (e) {
                console.log(`   [T+${Date.now() - startTime}ms] Parse error for line: ${line.substring(0, 50)}`);
              }
            }
          }
        }
        
        // Send completion signal
        res.write(`data: ${JSON.stringify({ success: true, done: true })}\n\n`);
        res.end();
        console.log('✅ Streaming completed');
        
      } catch (streamError) {
        console.error('❌ Streaming error:', streamError);
        res.write(`data: ${JSON.stringify({ success: false, error: streamError.message || 'Unknown error occurred' })}\n\n`);
        res.end();
      }
      
    } else {
      // Non-streaming response
      console.log('📤 Sending non-streaming request to OpenAI...');
      
      try {
        const answer = await openAIClient.chat({
          apiKey: OPENAI_API_KEY,
          model,
          messages,
          temperature: 1.0,
        });
        
        console.log('✅ OpenAI response received');
        console.log('📝 First 200 chars of response:', answer.substring(0, 200) + '...');
        
        // Check if response contains (Post n) references
        const postReferences = answer.match(/\(Post \d+\)/g) || [];
        console.log(`🔢 Post references found: ${postReferences.length}`);
        if (postReferences.length > 0) {
          console.log('   References:', postReferences.slice(0, 10).join(', '), postReferences.length > 10 ? '...' : '');
        }
        
        res.json({ success: true, answer, model, posts_in_context: Math.min(20, posts?.length || 0) });
      } catch (error) {
        console.error('❌ Non-streaming error:', error);
        throw error;
      }
    }
  } catch (error) {
    console.error('❌ AI chat error:', error);
    res.status(500).json({ error: `AI chat failed: ${error.message || error}` });
  }
});

app.post('/api/ai/analyze', async (req, res) => {
  console.log('🤖 /api/ai/analyze endpoint hit');
  
  try {
    const { posts, analysisType = 'themes' } = req.body;
    
    if (!posts || posts.length === 0) {
      return res.status(400).json({ error: 'Posts are required for analysis' });
    }
    
    console.log(`   Analysis type: ${analysisType}`);
    console.log(`   Posts count: ${posts.length}`);
    
    // Prepare context
    const context = prepareContext(posts);
    
    // Load admin-configured prompts
    const configured = loadPrompts();
    const quick = configured.quickPrompts || {};
    const selectedPrompt = quick[analysisType] || quick.themes || defaultPrompts.quickPrompts.themes;
    
    const messages = [
      {
        role: "system",
        content: configured.systemPrompt || defaultPrompts.systemPrompt
      },
      {
        role: "user",
        content: `${context}\n\n${selectedPrompt}`
      }
    ];
    
    // Log what's being sent to the AI for analysis
    console.log('🎯 === AI ANALYSIS REQUEST ===');
    console.log('📝 SYSTEM PROMPT:');
    console.log(configured.systemPrompt || defaultPrompts.systemPrompt);
    console.log('\n🔍 ANALYSIS TYPE:', analysisType);
    console.log('\n📋 ANALYSIS PROMPT:');
    console.log(selectedPrompt);
    console.log('\n📊 CONTEXT:');
    console.log(`Total posts: ${posts?.length || 0}`);
    console.log('First few posts:');
    const analysisContextLines = context.split('\n').slice(0, 10);
    analysisContextLines.forEach(line => console.log('  ', line));
    console.log('  ...');
    console.log('🎯 === END ANALYSIS REQUEST ===\n');
    
    console.log('📤 Sending analysis request to OpenAI...');
    const model = 'gpt-5-2025-08-07';
    
    const answer = await openAIClient.chat({
      apiKey: OPENAI_API_KEY,
      model,
      messages,
      temperature: 1.0,
    });
    
    console.log('✅ Analysis completed');
    console.log('📝 First 200 chars of analysis:', answer.substring(0, 200) + '...');
    
    // Check if response contains (Post n) references
    const analysisPostRefs = answer.match(/\(Post \d+\)/g) || [];
    console.log(`🔢 Post references in analysis: ${analysisPostRefs.length}`);
    if (analysisPostRefs.length > 0) {
      console.log('   References:', analysisPostRefs.slice(0, 10).join(', '), analysisPostRefs.length > 10 ? '...' : '');
    }
    
    res.json({ success: true, answer, analysisType, posts_analyzed: posts.length });
    
  } catch (error) {
    console.error('❌ AI analysis error:', error);
    res.status(500).json({ error: `AI analysis failed: ${error.message || error}` });
  }
});

// Serve test streaming page
app.get('/test-streaming', (req, res) => {
  res.sendFile(path.join(__dirname, 'test_streaming.html'));
});

// Catch-all handler for React routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});


// Start server with port detection
async function startServer() {
  const preferredPort = parseInt(process.env.PORT || '5001');
  const fallbackPorts = [5002, 5003, 5004, 5005, 8080, 8081, 3001, 3002];
  
  try {
    const port = await getAvailablePort(preferredPort, fallbackPorts);
    
    app.listen(port, async () => {
      logger.log('\n🚀 ========================================');
      logger.log('🚀 Reddit Scraper Backend Server Started');
      logger.log('🚀 ========================================');
      logger.log(`✅ Server running on port ${port}`);
      logger.log(`   Access the API at: http://localhost:${port}`);
      
      // Also show in console
      console.log(`\n✅ Backend server running on port ${port}`);
      
      if (port !== preferredPort) {
        console.log(`   ⚠️  Port ${preferredPort} was busy, using ${port} instead`);
      }
      
      // Write the actual port to a file for the frontend to read
      const fs = require('fs');
      fs.writeFileSync('.port', port.toString());
      
      // Load and display prompt status
      logger.log('\n📋 Loading AI Prompts...');
      const prompts = loadPrompts();
      logger.log('   System prompt configured');
      const hasPostRefs = prompts.systemPrompt?.includes('(Post n)') || prompts.systemPrompt?.includes('(Post');
      logger.log(`   Post reference format (Post n): ${hasPostRefs ? '✅ ENABLED' : '❌ DISABLED'}`);
      logger.log('   Quick prompts loaded: themes, patterns, summary');
      
      // Show summary in console
      console.log(`   Post references (Post n): ${hasPostRefs ? '✅ ENABLED' : '❌ DISABLED'}`);
      
      // Warm up OpenAI connection pool after server starts
      console.log('\n🔥 Warming up OpenAI connection...');
      await openAIClient.warmup(OPENAI_API_KEY);
      console.log('✅ OpenAI connection ready');
      
      console.log('\n🎯 Server ready to receive requests!');
      console.log('========================================\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();