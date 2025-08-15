# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains YARS (Yet Another Reddit Scraper) - a Python package for data collection from Reddit, and archived scraping scripts. The project is structured with the main YARS library in the `yars/` directory and archived scripts in `archived_scripts/`.

## Development Commands

### Setup and Run
```bash
# Install uv if not installed
pip install uv

# Run example script (from yars/src directory)
uv run example/example.py

# Run Python scripts with dependencies
uv run [script_name].py
```

### Testing and Development
```bash
# Run with logging enabled (logs go to YARS.log)
python -m yars.yars

# Check logs for debugging
tail -f YARS.log
```

## Architecture

### Core Components

**YARS Library (`yars/src/yars/`)**
- `yars.py`: Main YARS class implementing scraping logic with retry mechanisms, session management, and API interactions
- `sessions.py`: Session management with random user agent rotation
- `agents.py`: User agent string management for request headers
- `utils.py`: Utility functions for displaying results, downloading images, and exporting data (JSON/CSV)

**Key Design Patterns**
- Session-based architecture with retry logic and exponential backoff
- Modular design separating concerns (scraping, session management, utilities)
- Logging throughout for debugging and monitoring
- Rate limiting with random sleep intervals between requests

### Dependencies
- `requests`: HTTP library for API calls
- `pygments`: Syntax highlighting for terminal output
- `flask`: Web framework (included but not actively used in scraper)
- `meta-ai-api`: Meta AI integration (included in dependencies)

### Data Flow
1. YARS class initializes with optional proxy and timeout settings
2. Session management handles user agent rotation and retry logic
3. Methods fetch data from Reddit's JSON endpoints
4. Utilities process and export results in various formats

## Important Considerations

- The codebase uses Reddit's public JSON API endpoints without authentication
- Rate limiting is implemented with random delays between requests
- Logging is configured to write to `YARS.log` for debugging
- The archived_scripts folder contains various iterations of scraping implementations
- Data is typically saved as JSON, HTML, or text files in designated output directories

## File Structure Notes

- Main library code is in `yars/src/yars/`
- Example usage is in `yars/example/example.py`
- Archived implementations are in `archived_scripts/`
- Output data is typically saved to directories like `kryptosk4_archive/` or `kryptosk4_data/`
- Ignore archive labeled folders