import React, { useState } from 'react';
import {
  Tooltip,
  Paper,
  Typography,
  Box,
  Link,
  Chip,
  styled,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import CommentIcon from '@mui/icons-material/Comment';

// Styled components for the post reference circle
const PostCircle = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '22px',
  height: '22px',
  padding: '0 6px',
  borderRadius: 9999,
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  fontSize: '12px',
  fontWeight: 700,
  cursor: 'pointer',
  margin: '0 4px',
  transition: 'all 0.2s ease',
  verticalAlign: 'middle',
  lineHeight: 1,
  boxShadow: theme.shadows[2],
  border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)'}`,
  userSelect: 'none',
  '&:hover': {
    backgroundColor: theme.palette.primary.dark,
    transform: 'translateY(-1px)',
    boxShadow: theme.shadows[4],
  },
}));

const TooltipContent = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  maxWidth: 480,
  maxHeight: '60vh',
  overflowY: 'auto',
  backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#ffffff',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: 8,
  boxShadow: theme.shadows[6],
  wordBreak: 'break-word',
  overflowWrap: 'anywhere',
}));

interface PostData {
  number: number;
  title?: string;
  author?: string;
  subreddit?: string;
  score?: number;
  num_comments?: number;
  comments_count?: number;
  body?: string;
  selftext?: string;
  permalink?: string;
  created?: number;
  created_utc?: number;
}

interface PostReferenceTooltipProps {
  postNumber: number;
  posts: PostData[];
}

