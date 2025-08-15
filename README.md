# Reddit Scraper

A modern, minimalist web application for scraping Reddit content with advanced filtering options. Features a clean black and white interface inspired by ChatGPT, real-time progress tracking, and comprehensive data extraction capabilities.

## Features

- **Multiple Scraping Modes**
  - Subreddit posts
  - User profiles
  - Search queries (global or within subreddits)

- **Advanced Filtering**
  - Post categories (Hot, Top, New)
  - Time filters (Hour to All Time)
  - Minimum score/comment thresholds
  - Include/exclude deleted content

- **Comprehensive Data Extraction**
  - Full post content
  - All comments and nested replies
  - Post metadata (scores, timestamps, authors)
  - Optional image downloads

- **Multiple Output Formats**
  - HTML (formatted for reading)
  - JSON (structured data)
  - Plain text

- **Real-time Features**
  - Live progress tracking
  - WebSocket updates
  - Statistics dashboard
  - Activity log

## Installation

### Prerequisites

- Python 3.7 or higher
- pip (Python package manager)
- Internet connection

### Setup

1. **Clone or download this repository**

2. **Install dependencies:**
```bash
pip3 install -r requirements.txt
```

## Usage

### Starting the Application

Run the startup script:
```bash
./run_ui.sh
```

Or start manually:
```bash
python3 reddit_scraper_app.py
```

The application will start on `http://localhost:5555`

### Using the Web Interface

1. **Open your browser** and navigate to `http://localhost:5555`

2. **Configure your scraping job:**
   - Select source type (Subreddit/User/Search)
   - Enter the source name or search query
   - Choose categories and time filters
   - Set number of posts to fetch (1-1000)
   - Select output formats

3. **Test your configuration:**
   - Click "Test Configuration" to validate settings
   - Review the test results before proceeding

4. **Start scraping:**
   - Click "Start Scraping" to begin
   - Monitor progress in real-time
   - View statistics as data is collected

5. **Download results:**
   - Click "Download Results (ZIP)" when complete
   - ZIP file contains all scraped data in selected formats

### Quick Presets

The interface includes preset configurations for common use cases:

- **Quick Sample**: 10 posts without comments for testing
- **Top Posts**: 50 top posts with all comments
- **Full Archive**: 100 posts with complete data
- **Search Mode**: Pre-configured for search operations

### Advanced Options

Click "Advanced Options" to access:
- Minimum score filtering
- Minimum comment count filtering
- Include deleted/removed content
- Download embedded images

## Output Formats

### HTML
- Individual HTML file for each post
- Clean, readable formatting
- Nested comment threads preserved
- Index file for navigation

### JSON
- Structured data format
- Complete metadata preservation
- Programmatically accessible
- UTF-8 encoded

### Text
- Plain text format
- Hierarchical comment display
- Universal compatibility
- Human-readable

## API Endpoints

The application provides REST API endpoints for programmatic access:

- `POST /api/test` - Test configuration
- `POST /api/scrape` - Start scraping job
- `GET /api/status` - Get current status
- `GET /api/download?file=<path>` - Download results

## Configuration Options

### Source Types

**Subreddit Mode**
- Enter subreddit name (without r/)
- Select categories: Hot, Top, New
- Choose time filter for Top posts

**User Mode**
- Enter Reddit username
- Fetches user's posts and comments
- Chronological ordering

**Search Mode**
- Enter search query
- Optional: specify subreddit for targeted search
- Results sorted by relevance

### Rate Limiting

The scraper implements automatic rate limiting:
- 1.5-2.5 second delays between requests
- Exponential backoff on errors
- Respects Reddit's guidelines

## File Structure

```
reddit-scraper/
├── reddit_scraper_app.py    # Main Flask application
├── requirements.txt          # Python dependencies
├── run_ui.sh                # Startup script
├── templates/
│   └── index.html           # Web interface
├── static/
│   ├── css/
│   │   └── style.css        # Minimalist styling
│   └── js/
│       └── app.js           # Frontend logic
├── yars/                    # Reddit scraping library
└── scraper_output/          # Downloaded data (created automatically)
```

## Troubleshooting

### Port Already in Use

If port 5555 is occupied, the app uses this port by default. To change it:

1. Edit `reddit_scraper_app.py`
2. Change the port number in the last line:
   ```python
   socketio.run(app, debug=True, port=YOUR_PORT, allow_unsafe_werkzeug=True)
   ```

### Connection Issues

If the scraper fails to connect:
- Check your internet connection
- Verify Reddit is accessible
- Try reducing the number of posts
- Enable delays between requests

### Missing Dependencies

If you get import errors:
```bash
pip3 install --upgrade -r requirements.txt
```

### YARS Not Found

The app requires the YARS library (included). If missing:
```bash
git clone https://github.com/datavorous/yars.git
```

## Stopping the Server

To stop the application:
- Press `Ctrl+C` in the terminal
- Or run: `pkill -f "python3 reddit_scraper_app.py"`

## Features in Detail

### Real-time Progress Tracking
- Live updates via WebSocket
- Current task display
- Percentage completion
- Time elapsed counter

### Statistics Dashboard
- Total posts fetched
- Comments collected
- Failed requests
- Processing time

### Activity Log
- Timestamped events
- Color-coded messages
- Scrollable history
- Auto-cleanup (keeps last 100 entries)

### Error Handling
- Automatic retries on failure
- Graceful degradation
- Detailed error messages
- Resume capability (progress saved)

## Security & Privacy

- No Reddit API key required
- No data stored permanently
- Local processing only
- No external services used
- Respects robots.txt

## Performance

- Handles up to 1000 posts per session
- Parallel processing where possible
- Efficient memory usage
- ZIP compression for downloads
- Caching for repeated requests

## Browser Compatibility

Tested and working on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

This tool is for educational and research purposes. Users must comply with Reddit's Terms of Service and respect content creators' rights.

## Credits

- Built with Flask and Socket.IO
- Uses YARS (Yet Another Reddit Scraper) for data extraction
- Minimalist UI inspired by ChatGPT interface

## Support

For issues or questions:
1. Check the Troubleshooting section
2. Review error messages in the Activity Log
3. Test configuration before full scraping
4. Ensure all dependencies are installed

---

**Note**: This tool is designed for legitimate data collection and research. Always respect Reddit's terms of service, rate limits, and user privacy.