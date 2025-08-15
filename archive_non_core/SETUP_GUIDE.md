# Reddit Scraper with AI Assistant - Setup Guide

## Overview
This application allows you to:
1. Scrape Reddit data from r/KryptosK4 (or any subreddit)
2. Analyze the scraped content using OpenAI GPT
3. Export data in multiple formats (HTML, PDF, Word, TXT, JSON)

## Prerequisites
- Python 3.8 or higher
- OpenAI API key

## Installation

1. **Install dependencies:**
```bash
pip install -r requirements.txt
```

2. **Configure OpenAI API Key:**

Edit `reddit_scraper_app.py` and `ai_assistant.py` to add your OpenAI API key:

```python
# Replace this line in both files:
api_key="sk-YOUR-API-KEY-HERE"

# With your actual API key:
api_key="sk-proj-abc123..."  # Your actual OpenAI API key
```

## Running the Application

1. **Start the Flask server:**
```bash
python reddit_scraper_app.py
```

2. **Open your browser:**
Navigate to `http://localhost:5555`

## Using the Application

### 1. Scraping Reddit Data

**Default Configuration for r/KryptosK4:**
- Source Type: Subreddit
- Source: KryptosK4
- Categories: Hot, Top, New
- Number of Posts: 25
- Fetch Comments: Enabled

**To scrape data:**
1. Configure your settings in the Scraper tab
2. Click "Test Configuration" to verify connection
3. Click "Start Scraping" to begin
4. Wait for completion (progress shown in real-time)
5. Download the ZIP file when complete

### 2. AI Analysis

**To analyze scraped data:**
1. Switch to the "AI Assistant" tab
2. Click "Load Existing Data" or use "Load into AI Assistant" after scraping
3. Enter the path to your scraped data (e.g., `scraper_output/KryptosK4_20240101_120000`)

**Available AI Features:**
- **Chat**: Ask questions about the scraped content
- **Analyze Themes**: Identify main themes and theories
- **Find Patterns**: Discover connections between posts
- **Generate Report**: Create comprehensive analysis report

**Example Questions:**
- "What are the main theories about solving K4?"
- "What cipher techniques are most commonly discussed?"
- "Summarize the top 5 posts by engagement"
- "What clues has Jim Sanborn given according to these posts?"

### 3. Exporting Data

**To export data:**
1. Switch to the "Export Data" tab
2. Enter the path to your scraped data
3. Choose export format:
   - **TXT**: Plain text format
   - **JSON**: Structured data format
   - **HTML**: Web-viewable format
   - **PDF**: Portable document format
   - **Word**: Microsoft Word format

## Data Formats

### Input Data
The scraper saves data in the following structure:
```
scraper_output/
├── KryptosK4_20240101_120000/
│   ├── index.html
│   ├── post_001.html
│   ├── post_002.html
│   └── ...
└── KryptosK4_20240101_120000.zip
```

### Export Formats
- **TXT**: Simple text with post content
- **JSON**: Structured data with all metadata
- **HTML**: Formatted web page with navigation
- **PDF**: Professional document format
- **Word**: Editable document format

## Troubleshooting

### OpenAI API Issues
If you get API errors:
1. Verify your API key is correct
2. Check you have sufficient OpenAI credits
3. Ensure your API key has access to GPT-4

### Scraping Issues
If scraping fails:
1. Check your internet connection
2. Verify the subreddit name is correct
3. Try reducing the number of posts
4. Enable rate limiting (built-in delays)

### Export Issues
If exports fail:
1. Ensure the data path exists
2. Check you have write permissions
3. Verify sufficient disk space

## API Key Security

**Important:** Never commit your API key to version control!

For production use:
1. Use environment variables:
```bash
export OPENAI_API_KEY="sk-proj-..."
```

2. Update the code to read from environment:
```python
import os
api_key = os.getenv('OPENAI_API_KEY')
```

## Advanced Usage

### Custom Subreddits
You can scrape any public subreddit:
1. Change "Source" to your desired subreddit
2. Adjust categories and filters as needed

### Batch Processing
To process multiple subreddits:
1. Scrape each subreddit separately
2. Load each dataset into AI Assistant
3. Generate comparative reports

### API Rate Limits
The application includes built-in rate limiting:
- 1.5-2.5 second delay between Reddit requests
- Respects OpenAI token limits
- Automatic retry with backoff

## Support

For issues or questions:
1. Check the Activity Log for error messages
2. Verify all dependencies are installed
3. Ensure API keys are properly configured

## License

This tool is for educational and research purposes. Please respect Reddit's Terms of Service and API guidelines.