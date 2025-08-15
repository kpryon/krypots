import React, { useState, useEffect } from 'react';
import { Tooltip, Box, Typography, CircularProgress } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { API_ENDPOINTS } from '../config/api';

interface ContextInfoProps {
  posts: any[];
  model: string;
  onCostUpdate?: (cost: number) => void;
  runningTotal?: number;
}

export const ContextInfo: React.FC<ContextInfoProps> = ({ posts, model, onCostUpdate, runningTotal = 0 }) => {
  const [tokenInfo, setTokenInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (posts.length > 0) {
      estimateTokens();
    }
  }, [posts.length, model]);

  const estimateTokens = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.aiEstimateTokens, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: 'Sample query',  // Just for estimation
          posts,
          model,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setTokenInfo(data);
        
        // Notify parent of the estimated cost for this query
        if (onCostUpdate && data.costs) {
          onCostUpdate(parseFloat(data.costs.totalCost));
        }
      }
    } catch (err) {
      console.error('Failed to estimate tokens:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'inline-flex', alignItems: 'center', ml: 1 }}>
        <CircularProgress size={12} />
      </Box>
    );
  }

  if (!tokenInfo) {
    return null;
  }

  const isHighUsage = parseFloat(tokenInfo.contextCheck.usage) > 60;
  const isOverLimit = !tokenInfo.contextCheck.fits;

  const estimatedCost = tokenInfo?.costs?.totalCost || '0.0000';
  const displayCost = parseFloat(estimatedCost) < 0.01 ? '<$0.01' : `$${estimatedCost}`;
  const displayRunningTotal = runningTotal < 0.01 ? '<$0.01' : `$${runningTotal.toFixed(4)}`;

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', ml: 1 }}>
      <Typography 
        variant="caption" 
        color={isOverLimit ? 'error' : isHighUsage ? 'warning.main' : 'text.secondary'}
      >
        • {posts.length} posts • Est: {displayCost} {runningTotal > 0 && `• Total: ${displayRunningTotal}`}
      </Typography>
      <Tooltip
        title={
          <Box sx={{ p: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
              Context Information
            </Typography>
            
            <Box sx={{ mb: 1 }}>
              <Typography variant="caption">
                <strong>Tokens:</strong> {tokenInfo.tokens.formatted.totalInput} / {tokenInfo.contextCheck.limit.toLocaleString()}
              </Typography>
            </Box>
            
            <Box sx={{ mb: 1 }}>
              <Typography variant="caption">
                <strong>Usage:</strong> {tokenInfo.contextCheck.usage}%
              </Typography>
            </Box>
            
            <Box sx={{ mb: 1 }}>
              <Typography variant="caption">
                <strong>Est. Cost:</strong> ${tokenInfo.costs.totalCost} (cached: ${tokenInfo.costs.totalCostWithCache})
              </Typography>
            </Box>
            
            {runningTotal > 0 && (
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption">
                  <strong>Session Total:</strong> ${runningTotal.toFixed(4)}
                </Typography>
              </Box>
            )}
            
            <Box sx={{ mb: 1 }}>
              <Typography variant="caption" display="block">
                <strong>Breakdown:</strong>
              </Typography>
              <Typography variant="caption" display="block" sx={{ ml: 1 }}>
                • System: {tokenInfo.tokens.formatted.system}
              </Typography>
              <Typography variant="caption" display="block" sx={{ ml: 1 }}>
                • Context: {tokenInfo.tokens.formatted.user}
              </Typography>
              <Typography variant="caption" display="block" sx={{ ml: 1 }}>
                • Output: ~{tokenInfo.tokens.formatted.estimatedOutput}
              </Typography>
            </Box>
            
            {tokenInfo.contextCheck.recommendation && (
              <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                  💡 {tokenInfo.contextCheck.recommendation}
                </Typography>
              </Box>
            )}
          </Box>
        }
        placement="bottom-start"
        arrow
      >
        <InfoOutlinedIcon 
          sx={{ 
            fontSize: 14, 
            ml: 0.5, 
            cursor: 'help',
            color: isOverLimit ? 'error.main' : isHighUsage ? 'warning.main' : 'text.secondary'
          }} 
        />
      </Tooltip>
    </Box>
  );
};