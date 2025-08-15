#!/usr/bin/env python3

from flask import Flask, render_template, request, jsonify, send_file, session
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import sys
import os
import json
import html
import time
import random
import zipfile
import shutil
from datetime import datetime
from pathlib import Path
from threading import Thread
import traceback

# Add yars to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'yars', 'src'))
from yars.yars import YARS

# Import AI Assistant and Export Manager
from ai_assistant import RedditAIAssistant
from export_manager import ExportManager

app = Flask(__name__)
app.config['SECRET_KEY'] = 'reddit-scraper-secret-key-' + str(random.randint(1000, 9999))
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Global scraper state
scraper_state = {
    'is_running': False,
    'progress': 0,
    'total': 0,
    'current_task': '',
    'stats': {
        'posts_fetched': 0,
        'comments_fetched': 0,
        'failed': 0
    },
    'results': [],
    'last_output_dir': None  # Track the last scraped data directory
}

class RedditScraperAPI:
    def __init__(self):
        self.miner = YARS()
        self.output_dir = Path("scraper_output")
        self.output_dir.mkdir(exist_ok=True)
        
    def search_subreddit(self, subreddit, query, limit=10, sort="relevance"):
        """Search within a specific subreddit"""
        try:
            results = self.miner.search_subreddit(subreddit, query, limit=limit, sort=sort)
            return {'success': True, 'data': results}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def search_reddit(self, query, limit=10):
        """Search all of Reddit"""
        try:
            results = self.miner.search_reddit(query, limit=limit)
            return {'success': True, 'data': results}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def fetch_posts(self, subreddit, category="hot", time_filter="all", limit=25):
        """Fetch posts from a subreddit"""
        try:
            posts = self.miner.fetch_subreddit_posts(
                subreddit, 
                limit=limit, 
                category=category, 
                time_filter=time_filter
            )
            return {'success': True, 'data': posts}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def fetch_user_posts(self, username, limit=25):
        """Fetch posts from a specific user"""
        try:
            posts = self.miner.scrape_user_data(username, limit=limit)
            return {'success': True, 'data': posts}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def scrape_post_details(self, permalink):
        """Get full post content with comments"""
        try:
            details = self.miner.scrape_post_details(permalink)
            return {'success': True, 'data': details}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def count_comments(self, comments):
        """Recursively count all comments including replies"""
        total = len(comments)
        for comment in comments:
            replies = comment.get('replies', [])
            if replies:
                total += self.count_comments(replies)
        return total
    
    def create_html_file(self, post, post_details, filename):
        """Create an HTML file for a post"""
        created_date = datetime.fromtimestamp(post.get('created_utc', 0)).strftime('%Y-%m-%d %H:%M:%S')
        
        html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{html.escape(post.get('title', 'No Title'))}</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }}
        .header {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }}
        h1 {{
            color: #ff4500;
            margin: 0 0 10px 0;
        }}
        .meta {{
            color: #666;
            font-size: 0.9em;
        }}
        .content {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            margin-bottom: 20px;
            white-space: pre-wrap;
        }}
        .comments {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        .comment {{
            border-left: 3px solid #ff4500;
            padding: 10px;
            margin: 10px 0;
            background: #f9f9f9;
        }}
        .comment-author {{
            font-weight: bold;
            color: #ff4500;
        }}
        .reply {{
            margin-left: 20px;
            border-left: 2px solid #ddd;
        }}
    </style>
</head>
<body>
    <div class="header">
        <h1>{html.escape(post.get('title', 'No Title'))}</h1>
        <div class="meta">
            Author: u/{html.escape(post.get('author', '[deleted]'))} | 
            Score: {post.get('score', 0)} | 
            Posted: {created_date}
        </div>
    </div>
"""
        
        if post_details and post_details.get('body'):
            html_content += f"""
    <div class="content">
        <h2>Content</h2>
        {html.escape(post_details['body'])}
    </div>
"""
        
        if post_details and post_details.get('comments'):
            html_content += """
    <div class="comments">
        <h2>Comments</h2>
"""
            html_content += self.render_comments_html(post_details['comments'])
            html_content += """
    </div>
"""
        
        html_content += """
</body>
</html>
"""
        
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(html_content)
    
    def render_comments_html(self, comments, level=0):
        """Render comments as HTML"""
        html_str = ""
        for comment in comments:
            author = comment.get('author', '[deleted]')
            body = comment.get('body', '[removed]')
            score = comment.get('score', 0)
            
            margin = level * 20
            html_str += f"""
        <div class="comment" style="margin-left: {margin}px;">
            <span class="comment-author">u/{html.escape(author)}</span> • {score} points
            <div>{html.escape(body)}</div>
"""
            
            replies = comment.get('replies', [])
            if replies:
                html_str += self.render_comments_html(replies, level + 1)
            
            html_str += "</div>\n"
        
        return html_str

scraper_api = RedditScraperAPI()

# Initialize AI Assistant with GPT-5
ai_assistant = RedditAIAssistant(api_key=os.environ.get('OPENAI_API_KEY'))

# Initialize Export Manager
export_manager = ExportManager()

# Store chat history in session
chat_histories = {}

@app.route('/')
def index():
    return render_template('index_complete.html')

@app.route('/test')
def test_page():
    """Serve test page"""
    return send_file('test_simple.html')

@app.route('/test-streaming')
def test_streaming_page():
    """Serve streaming test page"""
    return send_file('test_streaming.html')

@app.route('/api/test', methods=['POST'])
def test_scraper():
    """Test the scraper with a small sample"""
    data = request.json
    source_type = data.get('source_type', 'subreddit')
    source = data.get('source', 'AskReddit')
    
    try:
        if source_type == 'subreddit':
            result = scraper_api.fetch_posts(source, limit=3)
        elif source_type == 'user':
            result = scraper_api.fetch_user_posts(source, limit=3)
        elif source_type == 'search':
            query = data.get('query', 'test')
            result = scraper_api.search_reddit(query, limit=3)
        else:
            return jsonify({'success': False, 'error': 'Invalid source type'})
        
        if result['success'] and result['data']:
            # Try to get details for the first post
            first_post = result['data'][0]
            if 'permalink' in first_post:
                details = scraper_api.scrape_post_details(first_post['permalink'])
                if details['success']:
                    comment_count = scraper_api.count_comments(details['data'].get('comments', []))
                    return jsonify({
                        'success': True,
                        'message': f'Successfully fetched {len(result["data"])} posts. First post has {comment_count} comments.',
                        'sample': {
                            'title': first_post.get('title', 'No title'),
                            'author': first_post.get('author', 'Unknown'),
                            'comments': comment_count
                        }
                    })
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/scrape', methods=['POST'])
def start_scraping():
    """Start the scraping process"""
    global scraper_state
    
    if scraper_state['is_running']:
        return jsonify({'success': False, 'error': 'Scraper is already running'})
    
    data = request.json
    
    # Start scraping in background thread
    thread = Thread(target=run_scraper, args=(data,))
    thread.daemon = True
    thread.start()
    
    return jsonify({'success': True, 'message': 'Scraping started'})

def run_scraper(config):
    """Run the scraper with given configuration"""
    global scraper_state
    
    scraper_state['is_running'] = True
    scraper_state['progress'] = 0
    scraper_state['stats'] = {'posts_fetched': 0, 'comments_fetched': 0, 'failed': 0}
    scraper_state['results'] = []
    
    try:
        # Parse configuration
        source_type = config.get('source_type', 'subreddit')
        source = config.get('source')
        limit = int(config.get('limit', 25))
        fetch_comments = config.get('fetch_comments', True)
        categories = config.get('categories', ['hot'])
        time_filter = config.get('time_filter', 'all')
        output_format = config.get('output_format', ['html'])
        search_query = config.get('search_query', '')
        
        # Create output directory
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        output_dir = Path(f"scraper_output/{source}_{timestamp}")
        output_dir.mkdir(parents=True, exist_ok=True)
        
        all_posts = []
        
        # Fetch posts based on source type
        socketio.emit('status', {'message': f'Fetching posts from {source}...'})
        
        if source_type == 'subreddit':
            for category in categories:
                socketio.emit('status', {'message': f'Fetching {category} posts...'})
                result = scraper_api.fetch_posts(source, category=category, time_filter=time_filter, limit=limit)
                if result['success']:
                    all_posts.extend(result['data'])
        
        elif source_type == 'user':
            result = scraper_api.fetch_user_posts(source, limit=limit)
            if result['success']:
                all_posts = result['data']
        
        elif source_type == 'search':
            if config.get('search_in_subreddit'):
                result = scraper_api.search_subreddit(source, search_query, limit=limit)
            else:
                result = scraper_api.search_reddit(search_query, limit=limit)
            if result['success']:
                all_posts = result['data']
        
        # Remove duplicates
        seen = set()
        unique_posts = []
        for post in all_posts:
            permalink = post.get('permalink', post.get('link', ''))
            if permalink and permalink not in seen:
                seen.add(permalink)
                unique_posts.append(post)
        
        all_posts = unique_posts[:limit]
        scraper_state['total'] = len(all_posts)
        scraper_state['stats']['posts_fetched'] = len(all_posts)
        
        socketio.emit('status', {'message': f'Found {len(all_posts)} unique posts'})
        
        # Process each post
        for i, post in enumerate(all_posts, 1):
            scraper_state['progress'] = i
            scraper_state['current_task'] = f"Processing: {post.get('title', 'Unknown')[:50]}..."
            
            socketio.emit('progress', {
                'current': i,
                'total': len(all_posts),
                'message': scraper_state['current_task']
            })
            
            post_details = None
            
            # Fetch comments if requested
            if fetch_comments:
                permalink = post.get('permalink', '')
                if not permalink and 'link' in post:
                    # Extract permalink from link
                    link = post['link']
                    if 'reddit.com' in link:
                        permalink = link.split('reddit.com')[1]
                
                if permalink:
                    try:
                        result = scraper_api.scrape_post_details(permalink)
                        if result['success']:
                            post_details = result['data']
                            comment_count = scraper_api.count_comments(post_details.get('comments', []))
                            scraper_state['stats']['comments_fetched'] += comment_count
                    except Exception as e:
                        print(f"Error fetching details: {e}")
                        scraper_state['stats']['failed'] += 1
            
            # Save in requested formats
            if 'html' in output_format:
                html_file = output_dir / f"post_{i:03d}.html"
                scraper_api.create_html_file(post, post_details, html_file)
            
            if 'json' in output_format:
                json_file = output_dir / f"post_{i:03d}.json"
                with open(json_file, 'w') as f:
                    json.dump({
                        'post': post,
                        'details': post_details
                    }, f, indent=2)
            
            # Rate limiting
            if i < len(all_posts):
                time.sleep(random.uniform(1.5, 2.5))
        
        # Create index file
        create_index_file(output_dir, all_posts)
        
        # Create ZIP file
        zip_path = create_zip_archive(output_dir)
        
        scraper_state['results'] = {
            'output_dir': str(output_dir),
            'zip_file': str(zip_path),
            'total_posts': len(all_posts),
            'total_comments': scraper_state['stats']['comments_fetched']
        }
        scraper_state['last_output_dir'] = str(output_dir)  # Store for AI assistant
        
        socketio.emit('complete', {
            'message': 'Scraping completed successfully!',
            'stats': scraper_state['stats'],
            'download_url': f'/api/download?file={zip_path}'
        })
        
    except Exception as e:
        socketio.emit('error', {'message': f'Error: {str(e)}'})
        traceback.print_exc()
    
    finally:
        scraper_state['is_running'] = False

def create_index_file(output_dir, posts):
    """Create an index HTML file"""
    html_content = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reddit Scraper Results</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        h1 { color: #ff4500; }
        .post-list { background: white; padding: 20px; border-radius: 8px; }
        .post-item {
            padding: 10px;
            border-bottom: 1px solid #eee;
        }
        .post-item:hover { background: #f9f9f9; }
        a { color: #0066cc; text-decoration: none; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <h1>Reddit Scraper Results</h1>
    <p>Total posts: """ + str(len(posts)) + """</p>
    <div class="post-list">
"""
    
    for i, post in enumerate(posts, 1):
        html_content += f"""
        <div class="post-item">
            <a href="post_{i:03d}.html">
                {i}. {html.escape(post.get('title', 'No Title'))}
            </a>
            <br>
            <small>by u/{html.escape(post.get('author', 'Unknown'))} • 
            {post.get('score', 0)} points</small>
        </div>
"""
    
    html_content += """
    </div>
</body>
</html>
"""
    
    with open(output_dir / 'index.html', 'w') as f:
        f.write(html_content)

def create_zip_archive(output_dir):
    """Create a ZIP archive of the output directory"""
    zip_path = output_dir.parent / f"{output_dir.name}.zip"
    
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file_path in output_dir.rglob('*'):
            if file_path.is_file():
                arcname = file_path.relative_to(output_dir.parent)
                zipf.write(file_path, arcname)
    
    return zip_path

@app.route('/api/download')
def download_file():
    """Download the ZIP file"""
    file_path = request.args.get('file')
    if file_path and Path(file_path).exists():
        return send_file(file_path, as_attachment=True)
    return jsonify({'error': 'File not found'}), 404

@app.route('/api/status')
def get_status():
    """Get current scraper status"""
    return jsonify(scraper_state)

@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('connected', {'message': 'Connected to scraper'})

@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected')

# AI Assistant Routes
@app.route('/api/ai/load', methods=['POST'])
def ai_load_data():
    """Load scraped data into AI assistant"""
    data = request.json
    data_path = data.get('path')
    
    # If no path provided, try to use the last scraped data
    if not data_path:
        if scraper_state['last_output_dir']:
            data_path = scraper_state['last_output_dir']
        else:
            # Try to find the most recent scraper_output directory
            output_dir = Path('scraper_output')
            if output_dir.exists():
                dirs = sorted([d for d in output_dir.iterdir() if d.is_dir()], 
                            key=lambda x: x.stat().st_mtime, reverse=True)
                if dirs:
                    data_path = str(dirs[0])
                else:
                    return jsonify({'success': False, 'error': 'No scraped data found'})
            else:
                return jsonify({'success': False, 'error': 'No scraped data found'})
    
    try:
        result = ai_assistant.load_scraped_data(data_path)
        scraper_state['last_output_dir'] = data_path  # Update the last used path
        return jsonify({
            'success': True,
            'posts_loaded': result['posts_count'],
            'summary': result['summary'],
            'data_path': data_path
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/ai/chat/stream', methods=['GET'])
def ai_chat_stream():
    """Stream chat responses from AI"""
    from flask import Response, stream_with_context
    import json
    
    query = request.args.get('query')
    session_id = request.args.get('session_id', 'default')
    
    if not query:
        return jsonify({'success': False, 'error': 'No query provided'})
    
    # Auto-load data if not already loaded
    if not ai_assistant.context_posts:
        if scraper_state['last_output_dir']:
            try:
                ai_assistant.load_scraped_data(scraper_state['last_output_dir'])
            except:
                pass
    
    def generate():
        try:
            # Get streaming response
            stream_response = ai_assistant.chat(query, stream=True)
            
            for chunk in stream_response:
                yield f"data: {json.dumps(chunk)}\n\n"
                
        except Exception as e:
            yield f"data: {json.dumps({'success': False, 'error': str(e)})}\n\n"
    
    response = Response(stream_with_context(generate()), mimetype='text/event-stream')
    response.headers['Cache-Control'] = 'no-cache'
    response.headers['X-Accel-Buffering'] = 'no'
    response.headers['Connection'] = 'keep-alive'
    return response

@app.route('/api/ai/chat', methods=['POST'])
def ai_chat():
    """Chat with AI about the scraped content"""
    data = request.json
    query = data.get('query')
    session_id = data.get('session_id', 'default')
    
    if not query:
        return jsonify({'success': False, 'error': 'No query provided'})
    
    # Auto-load data if not already loaded
    if not ai_assistant.context_posts:
        if scraper_state['last_output_dir']:
            try:
                ai_assistant.load_scraped_data(scraper_state['last_output_dir'])
            except:
                pass  # Continue anyway, the chat will handle the no-data case
    
    try:
        # Get AI response
        response = ai_assistant.chat(query)
        
        # Store in chat history
        if session_id not in chat_histories:
            chat_histories[session_id] = []
        
        chat_histories[session_id].append({
            'role': 'user',
            'content': query,
            'timestamp': datetime.now().isoformat()
        })
        
        chat_histories[session_id].append({
            'role': 'assistant',
            'content': response['answer'],
            'timestamp': datetime.now().isoformat(),
            'tokens': response.get('tokens_used', 0)
        })
        
        return jsonify(response)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/ai/analyze', methods=['POST'])
def ai_analyze():
    """Run specific analysis on the data"""
    data = request.json
    analysis_type = data.get('type', 'themes')
    
    try:
        if analysis_type == 'themes':
            result = ai_assistant.analyze_themes()
        elif analysis_type == 'patterns':
            result = ai_assistant.find_patterns()
        elif analysis_type == 'summary':
            result = ai_assistant.summarize_posts()
        else:
            return jsonify({'success': False, 'error': 'Invalid analysis type'})
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/ai/status')
def ai_status():
    """Get current AI assistant status"""
    return jsonify({
        'has_data': len(ai_assistant.context_posts) > 0,
        'posts_loaded': len(ai_assistant.context_posts),
        'last_data_path': scraper_state.get('last_output_dir'),
        'summary': ai_assistant.context_summary if ai_assistant.context_posts else None
    })

@app.route('/api/ai/report', methods=['POST'])
def ai_generate_report():
    """Generate a comprehensive report"""
    data = request.json
    output_format = data.get('format', 'html')
    
    try:
        report = ai_assistant.generate_report(output_format=output_format)
        
        # Save report to file
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        report_dir = Path('scraper_output/reports')
        report_dir.mkdir(parents=True, exist_ok=True)
        
        if output_format == 'html':
            report_path = report_dir / f'kryptos_report_{timestamp}.html'
        elif output_format == 'markdown':
            report_path = report_dir / f'kryptos_report_{timestamp}.md'
        else:
            report_path = report_dir / f'kryptos_report_{timestamp}.txt'
        
        with open(report_path, 'w', encoding='utf-8') as f:
            f.write(report)
        
        return jsonify({
            'success': True,
            'report': report,
            'file_path': str(report_path),
            'download_url': f'/api/download?file={report_path}'
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/export', methods=['POST'])
def export_data():
    """Export scraped data in various formats"""
    data = request.json
    source_path = data.get('source_path')
    export_format = data.get('format', 'txt')
    
    if not source_path:
        return jsonify({'success': False, 'error': 'No source path provided'})
    
    try:
        source = Path(source_path)
        if not source.exists():
            return jsonify({'success': False, 'error': 'Source path not found'})
        
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        export_dir = Path('scraper_output/exports')
        export_dir.mkdir(parents=True, exist_ok=True)
        
        if export_format == 'txt':
            # Export as plain text
            export_file = export_dir / f'kryptos_export_{timestamp}.txt'
            with open(export_file, 'w', encoding='utf-8') as f:
                f.write(f"Kryptos K4 Reddit Data Export\n")
                f.write(f"Generated: {datetime.now()}\n")
                f.write("="*50 + "\n\n")
                
                # Load and write all posts
                for post in ai_assistant.context_posts:
                    f.write(f"Title: {post.get('title', 'Unknown')}\n")
                    f.write(f"Author: u/{post.get('author', 'Unknown')}\n")
                    f.write(f"Score: {post.get('score', 0)}\n")
                    f.write(f"Content:\n{post.get('body', 'No content')}\n")
                    f.write("-"*50 + "\n\n")
        
        elif export_format == 'json':
            # Export as JSON
            export_file = export_dir / f'kryptos_export_{timestamp}.json'
            with open(export_file, 'w', encoding='utf-8') as f:
                json.dump({
                    'export_date': datetime.now().isoformat(),
                    'posts': ai_assistant.context_posts
                }, f, indent=2)
        
        elif export_format == 'pdf':
            # Export as PDF
            export_file = export_manager.export_to_pdf(ai_assistant.context_posts, 
                                                       f'kryptos_export_{timestamp}.pdf')
        
        elif export_format == 'docx':
            # Export as Word document
            export_file = export_manager.export_to_word(ai_assistant.context_posts,
                                                        f'kryptos_export_{timestamp}.docx')
        
        elif export_format == 'html':
            # Export as HTML (consolidated)
            export_file = export_dir / f'kryptos_export_{timestamp}.html'
            html_content = """<!DOCTYPE html>
<html>
<head>
    <title>Kryptos K4 Reddit Data Export</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; }
        .post { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        h1 { color: #ff4500; }
        h2 { color: #333; }
    </style>
</head>
<body>
    <h1>Kryptos K4 Reddit Data Export</h1>
"""
            for i, post in enumerate(ai_assistant.context_posts, 1):
                html_content += f"""
    <div class="post">
        <h2>{i}. {html.escape(post.get('title', 'Unknown'))}</h2>
        <p><strong>Author:</strong> u/{html.escape(post.get('author', 'Unknown'))} | 
           <strong>Score:</strong> {post.get('score', 0)}</p>
        <p>{html.escape(post.get('body', 'No content'))}</p>
    </div>
"""
            html_content += "</body></html>"
            
            with open(export_file, 'w', encoding='utf-8') as f:
                f.write(html_content)
        
        return jsonify({
            'success': True,
            'export_file': str(export_file),
            'download_url': f'/api/download?file={export_file}'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    print("Starting Reddit Scraper Web UI with AI Assistant...")
    print("Using GPT-5 (gpt-5-2025-08-07) for enhanced analysis")
    print("Open http://localhost:5555 in your browser")
    socketio.run(app, debug=True, port=5555, allow_unsafe_werkzeug=True)