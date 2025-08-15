import re
import json
import html
from datetime import datetime
from typing import List, Dict, Optional

class MarkdownTooltipConverter:
    """Convert markdown with (Post n) references to HTML with interactive tooltips"""
    
    def __init__(self, post_metadata: Optional[List[Dict]] = None):
        """
        Initialize converter with optional post metadata.
        
        Args:
            post_metadata: List of dictionaries containing post information:
                - number: Post number
                - title: Post title
                - subreddit: Subreddit name
                - content: Post content (excerpt)
                - url: Reddit URL
                - score: Post score
                - created: Creation date
        """
        self.post_metadata = post_metadata or []
        
    def add_post_metadata(self, number: int, title: str, subreddit: str, 
                          content: str, url: str, score: int = 0, 
                          created: str = "Unknown"):
        """Add metadata for a single post"""
        self.post_metadata.append({
            'number': number,
            'title': title,
            'subreddit': subreddit,
            'content': content[:200] + '...' if len(content) > 200 else content,
            'url': url,
            'score': score,
            'created': created
        })
    
    def load_metadata_from_json(self, json_file: str):
        """Load post metadata from a JSON file"""
        with open(json_file, 'r', encoding='utf-8') as f:
            self.post_metadata = json.load(f)
    
    def extract_metadata_from_yars(self, yars_data: List[Dict]):
        """Extract metadata from YARS scraper output"""
        post_counter = 1
        self.post_metadata = []
        
        for item in yars_data:
            if item.get('type') == 'comment':
                self.add_post_metadata(
                    number=post_counter,
                    title=item.get('link_title', 'No title'),
                    subreddit=item.get('subreddit', 'Unknown'),
                    content=item.get('body', ''),
                    url=f"https://reddit.com{item.get('permalink', '')}",
                    score=item.get('score', 0),
                    created=datetime.fromtimestamp(item.get('created', 0)).strftime('%Y-%m-%d %H:%M') 
                            if item.get('created') else 'Unknown'
                )
                post_counter += 1
    
    def get_css(self) -> str:
        """Get the CSS styles for tooltips"""
        return """
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
                background: #f5f5f5;
            }
            
            .container {
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            
            h1, h2, h3 {
                color: #444;
            }
            
            h1 {
                color: #ff4500;
                border-bottom: 2px solid #ff4500;
                padding-bottom: 10px;
            }
            
            .post-reference {
                position: relative;
                display: inline-block;
                margin: 0 3px;
            }
            
            .post-circle {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 22px;
                height: 22px;
                background: #ff4500;
                color: white;
                border-radius: 50%;
                font-size: 12px;
                font-weight: bold;
                cursor: pointer;
                text-decoration: none;
                transition: all 0.3s ease;
                vertical-align: middle;
            }
            
            .post-circle:hover {
                background: #ff6832;
                transform: scale(1.1);
            }
            
            .tooltip {
                visibility: hidden;
                position: absolute;
                bottom: 125%;
                left: 50%;
                transform: translateX(-50%);
                width: 320px;
                background: #2c2c2c;
                color: white;
                padding: 15px;
                border-radius: 8px;
                font-size: 14px;
                z-index: 1000;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                opacity: 0;
                transition: opacity 0.3s;
                pointer-events: none;
            }
            
            .tooltip::after {
                content: "";
                position: absolute;
                top: 100%;
                left: 50%;
                margin-left: -6px;
                border-width: 6px;
                border-style: solid;
                border-color: #2c2c2c transparent transparent transparent;
            }
            
            .post-reference:hover .tooltip {
                visibility: visible;
                opacity: 1;
            }
            
            .tooltip-title {
                font-weight: bold;
                color: #ff9966;
                margin-bottom: 10px;
                padding-bottom: 8px;
                border-bottom: 1px solid #444;
                font-size: 15px;
            }
            
            .tooltip-meta {
                font-size: 12px;
                color: #bbb;
                margin-bottom: 8px;
            }
            
            .tooltip-meta .subreddit {
                color: #ff9966;
                font-weight: 500;
            }
            
            .tooltip-content {
                margin-top: 10px;
                line-height: 1.4;
                color: #e0e0e0;
                font-size: 13px;
            }
            
            .tooltip-link {
                color: #66b3ff;
                text-decoration: none;
                font-size: 12px;
                margin-top: 10px;
                display: inline-block;
                font-weight: 500;
            }
            
            .tooltip-link:hover {
                color: #99ccff;
                text-decoration: underline;
            }
            
            p {
                margin: 15px 0;
                text-align: justify;
            }
            
            .timestamp {
                color: #999;
                font-size: 12px;
                text-align: right;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #eee;
            }
            
            /* Dark mode support */
            @media (prefers-color-scheme: dark) {
                body {
                    background: #1a1a1a;
                    color: #e0e0e0;
                }
                
                .container {
                    background: #2c2c2c;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.5);
                }
                
                h1, h2, h3 {
                    color: #e0e0e0;
                }
                
                .tooltip {
                    background: #1a1a1a;
                    border: 1px solid #444;
                }
                
                .tooltip::after {
                    border-color: #1a1a1a transparent transparent transparent;
                }
            }
        </style>
        """
    
    def create_tooltip_html(self, post_num: int) -> str:
        """Create HTML for a single tooltip"""
        post = next((p for p in self.post_metadata if p['number'] == post_num), None)
        
        if not post:
            # Fallback if post not found
            return f'<span class="post-reference"><span class="post-circle">{post_num}</span></span>'
        
        return f'''
        <span class="post-reference">
            <a href="{html.escape(post['url'])}" target="_blank" class="post-circle" title="Click to view post">{post_num}</a>
            <div class="tooltip">
                <div class="tooltip-title">{html.escape(post['title'])}</div>
                <div class="tooltip-meta">
                    <span class="subreddit">r/{html.escape(post['subreddit'])}</span> • 
                    {post['created']} • 
                    Score: {post['score']}
                </div>
                <div class="tooltip-content">{html.escape(post['content'])}</div>
                <a href="{html.escape(post['url'])}" target="_blank" class="tooltip-link">View on Reddit →</a>
            </div>
        </span>
        '''
    
    def convert_markdown_to_html(self, markdown_text: str) -> str:
        """Convert markdown text to HTML with tooltips"""
        html_content = markdown_text
        
        # Escape HTML first
        html_content = html.escape(html_content)
        
        # Convert headers
        html_content = re.sub(r'^### (.+)$', r'<h3>\1</h3>', html_content, flags=re.MULTILINE)
        html_content = re.sub(r'^## (.+)$', r'<h2>\1</h2>', html_content, flags=re.MULTILINE)
        html_content = re.sub(r'^# (.+)$', r'<h1>\1</h1>', html_content, flags=re.MULTILINE)
        
        # Convert bold and italic
        html_content = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', html_content)
        html_content = re.sub(r'\*(.+?)\*', r'<em>\1</em>', html_content)
        
        # Convert bullet points
        html_content = re.sub(r'^- (.+)$', r'<li>\1</li>', html_content, flags=re.MULTILINE)
        html_content = re.sub(r'(<li>.*</li>\n)+', r'<ul>\g<0></ul>', html_content, flags=re.MULTILINE)
        
        # Convert numbered lists
        html_content = re.sub(r'^\d+\. (.+)$', r'<li>\1</li>', html_content, flags=re.MULTILINE)
        
        # Replace (Post n) references with interactive tooltips
        def replace_post_reference(match):
            post_num = int(match.group(1))
            return self.create_tooltip_html(post_num)
        
        html_content = re.sub(r'\(Post (\d+)\)', replace_post_reference, html_content)
        
        # Convert paragraphs (do this last)
        paragraphs = html_content.split('\n\n')
        html_content = ''.join([
            f'<p>{p.strip()}</p>' 
            if p.strip() and not re.match(r'^<[hul]', p.strip()) 
            else p 
            for p in paragraphs
        ])
        
        return html_content
    
    def create_full_html(self, markdown_text: str, title: str = "Reddit User Analysis") -> str:
        """Create a complete HTML document from markdown"""
        html_content = self.convert_markdown_to_html(markdown_text)
        
        template = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{html.escape(title)}</title>
    {self.get_css()}
