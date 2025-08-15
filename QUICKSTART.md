# Reddit Scraper - React & Node.js Application

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- Python 3.x
- npm

### Installation & Running

1. **Quick Start (Recommended)**
   ```bash
   ./start.sh
   ```
   This will automatically install dependencies and start both servers.

2. **Manual Start**
   ```bash
   # Install dependencies
   npm run install-all
   
   # Run both servers
   npm run dev
   ```

3. **Separate Terminal Windows**
   ```bash
   # Terminal 1 - Backend
   npm run server
   
   # Terminal 2 - Frontend  
   cd client && npm start
   ```

## Accessing the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## Features

### Search Tab
- Search across all of Reddit
- Optional subreddit filtering
- Sort by relevance, hot, new, or top
- Adjustable result limit

### Subreddit Tab
- Browse specific subreddit posts
- Sort by hot, new, top, or rising
- Adjustable result limit

### User Tab  
- View posts from specific users
- Sort by new, top, or hot
- Adjustable result limit

### Post Details
- Click any post to view full details
- Read post body content
- Browse nested comment threads
- See author and score information

## API Endpoints

- `POST /api/search` - Search Reddit
- `POST /api/post` - Get post details with comments
- `POST /api/user` - Get user posts
- `POST /api/subreddit` - Get subreddit posts

## Technology Stack

### Frontend
- React with TypeScript
- Material-UI for components
- Axios for API calls
- React Markdown for rendering

### Backend
- Node.js with Express
- Python integration via child_process
- CORS enabled for development

### Data Source
- YARS (Yet Another Reddit Scraper) Python library
- Reddit's public JSON API

## Troubleshooting

If you encounter issues:

1. Ensure Python 3 is installed: `python3 --version`
2. Check YARS library is accessible: `python3 -c "from yars.src.yars.yars import YARS"`
3. Clear npm cache: `npm cache clean --force`
4. Reinstall dependencies: `rm -rf node_modules client/node_modules && npm run install-all`

## Development

- Backend runs on port 5000 with nodemon for auto-reload
- Frontend runs on port 3000 with React hot-reload
- Logs are written to `YARS.log` for debugging Python scraper