// API configuration
// In development, try to read the port from the backend, fallback to default
const getApiUrl = () => {
  // In production, use relative URLs (same origin)
  if (process.env.NODE_ENV === 'production') {
    return '';
  }
  
  // In development, use the configured port or default
  const port = process.env.REACT_APP_API_PORT || '5001';
  return `http://localhost:${port}`;
};

export const API_BASE_URL = getApiUrl();

export const API_ENDPOINTS = {
  search: `${API_BASE_URL}/api/search`,
  subreddit: `${API_BASE_URL}/api/subreddit`,
  user: `${API_BASE_URL}/api/user`,
  post: `${API_BASE_URL}/api/post`,
  aiChat: `${API_BASE_URL}/api/ai/chat`,
  aiAnalyze: `${API_BASE_URL}/api/ai/analyze`,
  aiEstimateTokens: `${API_BASE_URL}/api/ai/estimate-tokens`,
  prompts: `${API_BASE_URL}/api/prompts`,
};