#!/usr/bin/env python3
"""
AI Assistant Module for Reddit Scraper
Integrates OpenAI GPT for analyzing and querying scraped Reddit content
"""

import json
import os
from typing import List, Dict, Any, Optional
from datetime import datetime
import tiktoken
from openai import OpenAI
from pathlib import Path
import re
import html

class RedditAIAssistant:
    """AI Assistant for analyzing scraped Reddit content"""
    
    def __init__(self, api_key: str = None, model: str = "gpt-5-2025-08-07"):
        """
        Initialize the AI Assistant
        
        Args:
            api_key: OpenAI API key (uses env var if not provided)
            model: GPT model to use (default: gpt-5-2025-08-07)
        """
        # Hardcoded API key for development
        self.api_key = api_key or os.environ.get('OPENAI_API_KEY', '')
        self.client = OpenAI(api_key=self.api_key)
        self.model = model
        self.encoding = tiktoken.encoding_for_model("gpt-4")  # Use GPT-4 encoding as fallback
        
        # Context storage
        self.context_posts = []
        self.context_summary = ""
        self.max_context_tokens = 500000  # GPT-5 has much larger context window
        
    def load_scraped_data(self, data_path: str) -> Dict[str, Any]:
        """
        Load scraped Reddit data from various formats
        
        Args:
            data_path: Path to scraped data (directory or file)
            
        Returns:
            Dictionary containing loaded posts and metadata
        """
        path = Path(data_path)
        posts = []
        
        if path.is_dir():
            # Load from HTML files (check both root and posts subdirectory)
            html_files = sorted(path.glob("post_*.html"))
            if not html_files and (path / "posts").exists():
                html_files = sorted((path / "posts").glob("post_*.html"))
            
            for html_file in html_files:
                post_data = self._parse_html_post(html_file)
                if post_data:
                    posts.append(post_data)
            
            # Also check for JSON files
            json_files = sorted(path.glob("post_*.json"))
            if not json_files and (path / "posts").exists():
                json_files = sorted((path / "posts").glob("post_*.json"))
                
            for json_file in json_files:
                with open(json_file, 'r', encoding='utf-8') as f:
                    post_data = json.load(f)
                    posts.append(post_data)
                    
        elif path.suffix == '.json':
            # Load from single JSON file
            with open(path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if isinstance(data, list):
                    posts = data
                else:
                    posts = [data]
                    
        elif path.suffix == '.html':
            # Load from single HTML file
            post_data = self._parse_html_post(path)
            if post_data:
                posts = [post_data]
        
        self.context_posts = posts
        self._generate_context_summary()
        
        return {
            'posts_count': len(posts),
            'posts': posts,
            'summary': self.context_summary
        }
    
    def _parse_html_post(self, html_path: Path) -> Optional[Dict[str, Any]]:
        """Parse HTML file to extract post data with full content and comments"""
        try:
            with open(html_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Extract title
            title_match = re.search(r'<h1[^>]*>(.*?)</h1>', content, re.DOTALL)
            title = html.unescape(title_match.group(1)) if title_match else "Unknown"
            
            # Extract author and metadata
            meta_match = re.search(r'Author: u/(.*?)\s*\|.*?Score: (\d+)', content)
            author = meta_match.group(1) if meta_match else "Unknown"
            score = int(meta_match.group(2)) if meta_match else 0
            
            # Extract content
            content_match = re.search(r'<div class="content">\s*<h2>Content</h2>\s*(.*?)</div>', 
                                    content, re.DOTALL)
            body = html.unescape(content_match.group(1).strip()) if content_match else ""
            
            # Extract all comments with full text
            comments = []
            comment_pattern = r'<div class="comment"[^>]*>\s*<span class="comment-author">u/(.*?)</span>.*?• (\d+) points\s*<div>(.*?)</div>'
            comment_matches = re.finditer(comment_pattern, content, re.DOTALL)
            
            for match in comment_matches:
                comment_author = html.unescape(match.group(1))
                comment_score = int(match.group(2))
                comment_body = html.unescape(match.group(3).strip())
                comments.append({
                    'author': comment_author,
                    'score': comment_score,
                    'body': comment_body
                })
            
            return {
                'title': title,
                'author': author,
                'score': score,
                'body': body,
                'comments': comments,
                'comments_count': len(comments),
                'source_file': str(html_path)
            }
        except Exception as e:
            print(f"Error parsing HTML file {html_path}: {e}")
            return None
    
    def _generate_context_summary(self):
        """Generate a summary of loaded posts for context"""
        if not self.context_posts:
            self.context_summary = "No posts loaded."
            return
        
        total_posts = len(self.context_posts)
        total_comments = sum(p.get('comments_count', 0) for p in self.context_posts)
        
        # Get top topics/titles
        top_posts = sorted(self.context_posts, 
                          key=lambda x: x.get('score', 0), 
                          reverse=True)[:5]
        
        topics = [p.get('title', 'Unknown')[:50] for p in top_posts]
        
        self.context_summary = f"""
        Loaded Reddit Data Summary:
        - Total Posts: {total_posts}
        - Total Comments: {total_comments}
        - Top Topics: {', '.join(topics)}
        - Subreddit: r/KryptosK4 (CIA sculpture puzzle discussion)
        """
    
    def _prepare_context(self, query: str, max_posts: int = 20) -> str:
        """
        Prepare context from loaded posts for the query
        
        Args:
            query: User's query
            max_posts: Maximum number of posts to include in context
            
        Returns:
            Formatted context string
        """
        if not self.context_posts:
            return "No Reddit data loaded. Please load scraped data first."
        
        # Select most relevant posts (for now, just use top scored ones)
        relevant_posts = sorted(self.context_posts, 
                               key=lambda x: x.get('score', 0), 
                               reverse=True)[:max_posts]
        
        # Determine subreddit(s) from posts
        subreddits = set()
        for post in self.context_posts:
            # Try to extract subreddit from source file path or default
            if 'source_file' in post:
                path_parts = post['source_file'].split('/')
                for part in path_parts:
                    if part.startswith('r_') or part in ['news', 'KryptosK4', 'AskReddit']:
                        subreddits.add(part.replace('r_', ''))
        
        subreddit_str = ', '.join(subreddits) if subreddits else "various subreddits"
        
        context_parts = [
            f"You are analyzing Reddit posts from {subreddit_str}.",
            f"Total posts available: {len(self.context_posts)}",
            "\n=== REDDIT POSTS WITH FULL CONTENT ===\n"
        ]
        
        for i, post in enumerate(relevant_posts, 1):
            # Include full post content
            post_text = f"""
Post {i}:
Title: {post.get('title', 'Unknown')}
Author: u/{post.get('author', 'Unknown')}
Score: {post.get('score', 0)}
Content: {post.get('body', 'No content')}
"""
            
            # Include top comments if available
            comments = post.get('comments', [])
            if comments:
                post_text += f"\nTop Comments ({len(comments)} total):\n"
                for j, comment in enumerate(comments[:5], 1):  # Include top 5 comments
                    post_text += f"  Comment {j} by u/{comment.get('author', 'Unknown')} ({comment.get('score', 0)} points):\n"
                    post_text += f"    {comment.get('body', 'No content')}\n"
            else:
                post_text += f"Comments: {post.get('comments_count', 0)} comments\n"
            
            post_text += "---\n"
            context_parts.append(post_text)
        
        context = "\n".join(context_parts)
        
        # Trim context if too long
        tokens = len(self.encoding.encode(context))
        if tokens > self.max_context_tokens:
            # Reduce number of posts
            return self._prepare_context(query, max_posts=max_posts-2)
        
        return context
    
    def chat(self, query: str, temperature: float = 1.0, stream: bool = False) -> Dict[str, Any]:
        """
        Send a query to GPT with Reddit context
        
        Args:
            query: User's question or request
            temperature: GPT temperature parameter
            stream: Whether to stream the response
            
        Returns:
            Dictionary with response and metadata (or generator if streaming)
        """
        try:
            # Prepare context
            context = self._prepare_context(query)
            
            # Create messages
            messages = [
                {
                    "role": "system",
                    "content": """You are an AI assistant specialized in analyzing Reddit content. 
                    You help users understand discussions, trends, sentiment, and key insights from Reddit posts and comments.
                    Provide comprehensive analysis including:
                    - Main themes and topics
                    - Community sentiment and opinions
                    - Key discussions and debates
                    - Notable posts and highly upvoted content
                    - Patterns and trends in the data
                    Format your responses using markdown for better readability."""
                },
                {
                    "role": "user",
                    "content": f"{context}\n\nUser Query: {query}"
                }
            ]
            
            # Get response from GPT-5
            # GPT-5 only supports temperature=1.0 and uses max_completion_tokens
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=1.0,  # GPT-5 only supports default temperature
                max_completion_tokens=8000,  # Updated for GPT-5 API
                stream=stream
            )
            
            if stream:
                # Return a generator for streaming
                def stream_generator():
                    full_response = ""
                    for chunk in response:
                        if chunk.choices[0].delta.content:
                            content = chunk.choices[0].delta.content
                            full_response += content
                            yield {
                                'success': True,
                                'chunk': content,
                                'done': False
                            }
                    yield {
                        'success': True,
                        'chunk': '',
                        'done': True,
                        'full_response': full_response,
                        'model': self.model,
                        'posts_in_context': min(20, len(self.context_posts))
                    }
                return stream_generator()
            else:
                answer = response.choices[0].message.content
                
                return {
                    'success': True,
                    'answer': answer,
                    'model': self.model,
                    'tokens_used': response.usage.total_tokens,
                    'posts_in_context': min(20, len(self.context_posts))
                }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'answer': f"Error: {str(e)}"
            }
    
    def analyze_themes(self) -> Dict[str, Any]:
        """Analyze main themes and topics in the loaded posts"""
        if not self.context_posts:
            return {'success': False, 'error': 'No posts loaded'}
        
        query = """Analyze the main themes and discussion topics in these Reddit posts. 
        Provide in markdown format:
        1. **Top 5 Main Themes** - What are people primarily discussing?
        2. **Community Sentiment** - Overall tone and opinions
        3. **Key Debates** - Major points of disagreement or discussion
        4. **Most Engaged Topics** - Which posts/topics got the most comments and upvotes?
        5. **Emerging Trends** - Any patterns or new topics gaining traction"""
        
        return self.chat(query, temperature=0.3)
    
    def summarize_posts(self, num_posts: int = 5) -> Dict[str, Any]:
        """Generate summaries of top posts"""
        if not self.context_posts:
            return {'success': False, 'error': 'No posts loaded'}
        
        query = f"""Provide summaries of the top {num_posts} most important or engaging posts.
        Format as markdown with:
        - **Post Title**
        - Brief summary of content
        - Key discussion points from comments
        - Why it's significant (high engagement, important topic, etc.)"""
        
        return self.chat(query, temperature=0.5)
    
    def find_patterns(self) -> Dict[str, Any]:
        """Find patterns or connections in the discussions"""
        if not self.context_posts:
            return {'success': False, 'error': 'No posts loaded'}
        
        query = """Identify patterns, recurring themes, or connections between different posts and discussions. 
        Format using markdown and look for:
        1. **Recurring Topics** - What subjects keep coming up?
        2. **Common Opinions** - Shared viewpoints across posts
        3. **Discussion Evolution** - How do conversations develop?
        4. **User Engagement Patterns** - What drives comments and upvotes?
        5. **Content Correlations** - Relationships between different topics"""
        
        return self.chat(query, temperature=0.4)
    
    def generate_report(self, output_format: str = "text") -> str:
        """
        Generate a comprehensive report of the Reddit data
        
        Args:
            output_format: Format for the report (text, html, markdown)
            
        Returns:
            Formatted report string
        """
        if not self.context_posts:
            return "No data loaded for report generation."
        
        # Get various analyses
        themes = self.analyze_themes()
        patterns = self.find_patterns()
        summary = self.summarize_posts()
        
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        if output_format == "markdown":
            report = f"""# Kryptos K4 Reddit Analysis Report
Generated: {timestamp}

## Data Overview
- Total Posts Analyzed: {len(self.context_posts)}
- Subreddit: r/KryptosK4

## Main Themes and Theories
{themes.get('answer', 'Analysis failed')}

## Patterns and Connections
{patterns.get('answer', 'Analysis failed')}

## Top Post Summaries
{summary.get('answer', 'Analysis failed')}

---
*Report generated using OpenAI {self.model}*
"""
        elif output_format == "html":
            report = f"""<!DOCTYPE html>
<html>
<head>
    <title>Kryptos K4 Reddit Analysis Report</title>
    <style>
        body {{ font-family: Arial, sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; }}
        h1 {{ color: #ff4500; }}
        h2 {{ color: #333; border-bottom: 2px solid #ff4500; padding-bottom: 5px; }}
        .section {{ margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 5px; }}
    </style>
</head>
<body>
    <h1>Kryptos K4 Reddit Analysis Report</h1>
    <p>Generated: {timestamp}</p>
    
    <div class="section">
        <h2>Data Overview</h2>
        <ul>
            <li>Total Posts Analyzed: {len(self.context_posts)}</li>
            <li>Subreddit: r/KryptosK4</li>
        </ul>
    </div>
    
    <div class="section">
        <h2>Main Themes and Theories</h2>
        <p>{html.escape(themes.get('answer', 'Analysis failed')).replace(chr(10), '<br>')}</p>
    </div>
    
    <div class="section">
        <h2>Patterns and Connections</h2>
        <p>{html.escape(patterns.get('answer', 'Analysis failed')).replace(chr(10), '<br>')}</p>
    </div>
    
    <div class="section">
        <h2>Top Post Summaries</h2>
        <p>{html.escape(summary.get('answer', 'Analysis failed')).replace(chr(10), '<br>')}</p>
    </div>
    
    <footer>
        <p><em>Report generated using OpenAI {self.model}</em></p>
    </footer>
</body>
</html>"""
        else:  # text format
            report = f"""
KRYPTOS K4 REDDIT ANALYSIS REPORT
Generated: {timestamp}
{'='*50}

DATA OVERVIEW
- Total Posts Analyzed: {len(self.context_posts)}
- Subreddit: r/KryptosK4

MAIN THEMES AND THEORIES
{'='*50}
{themes.get('answer', 'Analysis failed')}

PATTERNS AND CONNECTIONS
{'='*50}
{patterns.get('answer', 'Analysis failed')}

TOP POST SUMMARIES
{'='*50}
{summary.get('answer', 'Analysis failed')}

{'='*50}
Report generated using OpenAI {self.model}
"""
        
        return report


# Example usage and testing
if __name__ == "__main__":
    # Initialize the AI assistant with GPT-5
    assistant = RedditAIAssistant()  # Uses the hardcoded API key
    
    # Load scraped data (example paths)
    # data = assistant.load_scraped_data("scraper_output/KryptosK4_20240101_120000")
    # data = assistant.load_scraped_data("archived_scripts/kryptosk4_archive")
    
    # Example: Load from the archived data
    data = assistant.load_scraped_data("archived_scripts/kryptosk4_archive")
    print(f"Loaded {data['posts_count']} posts")
    print(data['summary'])
    
    # Example queries
    print("\n" + "="*50)
    print("EXAMPLE AI INTERACTIONS")
    print("="*50)
    
    # Ask a question
    response = assistant.chat("What are the main theories about solving K4?")
    if response['success']:
        print(f"\nQ: What are the main theories about solving K4?")
        print(f"A: {response['answer']}")
    
    # Generate a report
    print("\n" + "="*50)
    print("GENERATING REPORT...")
    print("="*50)
    report = assistant.generate_report(output_format="text")
    print(report[:1000] + "...")  # Print first 1000 chars