</head>
<body>
    <div class="container">
        {html_content}
        <div class="timestamp">Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</div>
    </div>
</body>
</html>
"""
        return template
    
    def save_html(self, markdown_text: str, output_file: str, title: str = "Reddit User Analysis"):
        """Save markdown as HTML with tooltips"""
        html_content = self.create_full_html(markdown_text, title)
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        return output_file


# Example usage
if __name__ == "__main__":
    # Example markdown with post references
    example_markdown = """
# User Analysis Report

## Personality Traits
The user demonstrates strong technical knowledge (Post 1) and frequently engages in helpful discussions (Post 3, Post 5). 
They show patience when explaining complex topics (Post 7) and maintain a professional tone throughout their interactions.

## Interests & Passions
Primary interests include programming (Post 2, Post 4), with a particular focus on Python development (Post 6). 
The user is also active in gaming communities (Post 8, Post 9) and shows interest in technology news (Post 10).

## Communication Style
The user typically provides detailed, well-structured responses (Post 11, Post 12) and often includes 
code examples or technical references (Post 13). They maintain a helpful and educational tone (Post 14, Post 15).
"""
    
    # Example post metadata
    example_metadata = [
        {
            'number': 1,
            'title': 'How to optimize Python code for better performance',
            'subreddit': 'Python',
            'content': 'Great question! Here are several ways to optimize Python code performance...',
            'url': 'https://reddit.com/r/Python/comments/example1',
            'score': 42,
            'created': '2024-01-15 14:30'
        },
        {
            'number': 2,
            'title': 'Best practices for async programming',
            'subreddit': 'learnprogramming',
            'content': 'Async programming can be tricky. Here\'s what I\'ve learned...',
            'url': 'https://reddit.com/r/learnprogramming/comments/example2',
            'score': 28,
            'created': '2024-01-14 10:15'
        }
        # Add more metadata as needed
    ]
    
    # Create converter and generate HTML
    converter = MarkdownTooltipConverter(example_metadata)
    
    # Add more posts programmatically if needed
    for i in range(3, 16):
        converter.add_post_metadata(
            number=i,
            title=f'Example post title {i}',
            subreddit='programming',
            content=f'This is example content for post {i}. It contains interesting discussion...',
            url=f'https://reddit.com/r/programming/comments/example{i}',
            score=10 + i,
            created=f'2024-01-{10+i%20:02d} 12:00'
        )
    
    # Save to HTML file
    output_file = converter.save_html(example_markdown, 'example_analysis.html')
    print(f"HTML file with tooltips created: {output_file}")