export const PostReferenceTooltip: React.FC<PostReferenceTooltipProps> = ({
  postNumber,
  posts,
}) => {
  const [open, setOpen] = useState(false);
  
  // Find the post data (posts array is 0-indexed, but post numbers start at 1)
  const post = posts[postNumber - 1];
  
  if (!post) {
    // If post not found, just show the number without tooltip
    return <PostCircle>{postNumber}</PostCircle>;
  }
  
  // Format the creation date
  const formatDate = (timestamp?: number) => {
    if (!timestamp) return 'Unknown date';
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };
  
  // Get post content preview
  const getContentPreview = () => {
    const content = post.body || post.selftext || '';
    if (!content) return 'No content available';
    return content.length > 200 ? content.substring(0, 200) + '...' : content;
  };
  
  // Build Reddit URL
  const getRedditUrl = () => {
    if (post.permalink) {
      return post.permalink.startsWith('http') 
        ? post.permalink 
        : `https://reddit.com${post.permalink}`;
    }
    return null;
  };
  
  const redditUrl = getRedditUrl();
  const commentCount = post.num_comments || post.comments_count || 0;
  
  const tooltipContent = (
    <TooltipContent elevation={3}>
      <Typography
        variant="subtitle1"
        fontWeight="bold"
        gutterBottom
        sx={{
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {post.title || 'Untitled Post'}
      </Typography>
      
      <Box display="flex" gap={1} mb={1} flexWrap="wrap">
        <Chip 
          label={`r/${post.subreddit || 'unknown'}`} 
          size="small" 
          color="primary" 
          variant="outlined"
        />
        {post.author && (
          <Chip 
            label={`u/${post.author}`} 
            size="small" 
            variant="outlined"
          />
        )}
      </Box>
      
      <Box display="flex" gap={2} mb={1}>
        <Box display="flex" alignItems="center" gap={0.5}>
          <ThumbUpIcon fontSize="small" color="action" />
          <Typography variant="caption">{post.score || 0}</Typography>
        </Box>
        <Box display="flex" alignItems="center" gap={0.5}>
          <CommentIcon fontSize="small" color="action" />
          <Typography variant="caption">{commentCount}</Typography>
        </Box>
      </Box>
      
      <Typography variant="caption" color="text.secondary" display="block" mb={1}>
        {formatDate(post.created || post.created_utc)}
      </Typography>
      
      <Typography variant="body2" paragraph sx={{ whiteSpace: 'pre-wrap' }}>
        {getContentPreview()}
      </Typography>
      
      {redditUrl && (
        <Link
          href={redditUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 0.5,
            fontSize: '0.875rem',
            wordBreak: 'break-word',
          }}
        >
          View on Reddit <OpenInNewIcon fontSize="small" />
        </Link>
      )}
    </TooltipContent>
  );
  
  const handleClick = () => {
    if (redditUrl) {
      window.open(redditUrl, '_blank', 'noopener,noreferrer');
    }
  };
  
  return (
    <Tooltip
      title={tooltipContent}
      placement="top"
      arrow
      slotProps={{
        tooltip: {
          sx: {
            p: 0,
            bgcolor: 'transparent',
            borderRadius: 2,
            boxShadow: 'none',
            maxWidth: 520,
          },
        },
        arrow: {
          sx: {
            color: (theme) => (theme.palette.mode === 'dark' ? '#1a1a1a' : '#ffffff'),
          },
        },
      }}
      PopperProps={{
        modifiers: [
          { name: 'flip', enabled: true },
          { name: 'preventOverflow', enabled: true, options: { boundary: 'viewport', padding: 8 } },
        ],
      }}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      enterDelay={200}
      leaveDelay={200}
    >
      <PostCircle onClick={handleClick}>
        {postNumber}
      </PostCircle>
    </Tooltip>
  );
};

// Helper function to parse markdown and replace post references with tooltip components
export const parsePostReferences = (
  content: string,
  posts: PostData[]
): (string | React.ReactElement)[] => {
  // Debug logging
  if (content.match(/\bPost\s+\d+/i)) {
    console.log('[PostReferenceTooltip] Found potential post reference in:', content.substring(0, 100));
    console.log('[PostReferenceTooltip] Posts available:', posts.length);
  }
  
  const parts: (string | React.ReactElement)[] = [];
  
  // More flexible regex patterns to match various formats:
  // - (Post 1)
  // - (Post 1, Post 2)
  // - (Post 1, 2, 3)
  // - Post 1
  // - Posts 1-3
  const patterns = [
    // Matches: (Post 1, Post 2, Post 3) or (Post 1, 2, 3)
    /\(Post(?:s)?\s+(\d+(?:\s*[,，]\s*(?:Post\s+)?\d+)*)\)/gi,
    // Matches: Post 1 or Posts 1 (without parentheses)
    /\bPost(?:s)?\s+(\d+)\b/gi,
    // Matches: Posts 1-3 or Post 1-3
    /\bPost(?:s)?\s+(\d+)\s*-\s*(\d+)\b/gi,
  ];
  
  let processedContent = content;
  let allMatches: Array<{match: string, numbers: number[], index: number}> = [];
  
  // Find all matches with their positions
  patterns.forEach(regex => {
    let match;
    while ((match = regex.exec(content)) !== null) {
      if (match[0].includes('-') && match[2]) {
        // Handle range format (e.g., Posts 1-3)
        const start = parseInt(match[1], 10);
        const end = parseInt(match[2], 10);
        const numbers: number[] = [];
        for (let i = start; i <= end && i <= start + 10; i++) { // Limit range to 10 posts
          numbers.push(i);
        }
        allMatches.push({
          match: match[0],
          numbers,
          index: match.index
        });
      } else {
        // Handle comma-separated format
        const numberStr = match[1];
        const numbers = numberStr
          .split(/[,，]/)
          .map(s => s.replace(/Post\s+/gi, '').trim())
          .filter(s => /^\d+$/.test(s))
          .map(s => parseInt(s, 10));
        
        allMatches.push({
          match: match[0],
          numbers,
          index: match.index
        });
      }
    }
  });
  
  // Sort matches by index (position in string)
  allMatches.sort((a, b) => a.index - b.index);
  
  // Remove duplicates (overlapping matches)
  const filteredMatches: typeof allMatches = [];
  let lastEndIndex = -1;
  
  allMatches.forEach(m => {
    if (m.index >= lastEndIndex) {
      filteredMatches.push(m);
      lastEndIndex = m.index + m.match.length;
    }
  });
  
  // Build the result with text and components
  let lastIndex = 0;
  let keyIndex = 0;
  
  filteredMatches.forEach(matchInfo => {
    // Add text before the match
    if (matchInfo.index > lastIndex) {
      parts.push(content.substring(lastIndex, matchInfo.index));
    }
    
    // Add tooltip components for each post number
    matchInfo.numbers.forEach((postNumber, idx) => {
      if (idx > 0) {
        parts.push(', '); // Add separator between multiple references
      }
      
      console.log('[PostReferenceTooltip] Creating tooltip for Post', postNumber);
      parts.push(
        <PostReferenceTooltip
          key={`post-ref-${keyIndex++}`}
          postNumber={postNumber}
          posts={posts}
        />
      );
    });
    
    lastIndex = matchInfo.index + matchInfo.match.length;
  });
  
  // Add remaining text
  if (lastIndex < content.length) {
    parts.push(content.substring(lastIndex));
  }
  
  if (filteredMatches.length > 0) {
    console.log('[PostReferenceTooltip] Created tooltips for', filteredMatches.length, 'references');
  }
  
  return parts.length > 0 ? parts : [content];
};

// Helper function to process any children and replace (Post n) references
const processTextContent = (children: any, posts: PostData[]): any => {
  const processChildren = (child: any): any => {
    if (typeof child === 'string') {
      return parsePostReferences(child, posts);
    }
    if (Array.isArray(child)) {
      return child.map(processChildren).flat();
    }
    if (React.isValidElement(child)) {
      const childProps = child.props as any;
      if (childProps?.children) {
        return React.cloneElement(child as React.ReactElement<any>, {
          ...childProps,
          children: processChildren(childProps.children),
        });
      }
    }
    return child;
  };
  
  return React.Children.map(children, processChildren)?.flat() || children;
};

// Custom ReactMarkdown component renderers for all text-containing elements
export const createCustomRenderers = (posts: PostData[]) => {
  console.log('[createCustomRenderers] Creating renderers with', posts.length, 'posts');
  
  return {
  p: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <Typography component="p" {...props}>{processedChildren}</Typography>;
  },
  li: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <li {...props}>{processedChildren}</li>;
  },
  strong: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <strong {...props}>{processedChildren}</strong>;
  },
  em: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <em {...props}>{processedChildren}</em>;
  },
  h1: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <h1 {...props}>{processedChildren}</h1>;
  },
  h2: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <h2 {...props}>{processedChildren}</h2>;
  },
  h3: ({ children, ...props }: any) => {
    const processedChildren = processTextContent(children, posts);
    return <h3 {...props}>{processedChildren}</h3>;
  },
  // Handle plain text nodes
  text: ({ children, ...props }: any) => {
    if (typeof children === 'string') {
      const parts = parsePostReferences(children, posts);
      if (parts.length === 1 && typeof parts[0] === 'string') {
        return children;
      }
      return <>{parts}</>;
    }
    return children;
  },
  };
};

export default PostReferenceTooltip;