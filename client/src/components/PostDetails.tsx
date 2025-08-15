import React from 'react';
import {
  Paper,
  Typography,
  Box,
  Divider,
  Card,
  CardContent,
  Stack,
  Chip,
} from '@mui/material';
import CommentIcon from '@mui/icons-material/Comment';
import ReactMarkdown from 'react-markdown';

interface PostDetailsProps {
  post: any;
  onBack: () => void;
}

interface CommentProps {
  comment: any;
  depth: number;
}

const Comment: React.FC<CommentProps> = ({ comment, depth }) => {
  return (
    <Card 
      elevation={1} 
      sx={{ 
        ml: depth * 2, 
        mb: 1,
        borderLeft: depth > 0 ? '2px solid #ff4500' : 'none',
      }}
    >
      <CardContent>
        <Stack direction="row" spacing={1} alignItems="center" mb={1}>
          <Typography variant="caption" color="primary">
            {comment.author || 'Anonymous'}
          </Typography>
          {comment.score && (
            <Chip label={`${comment.score} points`} size="small" />
          )}
        </Stack>
        <Typography variant="body2" component="div">
          <ReactMarkdown>{comment.body || ''}</ReactMarkdown>
        </Typography>
        {comment.replies && comment.replies.length > 0 && (
          <Box mt={2}>
            {comment.replies.map((reply: any, index: number) => (
              <Comment key={index} comment={reply} depth={depth + 1} />
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

const PostDetails: React.FC<PostDetailsProps> = ({ post, onBack }) => {
  return (
    <Box>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          {post.title}
        </Typography>
        
        {post.body && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body1" component="div">
              <ReactMarkdown>{post.body}</ReactMarkdown>
            </Typography>
          </>
        )}
      </Paper>

      {post.comments && post.comments.length > 0 && (
        <Paper elevation={2} sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={2}>
            <CommentIcon />
            <Typography variant="h5">
              Comments ({post.comments.length})
            </Typography>
          </Stack>
          
          <Divider sx={{ mb: 2 }} />
          
          {post.comments.map((comment: any, index: number) => (
            <Comment key={index} comment={comment} depth={0} />
          ))}
        </Paper>
      )}
    </Box>
  );
};

export default PostDetails;