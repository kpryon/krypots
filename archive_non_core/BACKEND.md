# Backend Architecture

## App Summary

**Reddit Scraper** is a web-based tool that extracts posts and comments from Reddit. Through a minimalist interface, users can scrape content from subreddits, user profiles, or search results, with options to filter by category (Hot/Top/New), time period, and post count. The app fetches complete comment threads, packages everything into HTML/JSON/Text formats, and provides a downloadable ZIP file. Real-time progress tracking shows exactly what's happening as data is collected.

## What Does the Backend Look Like?

### Technology Stack

The backend is built with **Python** using these key components:

- **Flask** - Lightweight web framework handling HTTP requests
- **Flask-SocketIO** - WebSocket support for real-time updates
- **YARS** (Yet Another Reddit Scraper) - Core Reddit data extraction library
- **Threading** - Asynchronous task execution for non-blocking scraping

### Architecture Overview

```
┌─────────────┐     HTTP/WebSocket    ┌──────────────┐
│   Browser   │◄─────────────────────►│  Flask App   │
│     UI      │                       │   (Server)   │
└─────────────┘                       └──────┬───────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │   YARS Library  │
                                    │ (Reddit Scraper)│
                                    └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │  Reddit.com     │
                                    │  (Public API)   │
                                    └─────────────────┘
```

### How It Works

1. **Request Flow**
   - User configures options in the browser
   - Browser sends configuration via HTTP POST to `/api/scrape`
   - Flask validates the request and starts a background thread
   - Background thread uses YARS to fetch Reddit data
   - Progress updates stream to browser via WebSocket

2. **Data Processing**
   - YARS makes HTTP requests to Reddit's public JSON endpoints
   - No API key required - uses Reddit's public `.json` URLs
   - Implements rate limiting (1.5-2.5 seconds between requests)
   - Recursively fetches comment threads including all replies
   - Handles errors with retry logic and exponential backoff

3. **Real-time Updates**
   - Flask-SocketIO maintains persistent WebSocket connection
   - Backend emits events: `progress`, `status`, `complete`, `error`
   - Frontend updates UI without page refreshes
   - Statistics update live as data is collected

### Key Backend Components

#### Main Application (`reddit_scraper_app.py`)

**API Endpoints:**
- `POST /api/test` - Tests configuration with 3 sample posts
- `POST /api/scrape` - Starts full scraping job in background
- `GET /api/status` - Returns current scraping status
- `GET /api/download` - Serves ZIP file when ready

**Core Classes:**
- `RedditScraperAPI` - Wrapper around YARS with additional features
- `run_scraper()` - Background task that orchestrates the scraping process

**WebSocket Events:**
- `connect/disconnect` - Connection management
- `status` - Status messages ("Fetching posts from technology...")
- `progress` - Progress updates (current/total/percentage)
- `complete` - Scraping finished with download link
- `error` - Error notifications

#### YARS Library (`yars/`)

The core scraping engine that:
- Constructs Reddit URLs (e.g., `reddit.com/r/AskReddit/hot.json`)
- Handles pagination with `after` tokens
- Parses Reddit's JSON response structure
- Extracts post metadata and comment trees
- Implements retry logic and rate limiting
- Uses random user agents to avoid detection

### Data Flow Example

When you scrape "r/technology" for 25 posts:

1. **Configuration Phase**
   ```python
   config = {
       'source_type': 'subreddit',
       'source': 'technology',
       'limit': 25,
       'fetch_comments': True,
       'categories': ['hot', 'top']
   }
   ```

2. **Fetch Posts**
   ```python
   # YARS constructs: https://reddit.com/r/technology/hot.json?limit=25
   posts = miner.fetch_subreddit_posts("technology", limit=25, category="hot")
   ```

3. **Fetch Comments** (for each post)
   ```python
   # For each post permalink like /r/technology/comments/abc123/
   # YARS fetches: https://reddit.com/r/technology/comments/abc123/.json
   post_details = miner.scrape_post_details(permalink)
   ```

4. **Process & Save**
   ```python
   # Creates HTML/JSON/Text files
   # Packages into ZIP archive
   # Stores in scraper_output/technology_20250811_120000/
   ```

### File Generation

The backend creates:
- **Individual HTML files** - One per post with formatted comments
- **index.html** - Navigation page linking all posts
- **JSON files** - Structured data for programmatic use
- **ZIP archive** - Compressed package of all files

### Performance & Limits

- **Rate Limiting**: 1.5-2.5 second delays prevent IP bans
- **Concurrent Requests**: Single-threaded to respect Reddit's guidelines
- **Memory Usage**: Streams data to files, doesn't hold all in memory
- **Max Posts**: Limited to 1000 per session for stability
- **Timeout Handling**: 10-second timeout per request with retries

### Security & Privacy

- **No Authentication**: Doesn't require Reddit account or API keys
- **Public Data Only**: Accesses only publicly available content
- **No Storage**: Data is temporary, deleted after download
- **Local Processing**: Everything runs on your machine
- **User Agent Rotation**: Prevents fingerprinting

### Error Handling

The backend handles:
- Network timeouts with exponential backoff
- Rate limit (429) responses with automatic retry
- Deleted/removed content gracefully skipped
- Malformed JSON with fallback parsing
- WebSocket disconnections with reconnect logic

### Why This Architecture?

1. **Simple**: No database, no complex infrastructure
2. **Real-time**: WebSockets provide instant feedback
3. **Reliable**: Retry logic handles transient failures
4. **Respectful**: Rate limiting prevents server strain
5. **Portable**: Pure Python, runs anywhere

The backend is essentially a smart proxy that:
- Takes your configuration
- Translates it to Reddit API calls
- Handles all the complexity of pagination and retries
- Formats the data nicely
- Delivers it as a convenient ZIP file

All while showing you exactly what it's doing in real-time through the WebSocket connection.