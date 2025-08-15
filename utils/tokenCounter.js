/**
 * Token counting utilities for estimating API costs
 * Using OpenAI's tokenization approximation (1 token ≈ 4 characters)
 * For Claude models, 1 token ≈ 3.5 characters on average
 */

/**
 * Estimate token count for a given text
 * @param {string} text - The text to count tokens for
 * @param {string} model - The model being used (gpt-4, claude-3, etc)
 * @returns {number} Estimated token count
 */
function estimateTokens(text, model = 'gpt-4') {
  if (!text) return 0;
  
  // Different models have different tokenization
  // These are rough estimates - actual token counts may vary
  const charsPerToken = model.toLowerCase().includes('claude') ? 3.5 : 4;
  
  // Account for special tokens and formatting
  const formattedText = JSON.stringify(text);
  return Math.ceil(formattedText.length / charsPerToken);
}

/**
 * Calculate API costs based on token usage
 * Prices as of 2024 (adjust as needed)
 * @param {number} inputTokens - Number of input tokens
 * @param {number} outputTokens - Number of output tokens (estimated)
 * @param {string} model - The model being used
 * @returns {object} Cost breakdown
 */
function calculateCost(inputTokens, outputTokens = 0, model = 'gpt-4o') {
  // Pricing per 1M tokens (adjust these based on actual pricing)
  const pricing = {
    'gpt-4o': {
      input: 5.00,    // $5 per 1M input tokens
      output: 15.00,   // $15 per 1M output tokens
      cached: 2.50     // $2.50 per 1M cached input tokens
    },
    'gpt-4o-mini': {
      input: 0.15,     // $0.15 per 1M input tokens
      output: 0.60,    // $0.60 per 1M output tokens
      cached: 0.075    // $0.075 per 1M cached input tokens
    },
    'claude-3-opus': {
      input: 15.00,    // $15 per 1M input tokens
      output: 75.00,   // $75 per 1M output tokens
      cached: 7.50     // $7.50 per 1M cached input tokens
    },
    'claude-3-sonnet': {
      input: 3.00,     // $3 per 1M input tokens
      output: 15.00,   // $15 per 1M output tokens
      cached: 1.50     // $1.50 per 1M cached input tokens
    },
    'claude-3-haiku': {
      input: 0.25,     // $0.25 per 1M input tokens
      output: 1.25,    // $1.25 per 1M output tokens
      cached: 0.125    // $0.125 per 1M cached input tokens
    },
    'us.anthropic.claude-opus-4-1': {
      input: 2.00,     // $2 per 1M input tokens (your 4.1 model)
      output: 8.00,    // $8 per 1M output tokens
      cached: 0.50     // $0.50 per 1M cached input tokens
    }
  };
  
  // Default to GPT-4 pricing if model not found
  const modelPricing = pricing[model] || pricing['gpt-4o'];
  
  // Calculate costs (convert from per million to actual cost)
  const inputCost = (inputTokens / 1000000) * modelPricing.input;
  const cachedCost = (inputTokens / 1000000) * modelPricing.cached;
  const outputCost = (outputTokens / 1000000) * modelPricing.output;
  
  return {
    inputTokens,
    outputTokens,
    inputCost: inputCost.toFixed(4),
    cachedCost: cachedCost.toFixed(4),
    outputCost: outputCost.toFixed(4),
    totalCost: (inputCost + outputCost).toFixed(4),
    totalCostWithCache: (cachedCost + outputCost).toFixed(4),
    model,
    breakdown: {
      input: `$${inputCost.toFixed(4)} (${inputTokens.toLocaleString()} tokens @ $${modelPricing.input}/M)`,
      cached: `$${cachedCost.toFixed(4)} (${inputTokens.toLocaleString()} tokens @ $${modelPricing.cached}/M)`,
      output: `$${outputCost.toFixed(4)} (${outputTokens.toLocaleString()} tokens @ $${modelPricing.output}/M)`
    }
  };
}

/**
 * Format context size for display
 * @param {number} tokens - Number of tokens
 * @returns {string} Formatted string
 */
function formatTokenCount(tokens) {
  if (tokens < 1000) {
    return `${tokens} tokens`;
  } else if (tokens < 1000000) {
    return `${(tokens / 1000).toFixed(1)}K tokens`;
  } else {
    return `${(tokens / 1000000).toFixed(2)}M tokens`;
  }
}

/**
 * Check if context fits within model limits
 * @param {number} tokens - Number of tokens
 * @param {string} model - The model being used
 * @returns {object} Status and recommendations
 */
function checkContextLimit(tokens, model = 'gpt-4o') {
  const limits = {
    'gpt-4o': 128000,
    'gpt-4o-mini': 128000,
    'gpt-4-turbo': 128000,
    'gpt-3.5-turbo': 16384,
    'claude-3-opus': 200000,
    'claude-3-sonnet': 200000,
    'claude-3-haiku': 200000,
    'us.anthropic.claude-opus-4-1': 1000000  // 1M tokens for your model
  };
  
  const limit = limits[model] || 128000;
  const usage = (tokens / limit) * 100;
  
  return {
    fits: tokens <= limit,
    usage: usage.toFixed(1),
    tokens,
    limit,
    remaining: limit - tokens,
    recommendation: usage > 80 ? 
      'Consider reducing the number of posts or using a model with larger context' :
      usage > 60 ? 
      'Context is getting large, consider being more selective with posts' :
      'Context size is within comfortable limits'
  };
}

module.exports = {
  estimateTokens,
  calculateCost,
  formatTokenCount,
  checkContextLimit
};