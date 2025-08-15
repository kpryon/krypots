import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Typography,
  Button,
  Fade,
  Tooltip,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import InsightsIcon from '@mui/icons-material/Insights';
import SummarizeIcon from '@mui/icons-material/Summarize';
import PsychologyIcon from '@mui/icons-material/Psychology';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SpeedIcon from '@mui/icons-material/Speed';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { API_ENDPOINTS } from '../config/api';
import axios from 'axios';
import { openAIClient } from '../services/openai-direct';
import { createCustomRenderers } from './PostReferenceTooltip';
import { ContextInfo } from './ContextInfo';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  displayContent?: string; // Debounced content for display during streaming
}

interface AIChatbotProps {
  searchResults: any[];
  context?: string;
}

const AIChatbot: React.FC<AIChatbotProps> = ({ searchResults, context }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [debouncedContent, setDebouncedContent] = useState('');
  const [model, setModel] = useState<string>('gpt-4.1-2025-04-14');
  const [useDirectMode, setUseDirectMode] = useState(false); // Default to server mode to see logs
  const [selectedQuickAction, setSelectedQuickAction] = useState<null | 'themes' | 'patterns' | 'summary'>(null);
  const [runningCost, setRunningCost] = useState<number>(0);
  const [lastQueryCost, setLastQueryCost] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textAreaRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Helper function to stabilize markdown during streaming
  const stabilizeMarkdown = useCallback((content: string): string => {
    if (!content) return '';
    
    // Fix incomplete markdown headers
    const lines = content.split('\n');
    const lastLine = lines[lines.length - 1];
    
    // If last line starts with # but doesn't have content, add placeholder
    if (lastLine && /^#{1,6}\s*$/.test(lastLine)) {
      lines[lines.length - 1] = lastLine + '...';
    }
    
    // Fix incomplete bold/italic markers
    let processedContent = lines.join('\n');
    
    // Count unclosed markdown markers
    const boldCount = (processedContent.match(/\*\*/g) || []).length;
    const italicCount = (processedContent.match(/(?<!\*)\*(?!\*)/g) || []).length;
    const codeBlockCount = (processedContent.match(/```/g) || []).length;
    
    // Add closing markers if needed
    if (boldCount % 2 !== 0) processedContent += '**';
    if (italicCount % 2 !== 0) processedContent += '*';
    if (codeBlockCount % 2 !== 0) processedContent += '\n```';
    
    return processedContent;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, debouncedContent]);

  // Debounce and stabilize streaming content for smoother markdown rendering
  useEffect(() => {
    if (streamingContent) {
      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      
      // Set new timer for debouncing with stabilization
      debounceTimerRef.current = setTimeout(() => {
        const stabilized = stabilizeMarkdown(streamingContent);
        setDebouncedContent(stabilized);
      }, 50); // 50ms debounce for smooth rendering
    }
    
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [streamingContent, stabilizeMarkdown]);

  useEffect(() => {
    // Add welcome message when component mounts
    if (messages.length === 0) {
      setMessages([
        {
          role: 'assistant',
          content: searchResults.length > 0 
            ? `I've loaded **${searchResults.length} Reddit posts** into context. I can help you:\n\n• Analyze themes and patterns\n• Summarize key discussions\n• Answer specific questions\n• Find connections between posts\n\nWhat would you like to explore?`
            : `Hello! I'm your AI assistant. Search for Reddit posts and I'll help you analyze them with advanced insights and pattern recognition.`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [searchResults.length, messages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleSend = async () => {
    if (!input.trim() || loading || searchResults.length === 0) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    const userInput = input; // Store input before clearing
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);
    setIsStreaming(true);
    setStreamingContent('');
    setDebouncedContent('');
    
    let querySuccessful = false;

    // Add placeholder for assistant response
    const assistantMessageIndex = messages.length + 1; // Track the index
    setMessages((prev) => [...prev, {
      role: 'assistant',
      content: '',
      displayContent: '',
      timestamp: new Date(),
      isStreaming: true,
    }]);

    try {
      if (useDirectMode) {
        // Direct client-side OpenAI streaming for minimal latency
        console.log('Using direct OpenAI streaming...');
        const startTime = performance.now();
        
        // Prepare context from Reddit posts
        const contextText = searchResults.length > 0 
          ? `Context: ${searchResults.slice(0, 20).map(p => 
              `Title: ${p.title || 'Unknown'}\n` +
              `Author: ${p.author || 'Unknown'}\n` +
              `Score: ${p.score || 0}\n` +
              (p.body ? `Content: ${p.body.substring(0, 500)}...\n` : '') +
              '---'
            ).join('\n')}\n\nUser Query: ${userInput}`
          : userInput;

        // Get system prompt
        let systemPrompt = `You are an AI assistant specialized in analyzing Reddit content. 
          You help users understand discussions, trends, sentiment, and key insights from Reddit posts and comments.
          Provide comprehensive analysis including main themes, sentiment, discussions, and patterns.
          Format your responses using markdown for better readability.`;
        
        try {
          const { data } = await axios.get('/api/prompts');
          if (data?.systemPrompt) {
            systemPrompt = data.systemPrompt;
          }
          // If a quick action is selected, append the long quick prompt to the system prompt
          if (selectedQuickAction && data?.quickPrompts?.[selectedQuickAction]) {
            systemPrompt = `${systemPrompt}\n\n${data.quickPrompts[selectedQuickAction]}`;
          }
        } catch (e) {
          // Use default system prompt
        }

        const messages = [
          { role: 'system' as const, content: systemPrompt },
          { role: 'user' as const, content: contextText }
        ];

        let fullContent = '';
        let firstChunk = true;
        
        for await (const chunk of openAIClient.streamChat(messages, model)) {
          if (firstChunk) {
            const ttft = performance.now() - startTime;
            console.log(`Direct mode TTFT: ${ttft.toFixed(0)}ms`);
            firstChunk = false;
          }
          
          fullContent += chunk;
          setStreamingContent(fullContent);
          
          // Update messages with current content
          setMessages((prev) => {
            const newMessages = [...prev];
            newMessages[assistantMessageIndex] = {
              ...newMessages[assistantMessageIndex],
              content: fullContent,
              displayContent: debouncedContent,
              isStreaming: true,
            };
            return newMessages;
          });
        }
        
        // Final update
        setIsStreaming(false);
        setStreamingContent('');
        setDebouncedContent('');
        querySuccessful = true; // Mark query as successful
        
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[assistantMessageIndex] = {
            ...newMessages[assistantMessageIndex],
            content: fullContent,
            displayContent: fullContent,
            isStreaming: false,
          };
          return newMessages;
        });
        
      } else {
      // Create AbortController for cancelling requests
      abortControllerRef.current = new AbortController();
      const requestStart = performance.now();
      
      const response = await fetch(API_ENDPOINTS.aiChat, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify({
          query: userInput,
          posts: searchResults,
          stream: true,
          model,
          quickAction: selectedQuickAction,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';

      if (reader) {
        let firstChunkSeen = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // Decode the chunk and add to buffer
          buffer += decoder.decode(value, { stream: true });
          
          // Process complete lines
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep incomplete line in buffer
          
          for (const line of lines) {
            if (line.trim().startsWith('data: ')) {
              try {
                const jsonStr = line.slice(6).trim();
                if (jsonStr) {
                  const data = JSON.parse(jsonStr);
                  
                  if (data.chunk) {
                    fullContent += data.chunk;
                    setStreamingContent(fullContent);
                    if (!firstChunkSeen) {
                      firstChunkSeen = true;
                      const ttftMs = Math.round(performance.now() - requestStart);
                      // eslint-disable-next-line no-console
                      console.log(`TTFT (client): ${ttftMs} ms`);
                    }
                    
                    // Update messages with current content
                    setMessages((prev) => {
                      const newMessages = [...prev];
                      newMessages[assistantMessageIndex] = {
                        ...newMessages[assistantMessageIndex],
                        content: fullContent,
                        displayContent: debouncedContent,
                        isStreaming: true,
                      };
                      return newMessages;
                    });
                  }
                  
                  if (data.done) {
                    setIsStreaming(false);
                    setStreamingContent('');
                    setDebouncedContent('');
                    querySuccessful = true; // Mark query as successful
                    
                    // Final update with complete content
                    setMessages((prev) => {
                      const newMessages = [...prev];
                      newMessages[assistantMessageIndex] = {
                        ...newMessages[assistantMessageIndex],
                        content: fullContent,
                        displayContent: fullContent,
                        isStreaming: false,
                      };
                      return newMessages;
                    });
                  }
                  
                  if (data.error) {
                    throw new Error(data.error);
                  }
                }
              } catch (e) {
                console.error('Parse error:', e, 'Line:', line);
              }
            }
          }
        }
      }
      } // End of server mode
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Streaming error:', err);
        setError(err.message || 'Failed to communicate with AI');
        // Remove the placeholder message on error
        setMessages((prev) => prev.slice(0, -1));
      }
    } finally {
      setLoading(false);
      setIsStreaming(false);
      setSelectedQuickAction(null);
      
      // Update running cost after successful query
      if (querySuccessful && lastQueryCost > 0) {
        setRunningCost(prev => prev + lastQueryCost);
      }
    }
  };

  const handleQuickAction = async (action: 'themes' | 'patterns' | 'summary') => {
    // Keep UI short prompt; append long prompt to system on send
    const shortPrompts: Record<'themes' | 'patterns' | 'summary', string> = {
      themes: 'Analyze the main themes and topics in these Reddit posts. Include sentiment analysis and community perspectives.',
      patterns: 'Identify patterns, connections, and recurring discussions across these posts. Look for trends and correlations.',
      summary: 'Provide a comprehensive summary of the top posts, highlighting key discussions and important points.',
    };
    setSelectedQuickAction(action);
    setInput(shortPrompts[action]);
    setTimeout(() => {
      const sendButton = document.getElementById('send-button');
      sendButton?.click();
    }, 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      setLoading(false);
      setStreamingContent('');
      setDebouncedContent('');
    }
  };

  return (
    <Box
      sx={{ 
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'background.paper',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2.5,
          backgroundColor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Box>
            <Typography variant="h6" fontWeight={600} color="text.primary">
              AI Assistant
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>
              Model: {model}
              <ContextInfo 
                posts={searchResults} 
                model={model}
                onCostUpdate={setLastQueryCost}
                runningTotal={runningCost}
              />
              {useDirectMode && (
                <Tooltip title="Direct mode bypasses server for minimal latency">
                  <SpeedIcon sx={{ fontSize: 14, ml: 0.5, color: 'success.main' }} />
                </Tooltip>
              )}
            </Typography>
          </Box>
        </Stack>
        {searchResults.length > 0 && (
          <Stack direction="row" spacing={1} alignItems="center">
            <FormControlLabel
              control={
                <Switch
                  checked={useDirectMode}
                  onChange={(e) => setUseDirectMode(e.target.checked)}
                  color="success"
                  size="small"
                />
              }
              label={
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <SpeedIcon sx={{ fontSize: 16 }} />
                  <Typography variant="caption">Direct Mode</Typography>
                </Stack>
              }
              sx={{ mr: 2 }}
            />
            <Select
              size="small"
              value={model}
              onChange={(e) => setModel(e.target.value as string)}
              sx={{ minWidth: 220 }}
              disabled={loading || isStreaming}
            >
              <MenuItem value="gpt-4.1-2025-04-14">gpt-4.1-2025-04-14</MenuItem>
              <MenuItem value="gpt-5-2025-08-07">gpt-5-2025-08-07</MenuItem>
              <MenuItem value="gpt-5-mini-2025-08-07">gpt-5-mini-2025-08-07</MenuItem>
              <MenuItem value="gpt-5-nano-2025-08-07">gpt-5-nano-2025-08-07</MenuItem>
            </Select>
            <Tooltip title="Analyze Themes">
              <IconButton
                size="small"
                sx={{ color: 'primary.main' }}
                onClick={() => handleQuickAction('themes')}
                disabled={loading}
              >
                <InsightsIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Find Patterns">
              <IconButton
                size="small"
                sx={{ color: 'primary.main' }}
                onClick={() => handleQuickAction('patterns')}
                disabled={loading}
              >
                <PsychologyIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Summarize">
              <IconButton
                size="small"
                sx={{ color: 'primary.main' }}
                onClick={() => handleQuickAction('summary')}
                disabled={loading}
              >
                <SummarizeIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
      </Box>

      {/* Messages Container */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          p: 2,
          backgroundColor: '#ffffff',
          '&::-webkit-scrollbar': {
            width: '8px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: '#f5f5f5',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#bdbdbd',
            borderRadius: '4px',
          },
        }}
      >
        {messages.map((message, index) => (
          <Fade in={true} key={index}>
            <Box
              sx={{
                mb: 3,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
              }}
            >
              <Avatar
                sx={{
                  bgcolor: message.role === 'user' ? 'primary.main' : 'secondary.main',
                  width: 32,
                  height: 32,
                }}
              >
                {message.role === 'user' ? <PersonIcon /> : <SmartToyIcon />}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                  <Typography variant="subtitle2" fontWeight="bold" color="text.secondary">
                    {message.role === 'user' ? 'You' : 'AI Assistant'}
                  </Typography>
                  <Typography variant="caption" color="text.disabled">
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                  {message.role === 'assistant' && !message.isStreaming && (
                    <IconButton
                      size="small"
                      onClick={() => handleCopy(message.content)}
                      sx={{ ml: 'auto' }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    backgroundColor: message.role === 'user' ? 'background.paper' : 'background.default',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1,
                  }}
                >
                  {message.role === 'assistant' ? (
                    <Box 
                      className="markdown-content"
                      sx={{
                        '& > *:first-of-type': {
                          mt: 0,
                        },
                        '& > *:last-child': {
                          mb: 0,
                        },
                        '& h1, & h2, & h3, & h4, & h5, & h6': {
                          transition: 'none !important',
                        },
                      }}
                    >
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        skipHtml={false}
                        components={{
                        // Get custom renderers for post references
                        ...(() => {
                          const customRenderers = createCustomRenderers(searchResults);
                          // Merge with specific formatting, keeping post reference processing
                          return {
                            // Use custom p renderer with post references
                            p: customRenderers.p,
                            // Use custom li renderer with post references  
                            li: customRenderers.li,
                            // Use custom strong renderer with post references
                            strong: customRenderers.strong,
                            // Use custom em renderer with post references
                            em: customRenderers.em,
                            // Use custom h1 renderer with post references and additional styling
                            h1: ({ children, ...props }: any) => {
                              const processedChildren = customRenderers.h1({ children, ...props }).props.children;
                              return (
                                <Typography 
                                  variant="h4" 
                                  gutterBottom
                                  sx={{
                                    fontWeight: 700,
                                    fontSize: '2rem',
                                    mt: 2,
                                    mb: 1.5,
                                    pb: 0.5,
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                  }}
                                >
                                  {processedChildren}
                                </Typography>
                              );
                            },
                            // Use custom h2 renderer with post references and additional styling
                            h2: ({ children, ...props }: any) => {
                              const processedChildren = customRenderers.h2({ children, ...props }).props.children;
                              return (
                                <Typography 
                                  variant="h5" 
                                  gutterBottom
                                  sx={{
                                    fontWeight: 600,
                                    fontSize: '1.5rem',
                                    mt: 1.5,
                                    mb: 1,
                                    pb: 0.5,
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                  }}
                                >
                                  {processedChildren}
                                </Typography>
                              );
                            },
                            // Use custom h3 renderer with post references and additional styling
                            h3: ({ children, ...props }: any) => {
                              const processedChildren = customRenderers.h3({ children, ...props }).props.children;
                              return (
                                <Typography 
                                  variant="h6" 
                                  gutterBottom
                                  sx={{
                                    fontWeight: 600,
                                    fontSize: '1.25rem',
                                    mt: 1,
                                    mb: 0.75,
                                  }}
                                >
                                  {processedChildren}
                                </Typography>
                              );
                            },
                            code({ node, inline, className, children, ...props }: any) {
                              const match = /language-(\w+)/.exec(className || '');
                              if (!inline && match) {
                                return (
                                  <Box sx={{ position: 'relative', my: 2 }}>
                                    <SyntaxHighlighter
                                      style={tomorrow}
                                      language={match[1]}
                                      PreTag="div"
                                      {...props}
                                    >
                                      {String(children).replace(/\n$/, '')}
                                    </SyntaxHighlighter>
                                    <IconButton
                                      size="small"
                                      sx={{
                                        position: 'absolute',
                                        top: 8,
                                        right: 8,
                                        bgcolor: 'rgba(255,255,255,0.9)',
                                        border: '1px solid #e0e0e0',
                                      }}
                                      onClick={() => handleCopy(String(children))}
                                    >
                                      <ContentCopyIcon fontSize="small" />
                                    </IconButton>
                                  </Box>
                                );
                              }
                              return (
                                <code
                                  className={className}
                                  style={{
                                    backgroundColor: '#f6f8fa',
                                    color: '#24292e',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    fontSize: '0.9em',
                                    border: '1px solid #e1e4e8',
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                  }}
                                  {...props}
                                >
                                  {children}
                                </code>
                              );
                            },
                            a: ({ href, children }: any) => (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#1976d2', textDecoration: 'underline' }}
                              >
                                {children}
                              </a>
                            ),
                            ul: ({ children }) => (
                              <Box 
                                component="ul" 
                                sx={{ 
                                  pl: 3,
                                  my: 1,
                                  listStyleType: 'disc',
                                  '& li': {
                                    mb: 0.5,
                                    lineHeight: 1.6,
                                  }
                                }}
                              >
                                {children}
                              </Box>
                            ),
                            ol: ({ children }) => (
                              <Box 
                                component="ol" 
                                sx={{ 
                                  pl: 3,
                                  my: 1,
                                  listStyleType: 'decimal',
                                  '& li': {
                                    mb: 0.5,
                                    lineHeight: 1.6,
                                  }
                                }}
                              >
                                {children}
                              </Box>
                            ),
                          };
                        })(),
                        blockquote: ({ children }) => (
                          <Box
                            sx={{
                              borderLeft: '4px solid',
                              borderLeftColor: 'primary.main',
                              pl: 2,
                              ml: 0,
                              my: 2,
                              color: 'text.secondary',
                              backgroundColor: 'rgba(25, 118, 210, 0.04)',
                              borderRadius: 1,
                            }}
                          >
                            {children}
                          </Box>
                        ),
                        hr: () => (
                          <Box component="hr" sx={{ border: 'none', borderTop: '1px solid', borderColor: 'divider', my: 2 }} />
                        ),
                        img: ({ src, alt }: any) => (
                          <img src={src} alt={alt} style={{ maxWidth: '100%', borderRadius: 4 }} />
                        ),
                        table: ({ children }) => (
                          <Box sx={{ overflowX: 'auto', my: 2 }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                              {children}
                            </table>
                          </Box>
                        ),
                        th: ({ children }) => (
                          <th
                            style={{
                              border: '1px solid #e0e0e0',
                              padding: '8px',
                              backgroundColor: '#f5f5f5',
                              textAlign: 'left',
                            }}
                          >
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td
                            style={{
                              border: '1px solid #e0e0e0',
                              padding: '8px',
                            }}
                          >
                            {children}
                          </td>
                        ),
                      }}
                      >
                        {message.isStreaming && debouncedContent ? debouncedContent : message.content}
                      </ReactMarkdown>
                    </Box>
                  ) : (
                    <Typography>{message.content}</Typography>
                  )}
                  {message.isStreaming && (
                    <Box sx={{ display: 'inline-block', ml: 1 }}>
                      <CircularProgress size={16} />
                    </Box>
                  )}
                </Paper>
              </Box>
            </Box>
          </Fade>
        ))}
        {loading && messages[messages.length - 1]?.role !== 'assistant' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
              <SmartToyIcon sx={{ color: 'white' }} />
            </Avatar>
            <Stack direction="row" spacing={1} alignItems="center">
              <CircularProgress size={20} />
              <Typography variant="body2" color="text.secondary">
                AI is thinking...
              </Typography>
            </Stack>
          </Box>
        )}
        <div ref={messagesEndRef} />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mx: 2, mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Input Area */}
      <Box
        sx={{
          p: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        {searchResults.length === 0 ? (
          <Alert 
            severity="info" 
            icon={<AutoAwesomeIcon />}
            sx={{ 
              backgroundColor: 'rgba(102, 126, 234, 0.1)',
              border: '1px solid #667eea',
            }}
          >
            Search for Reddit posts to enable AI-powered analysis
          </Alert>
        ) : (
          <Stack direction="row" spacing={2} alignItems="flex-end">
            <TextField
              ref={textAreaRef}
              fullWidth
              multiline
              maxRows={4}
              placeholder="Ask me anything about the Reddit posts..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: 'background.default',
                },
              }}
            />
            {isStreaming ? (
              <Button
                variant="contained"
                onClick={stopStreaming}
                color="error"
                sx={{ minWidth: 80 }}
              >
                Stop
              </Button>
            ) : (
              <IconButton
                id="send-button"
                onClick={handleSend}
                disabled={loading || !input.trim()}
                color="primary"
                sx={{
                  bgcolor: 'primary.main',
                  color: 'white',
                  '&:hover': {
                    bgcolor: 'primary.dark',
                  },
                }}
              >
                <SendIcon />
              </IconButton>
            )}
          </Stack>
        )}
      </Box>
    </Box>
  );
};

export default AIChatbot;