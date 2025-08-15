from yars.yars import YARS
from meta_ai_api import MetaAI
import json
import re
from datetime import datetime
import html

class RedditUserAnalyzerEnhanced:
    def __init__(self):
        self.miner = YARS()
        self.ai = MetaAI()
        self.data = []
        self.post_metadata = []  # Store full post information for tooltips
        
    def scrape_user_data(self, username, limit=30):
        user_data = self.miner.scrape_user_data(username, limit)
        post_counter = 1
        
        for item in user_data:
            if item['type'] == 'comment':
                # Store formatted data for AI prompt
                body_text = item['body'].replace('\n', ' <line gap> ')
                self.data.append(f"Post {post_counter}: {item['subreddit']} > {body_text}")
                
                # Store metadata for tooltips
                post_info = {
                    'number': post_counter,
                    'subreddit': item.get('subreddit', 'Unknown'),
                    'title': item.get('link_title', 'No title'),
                    'content': item.get('body', '')[:200] + '...' if len(item.get('body', '')) > 200 else item.get('body', ''),
                    'url': f"https://reddit.com{item.get('permalink', '')}",
                    'score': item.get('score', 0),
                    'created': datetime.fromtimestamp(item.get('created', 0)).strftime('%Y-%m-%d %H:%M') if item.get('created') else 'Unknown'
                }
                self.post_metadata.append(post_info)
                post_counter += 1
    
    def generate_ai_prompt(self):
        prompt_template = """
You are an AI assistant specialized in analyzing Reddit user data. Your task is to analyze the given user's comment history and provide insights into their personality, interests, and behavior.

IMPORTANT: When referencing specific posts in your analysis, use the format (Post n) where n is the post number. For example: "The user shows technical expertise (Post 3) and frequently discusses programming (Post 7, Post 12)."

Given the user's comment history, please provide an analysis focusing on the following aspects:

1. Personality Traits: Identify key personality traits based on the user's comments. Reference specific posts using (Post n) format.
2. Interests & Passions: Determine the user's main interests and passions from their subreddit choices and comment content. Cite examples with (Post n).
3. Communication Style: Describe how the user typically engages with others on Reddit, with examples (Post n).
4. Social Behavior: Infer the user's social interaction tendencies on the platform, citing specific instances (Post n).
5. Recurring Themes: Identify any patterns or repeated themes in the user's comments with post references (Post n).

For each aspect, provide a concise analysis supported by specific examples from the user's comment history using the (Post n) format. Limit your total response to approximately 500 words.

User's comment history:
"""
        # Add the scraped data to the prompt
        prompt_template += "\n".join(self.data)
        
        return prompt_template
    
    def analyze_user(self):
        prompt = self.generate_ai_prompt()
        return self.ai.prompt(message=prompt)
    
    def convert_to_html_with_tooltips(self, ai_response):
        """Convert AI response markdown to HTML with interactive tooltips"""
        
        # HTML template with CSS for tooltips
        html_template = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reddit User Analysis</title>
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
        
        h1 {
            color: #ff4500;
            border-bottom: 2px solid #ff4500;
            padding-bottom: 10px;
        }
        
        h2 {
            color: #444;
            margin-top: 25px;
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
            width: 300px;
            background: #333;
            color: white;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            opacity: 0;
            transition: opacity 0.3s;
        }
        
        .tooltip::after {
            content: "";
            position: absolute;
            top: 100%;
            left: 50%;
            margin-left: -5px;
            border-width: 5px;
            border-style: solid;
            border-color: #333 transparent transparent transparent;
        }
        
        .post-reference:hover .tooltip {
            visibility: visible;
            opacity: 1;
        }
        
        .tooltip-title {
            font-weight: bold;
            color: #ff9966;
            margin-bottom: 8px;
            padding-bottom: 5px;
            border-bottom: 1px solid #555;
        }
        
        .tooltip-meta {
            font-size: 12px;
            color: #aaa;
            margin-bottom: 5px;
        }
        
        .tooltip-content {
            margin-top: 8px;
            line-height: 1.4;
        }
        
        .tooltip-link {
            color: #ff9966;
            text-decoration: none;
            font-size: 11px;
            margin-top: 8px;
            display: inline-block;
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
    </style>
</head>
<body>
    <div class="container">
        <h1>Reddit User Analysis</h1>
        {content}
        <div class="timestamp">Generated: {timestamp}</div>
    </div>
</body>
</html>
"""
        
        # Convert markdown to HTML with basic formatting
        html_content = ai_response
        
        # Convert headers
        html_content = re.sub(r'^### (.+)$', r'<h3>\1</h3>', html_content, flags=re.MULTILINE)
        html_content = re.sub(r'^## (.+)$', r'<h2>\1</h2>', html_content, flags=re.MULTILINE)
        html_content = re.sub(r'^# (.+)$', r'<h1>\1</h1>', html_content, flags=re.MULTILINE)
        
        # Convert bold and italic
        html_content = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', html_content)
        html_content = re.sub(r'\*(.+?)\*', r'<em>\1</em>', html_content)
        
        # Convert paragraphs
        paragraphs = html_content.split('\n\n')
        html_content = ''.join([f'<p>{p.strip()}</p>' if p.strip() and not p.strip().startswith('<h') else p 
                                for p in paragraphs])
        
        # Replace (Post n) references with interactive tooltips
        def create_tooltip(match):
            post_num = int(match.group(1))
            
            # Find the corresponding post metadata
            post = next((p for p in self.post_metadata if p['number'] == post_num), None)
            
            if post:
                tooltip_html = f'''
                <span class="post-reference">
                    <a href="{html.escape(post['url'])}" target="_blank" class="post-circle" title="Click to view post">{post_num}</a>
                    <div class="tooltip">
                        <div class="tooltip-title">{html.escape(post['title'])}</div>
                        <div class="tooltip-meta">
                            r/{html.escape(post['subreddit'])} • {post['created']} • Score: {post['score']}
                        </div>
                        <div class="tooltip-content">{html.escape(post['content'])}</div>
                        <a href="{html.escape(post['url'])}" target="_blank" class="tooltip-link">Open in Reddit →</a>
                    </div>
                </span>
                '''
                return tooltip_html
            else:
                # Fallback if post not found
                return f'<span class="post-reference"><span class="post-circle">{post_num}</span></span>'
        
        # Replace all (Post n) patterns with tooltips
        html_content = re.sub(r'\(Post (\d+)\)', create_tooltip, html_content)
        
        # Fill in the template
        final_html = html_template.format(
            content=html_content,
            timestamp=datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        )
        
        return final_html
    
    def save_analysis(self, ai_response, filename="user_analysis.html"):
        """Save the analysis with interactive tooltips to an HTML file"""
        html_content = self.convert_to_html_with_tooltips(ai_response)
        
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        print(f"Analysis saved to {filename}")
        return filename


if __name__ == "__main__":
    analyzer = RedditUserAnalyzerEnhanced()
    
    # Scrape user data
    username = "Global_Test_3950"
    print(f"Scraping data for user: {username}")
    analyzer.scrape_user_data(username, limit=30)
    
    print(f"Collected {len(analyzer.post_metadata)} posts")
    
    # Analyze with AI
    print("Generating AI analysis...")
    ai_response = analyzer.analyze_user()
    
    # Save to HTML with tooltips
    output_file = analyzer.save_analysis(ai_response, f"{username}_analysis.html")
    print(f"Analysis complete! Open {output_file} in your browser to view the interactive report.")