# Reddit User Analysis with Interactive Tooltips

## Overview

This enhanced version of the Reddit User Analyzer adds interactive tooltips to analysis reports. When the AI references specific posts in its analysis using the format `(Post n)`, these references are converted to clickable numbered circles with hover tooltips that display post details.

## Features

### Interactive Post References
- **Numbered Circles**: Each `(Post n)` reference becomes a styled circle with the post number
- **Hover Tooltips**: Hovering over a circle displays:
  - Post title
  - Subreddit (r/subreddit)
  - Creation date and time
  - Post score
  - Content preview (first 200 characters)
  - Direct link to the Reddit post
- **Clickable Links**: Clicking the circle opens the original Reddit post in a new tab

### Visual Design
- Reddit-themed color scheme (orange/red accent colors)
- Smooth hover animations
- Responsive tooltips that position themselves above the reference
- Dark mode support for better readability
- Professional styling with clean typography

## Components

### 1. `osint_enhanced.py`
Enhanced version of the original OSINT analyzer with:
- Modified LLM prompt to include `(Post n)` references
- Post metadata collection for tooltip generation
- HTML conversion with interactive elements

### 2. `markdown_tooltip_converter.py`
Standalone utility for converting markdown with post references to HTML:
- Flexible metadata input (JSON, dictionary, or YARS data)
- Customizable CSS styling
- Support for various markdown elements
- Reusable for different analysis types

### 3. `yars_with_tooltips.py`
Integration with YARS scraper that doesn't require AI API:
- Scrapes Reddit user data
- Generates simple analysis with post references
- Creates HTML report with tooltips
- Saves metadata and raw data as JSON

## Usage

### Basic Usage (without AI)

```bash
# Analyze a Reddit user with default settings (30 posts)
python3 yars_with_tooltips.py username

# Analyze with custom post limit
python3 yars_with_tooltips.py username 50

# Use default test user
python3 yars_with_tooltips.py
```

### Using the Converter Standalone

```python
from markdown_tooltip_converter import MarkdownTooltipConverter

# Create converter with post metadata
converter = MarkdownTooltipConverter()

# Add post metadata
converter.add_post_metadata(
    number=1,
    title="Post Title",
    subreddit="Python",
    content="Post content here...",
    url="https://reddit.com/...",
    score=42,
    created="2024-01-15 14:30"
)

# Convert markdown with (Post n) references
markdown_text = "The user shows expertise (Post 1) in Python."
html = converter.create_full_html(markdown_text)

# Save to file
converter.save_html(markdown_text, "output.html")
```

### With AI Integration (requires meta_ai_api)

```python
from osint_enhanced import RedditUserAnalyzerEnhanced

analyzer = RedditUserAnalyzerEnhanced()
analyzer.scrape_user_data("username", limit=30)
ai_response = analyzer.analyze_user()
analyzer.save_analysis(ai_response, "username_analysis.html")
```

## File Outputs

Running the analyzer creates three files:

1. **`username_analysis.html`**: Interactive HTML report with tooltips
2. **`username_metadata.json`**: Post metadata used for tooltips
3. **`username_raw_data.json`**: Raw scraped data from Reddit

## LLM Prompt Format

The AI is instructed to use the format `(Post n)` when referencing specific posts:

```
IMPORTANT: When referencing specific posts in your analysis, 
use the format (Post n) where n is the post number. 
For example: "The user shows technical expertise (Post 3) 
and frequently discusses programming (Post 7, Post 12)."
```

## CSS Customization

The tooltip styles can be customized in `markdown_tooltip_converter.py`:

```css
.post-circle {
    background: #ff4500;  /* Reddit orange */
    color: white;
    border-radius: 50%;
    /* Customize appearance here */
}

.tooltip {
    background: #2c2c2c;  /* Dark background */
    color: white;
    /* Customize tooltip styling here */
}
```

## Testing

Several test scripts are provided:

1. **`test_tooltips_simple.py`**: Creates a demo report without requiring Reddit API
2. **`yars_with_tooltips.py`**: Full integration with YARS scraper

Run tests:
```bash
# Simple demo (no API required)
python3 test_tooltips_simple.py

# Full YARS integration
python3 yars_with_tooltips.py TestUser 20
```

## Requirements

- Python 3.6+
- YARS library (included)
- Optional: meta_ai_api for AI-powered analysis

## Browser Compatibility

The tooltip system uses standard HTML/CSS and works in all modern browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (touch to show tooltips)

## Future Enhancements

Potential improvements:
- Export to PDF with preserved formatting
- Tooltip position adjustment for edge cases
- Keyboard navigation support
- More metadata in tooltips (awards, replies, etc.)
- Sentiment analysis indicators
- Thread context preservation
- Multi-user comparison views