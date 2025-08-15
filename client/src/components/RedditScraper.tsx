import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Stack,
  Grid,
  IconButton,
  Collapse,
  Divider,
  Slide,
  Chip,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ChatIcon from '@mui/icons-material/Chat';
import MinimizeIcon from '@mui/icons-material/Minimize';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SettingsIcon from '@mui/icons-material/Settings';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import axios from 'axios';
import SearchResults from './SearchResults';
import PostDetails from './PostDetails';
import AIChatbot from './AIChatbot';
import { API_ENDPOINTS } from '../config/api';

const RedditScraper: React.FC = () => {
  const [searchType, setSearchType] = useState<'search' | 'subreddit' | 'user'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [subreddit, setSubreddit] = useState('');
  const [username, setUsername] = useState('');
  const [limit, setLimit] = useState(25);
  const [sort, setSort] = useState('relevance');
  const [timeFilter, setTimeFilter] = useState('week');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [postDetails, setPostDetails] = useState<any>(null);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  // Advanced settings
  const [minScore, setMinScore] = useState(0);
  const [minComments, setMinComments] = useState(0);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [downloadImages, setDownloadImages] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    setSearchResults([]);
    setPostDetails(null);
    setShowDetails(false);

    try {
      let response;
      
      if (searchType === 'search') {
        response = await axios.post(API_ENDPOINTS.search, {
          query: searchQuery,
          subreddit: subreddit || undefined,
          limit,
          sort,
          min_score: minScore,
          min_comments: minComments,
          include_deleted: includeDeleted,
          download_images: downloadImages,
          time_filter: timeFilter,
        });
      } else if (searchType === 'subreddit') {
        response = await axios.post(API_ENDPOINTS.subreddit, {
          subreddit,
          limit,
          sort: sort === 'relevance' ? 'hot' : sort,
          min_score: minScore,
          min_comments: minComments,
          include_deleted: includeDeleted,
          download_images: downloadImages,
          time_filter: timeFilter,
        });
      } else {
        response = await axios.post(API_ENDPOINTS.user, {
          username,
          limit,
          sort: sort === 'relevance' ? 'new' : sort,
          min_score: minScore,
          min_comments: minComments,
          include_deleted: includeDeleted,
          download_images: downloadImages,
          time_filter: timeFilter,
        });
      }
      
      setSearchResults(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handlePostClick = async (post: any) => {
    setLoading(true);
    setError(null);
    setShowDetails(true);

    try {
      const permalink = post.link.replace('https://www.reddit.com', '');
      const response = await axios.post(API_ENDPOINTS.post, {
        permalink,
      });
      setPostDetails(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch post details');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToResults = () => {
    setShowDetails(false);
    setPostDetails(null);
  };

  const isSearchDisabled = () => {
    if (searchType === 'search' && !searchQuery) return true;
    if (searchType === 'subreddit' && !subreddit) return true;
    if (searchType === 'user' && !username) return true;
    return loading;
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: 'background.default' }}>
      {/* Search Bar Section */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 2, 
          backgroundColor: 'background.paper', 
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Grid container spacing={1} alignItems="center">
          <Grid item>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={searchType}
                label="Type"
                onChange={(e) => setSearchType(e.target.value as 'search' | 'subreddit' | 'user')}
              >
                <MenuItem value="search">Search</MenuItem>
                <MenuItem value="subreddit">Subreddit</MenuItem>
                <MenuItem value="user">User</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          {searchType === 'search' && (
            <>
              <Grid item xs>
                <TextField
                  fullWidth
                  size="small"
                  label="Search Query"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </Grid>
              <Grid item>
                <TextField
                  size="small"
                  label="Subreddit (optional)"
                  value={subreddit}
                  onChange={(e) => setSubreddit(e.target.value)}
                  sx={{ width: 150 }}
                />
              </Grid>
            </>
          )}
          
          {searchType === 'subreddit' && (
            <Grid item xs>
              <TextField
                fullWidth
                size="small"
                label="Subreddit Name"
                value={subreddit}
                onChange={(e) => setSubreddit(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="e.g., technology"
              />
            </Grid>
          )}
          
          {searchType === 'user' && (
            <Grid item xs>
              <TextField
                fullWidth
                size="small"
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="e.g., spez"
              />
            </Grid>
          )}
          
          <Grid item>
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <InputLabel>Sort</InputLabel>
              <Select
                value={sort}
                label="Sort"
                onChange={(e) => setSort(e.target.value)}
              >
                <MenuItem value="relevance">Relevance</MenuItem>
                <MenuItem value="hot">Hot</MenuItem>
                <MenuItem value="new">New</MenuItem>
                <MenuItem value="top">Top</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Time</InputLabel>
              <Select
                value={timeFilter}
                label="Time"
                onChange={(e) => setTimeFilter(e.target.value)}
              >
                <MenuItem value="hour">Past Hour</MenuItem>
                <MenuItem value="day">Past 24 Hours</MenuItem>
                <MenuItem value="week">Past Week</MenuItem>
                <MenuItem value="month">Past Month</MenuItem>
                <MenuItem value="year">Past Year</MenuItem>
                <MenuItem value="all">All Time</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item>
            <TextField
              size="small"
              type="number"
              label="Limit"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value) || 10)}
              inputProps={{ min: 1, max: 100 }}
              sx={{ width: 80 }}
            />
          </Grid>
          
          <Grid item>
            <IconButton
              color="primary"
              onClick={handleSearch}
              disabled={isSearchDisabled()}
              sx={{ 
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
                '&:disabled': {
                  bgcolor: 'action.disabledBackground',
                }
              }}
            >
              <SearchIcon />
            </IconButton>
          </Grid>
        </Grid>
        
        {/* Advanced Settings Toggle */}
        <Box sx={{ mt: 2 }}>
          <Button
            startIcon={showAdvanced ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            endIcon={<SettingsIcon />}
            onClick={() => setShowAdvanced(!showAdvanced)}
            size="small"
            color="primary"
          >
            Advanced Settings
          </Button>
        </Box>
        
        {/* Advanced Settings Panel */}
        <Collapse in={showAdvanced}>
          <Box sx={{ mt: 2, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Advanced Options
            </Typography>
            <Grid container spacing={2}>
              {/* Min Score */}
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Min Score"
                  value={minScore}
                  onChange={(e) => setMinScore(parseInt(e.target.value) || 0)}
                  inputProps={{ min: 0 }}
                />
              </Grid>
              
              {/* Min Comments */}
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Min Comments"
                  value={minComments}
                  onChange={(e) => setMinComments(parseInt(e.target.value) || 0)}
                  inputProps={{ min: 0 }}
                />
              </Grid>
              
              {/* Include Deleted Content */}
              <Grid item xs={12} md={3}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={includeDeleted}
                      onChange={(e) => setIncludeDeleted(e.target.checked)}
                      size="small"
                    />
                  }
                  label="Include deleted/removed content"
                />
              </Grid>
              
              {/* Download Images */}
              <Grid item xs={12} md={3}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={downloadImages}
                      onChange={(e) => setDownloadImages(e.target.checked)}
                      size="small"
                    />
                  }
                  label="Download embedded images"
                />
              </Grid>
            </Grid>
          </Box>
        </Collapse>
      </Paper>

      {/* Main Content Area - Results/Details */}
      <Box sx={{ 
        flex: 1, 
        overflow: chatExpanded ? 'hidden' : 'auto', 
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        px: 2,
      }}>
        {loading && (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}

        {!loading && !error && searchResults.length === 0 && !showDetails && (
          <Box 
            sx={{ 
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center', 
              justifyContent: 'center',
              height: '60vh',
              color: 'text.secondary',
            }}
          >
            <SearchIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
            <Typography variant="h6">No results yet</Typography>
            <Typography variant="body2">Start by searching for Reddit content above</Typography>
          </Box>
        )}

        <Box sx={{ 
          flex: 1, 
          overflow: chatExpanded ? 'hidden' : 'auto',
          pb: chatExpanded ? 0 : 2,
        }}>
          {/* Results View */}
          {!showDetails && searchResults.length > 0 && (
            <Box sx={{ py: 2 }}>
              <Stack spacing={1} mb={2}>
                <Typography variant="h6" color="text.primary">
                  Search Results ({searchResults.length})
                </Typography>
              </Stack>
              <SearchResults 
                results={searchResults} 
                onPostClick={handlePostClick}
              />
            </Box>
          )}

          {/* Details View */}
          {showDetails && postDetails && (
            <Box sx={{ py: 2 }}>
              <Button
                startIcon={<ArrowBackIcon />}
                onClick={handleBackToResults}
                sx={{ mb: 2 }}
              >
                Back to Results
              </Button>
              <PostDetails post={postDetails} onBack={handleBackToResults} />
            </Box>
          )}
        </Box>

        {/* Floating Chat Interface */}
        {searchResults.length > 0 && (
          <>
            {/* Chat Toggle Bar - Only visible when collapsed */}
            {!chatExpanded && (
              <Paper
                elevation={0}
                sx={{
                  borderTop: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper',
                  cursor: 'pointer',
                  flexShrink: 0,
                  mb: 2, // Add margin from bottom of page
                }}
                onClick={() => setChatExpanded(true)}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ px: 3, py: 1.5 }}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <ChatIcon color="primary" />
                    <Typography variant="body1" fontWeight={500}>
                      Chat with AI Assistant
                    </Typography>
                    <Chip 
                      label={`${searchResults.length} posts loaded`}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </Stack>
                  <IconButton 
                    size="small" 
                    color="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChatExpanded(true);
                    }}
                  >
                    <ExpandLessIcon />
                  </IconButton>
                </Stack>
              </Paper>
            )}

            {/* Expanded Chat - Takes up remaining space */}
            {chatExpanded && (
              <Paper
                elevation={0}
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: -16,
                  right: -16,
                  bottom: 0,
                  borderTop: '2px solid',
                  borderColor: 'primary.main',
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: 'background.paper',
                  zIndex: 10,
                }}
              >
                {/* Chat Header */}
                <Box 
                  sx={{ 
                    py: 2,
                    px: 3, // Match horizontal padding with content area
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: 'background.paper',
                  }}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <ChatIcon color="primary" />
                    <Box>
                      <Typography variant="h6" fontWeight={600}>
                        AI Assistant
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Analyzing {searchResults.length} posts
                      </Typography>
                    </Box>
                  </Stack>
                  <IconButton 
                    size="small"
                    onClick={() => setChatExpanded(false)}
                  >
                    <MinimizeIcon />
                  </IconButton>
                </Box>

                {/* Chat Content */}
                <Box sx={{ 
                  flex: 1, 
                  overflow: 'hidden',
                  px: 3, // Add horizontal padding
                  pb: 2, // Add bottom padding
                }}>
                  <AIChatbot 
                    searchResults={searchResults}
                    context={postDetails ? JSON.stringify(postDetails) : undefined}
                  />
                </Box>
              </Paper>
            )}
          </>
        )}
      </Box>
    </Box>
  );
};

export default RedditScraper;