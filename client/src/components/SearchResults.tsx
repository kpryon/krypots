import React from 'react';
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Box,
  Chip,
  Stack,
  CardActionArea,
  Avatar,
} from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import CommentIcon from '@mui/icons-material/Comment';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ImageIcon from '@mui/icons-material/Image';

interface SearchResultsProps {
  results: any[];
  onPostClick: (post: any) => void;
}

const SearchResults: React.FC<SearchResultsProps> = ({ results, onPostClick }) => {
  // Helper to format the date
  const formatDate = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffHours < 168) { // Less than a week
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  // Helper to check if thumbnail is valid
  const isValidThumbnail = (thumbnail?: string) => {
    return thumbnail && 
           thumbnail !== 'self' && 
           thumbnail !== 'default' && 
           thumbnail !== 'nsfw' &&
           thumbnail !== 'spoiler' &&
           thumbnail.startsWith('http');
  };

  return (
    <Box>
      <Stack spacing={2}>
        {results.map((post, index) => (
          <Card key={index} elevation={2}>
            <CardActionArea onClick={() => onPostClick(post)}>
              <Box sx={{ display: 'flex' }}>
                {/* Thumbnail on the left */}
                {isValidThumbnail(post.thumbnail) && (
                  <CardMedia
                    component="img"
                    sx={{ 
                      width: 140, 
                      height: 140,
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                    image={post.thumbnail}
                    alt={post.title}
                    onError={(e: any) => {
                      e.target.style.display = 'none';
                    }}
                  />
                )}
                {/* If no thumbnail but has image indicator */}
                {!isValidThumbnail(post.thumbnail) && post.url?.match(/\.(jpg|jpeg|png|gif|webp)$/i) && (
                  <Box
                    sx={{
                      width: 140,
                      height: 140,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'action.hover',
                      flexShrink: 0,
                    }}
                  >
                    <ImageIcon sx={{ fontSize: 48, color: 'action.active' }} />
                  </Box>
                )}
                
                {/* Content on the right */}
                <CardContent sx={{ flex: 1, '&:last-child': { pb: 2 } }}>
                  {/* Post number badge */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                    <Chip
                      label={`#${index + 1}`}
                      size="small"
                      color="primary"
                      sx={{ 
                        height: 24,
                        minWidth: 40,
                        '& .MuiChip-label': { px: 1 }
                      }}
                    />
                    <Typography variant="h6" sx={{ flex: 1, lineHeight: 1.3 }} color="primary">
                      {post.title}
                    </Typography>
                  </Box>
                  
                  {/* Author and date */}
                  <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                    {post.author && (
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          u/{post.author}
                        </Typography>
                      </Stack>
                    )}
                    {post.created_utc && (
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <CalendarTodayIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(post.created_utc)}
                        </Typography>
                      </Stack>
                    )}
                  </Stack>
                  
                  {/* Description/Body */}
                  {(post.description || post.body) && (
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      paragraph
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: isValidThumbnail(post.thumbnail) ? 2 : 3,
                        WebkitBoxOrient: 'vertical',
                        mb: 1.5,
                      }}
                    >
                      {post.description || post.body}
                    </Typography>
                  )}
                  
                  {/* Metadata chips */}
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    {post.subreddit && (
                      <Chip
                        label={`r/${post.subreddit}`}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    )}
                    {typeof post.score === 'number' && (
                      <Chip
                        icon={<ThumbUpIcon />}
                        label={post.score.toLocaleString()}
                        size="small"
                        variant="outlined"
                        color={post.score > 100 ? 'success' : 'default'}
                      />
                    )}
                    {typeof post.num_comments === 'number' && (
                      <Chip
                        icon={<CommentIcon />}
                        label={`${post.num_comments} comments`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                    <Chip
                      icon={<LinkIcon />}
                      label="View"
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </Stack>
                </CardContent>
              </Box>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </Box>
  );
};

export default SearchResults;