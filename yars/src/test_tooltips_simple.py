#!/usr/bin/env python3
"""
Simple test script for the tooltip converter without requiring external APIs
"""

from markdown_tooltip_converter import MarkdownTooltipConverter
import json
import webbrowser
import os

def create_demo_analysis():
    """Create a demo analysis with tooltips"""
    
    # Create sample AI response with post references
    sample_analysis = """
# Reddit User Analysis Report

## 1. Personality Traits

The user exhibits strong analytical thinking and problem-solving abilities. They demonstrate patience when explaining complex topics (Post 1, Post 3) and show genuine interest in helping others understand technical concepts (Post 5, Post 7). Their responses indicate a methodical approach to debugging (Post 9) and a preference for evidence-based solutions (Post 11, Post 12).

## 2. Interests & Passions

Based on their activity, the user's primary interests include:

- **Programming & Development**: Active in Python (Post 2, Post 4) and JavaScript (Post 6) communities
- **Data Science & ML**: Engages in machine learning discussions (Post 8, Post 10)
- **Open Source**: Contributes to open source projects (Post 13, Post 14)
- **Technology News**: Follows and discusses latest tech trends (Post 15, Post 16)

## 3. Communication Style

The user maintains a professional and educational tone throughout their interactions. Key characteristics include:

- Provides detailed explanations with examples (Post 17, Post 18)
- Uses code snippets to illustrate points (Post 19)
- Offers constructive feedback (Post 20, Post 21)
- Asks clarifying questions before providing solutions (Post 22)

## 4. Social Behavior

The user is collaborative and community-oriented:

- Actively helps beginners with patience (Post 23, Post 24)
- Engages in thoughtful technical discussions (Post 25, Post 26)
- Shares useful resources and documentation (Post 27)
- Acknowledges when they don't know something (Post 28)

## 5. Recurring Themes

Several patterns emerge from the user's activity:

- **Best Practices Advocacy**: Consistently promotes clean code and proper documentation (Post 29, Post 30)
- **Learning Mindset**: Shows continuous learning and curiosity (Post 31, Post 32)
- **Problem-Solving Focus**: Systematic approach to debugging and optimization (Post 33, Post 34)
- **Community Building**: Encourages positive discussions and knowledge sharing (Post 35)

## Summary

This user is a valuable community member who combines technical expertise with strong communication skills. They contribute meaningfully to discussions while maintaining a helpful and professional demeanor throughout their interactions.
"""
    
    # Create realistic post metadata
    post_metadata = [
        {'number': 1, 'title': 'How do I optimize this Python loop?', 'subreddit': 'learnpython', 
         'content': "You can use list comprehension for better performance. Here's an example: [x*2 for x in range(100)] is faster than a traditional for loop...", 
         'url': 'https://reddit.com/r/learnpython/comments/abc123', 'score': 45, 'created': '2024-01-15 14:30'},
        
        {'number': 2, 'title': 'Best Python IDE for beginners?', 'subreddit': 'Python', 
         'content': "I'd recommend starting with PyCharm Community Edition or VS Code with Python extension. Both are free and have excellent debugging tools...", 
         'url': 'https://reddit.com/r/Python/comments/def456', 'score': 32, 'created': '2024-01-14 10:15'},
        
        {'number': 3, 'title': 'Explain async/await like I\'m five', 'subreddit': 'explainlikeimfive', 
         'content': "Think of it like a restaurant. When you order food, you don't stand at the kitchen door waiting. You sit down and do other things while the food is being prepared...", 
         'url': 'https://reddit.com/r/eli5/comments/ghi789', 'score': 128, 'created': '2024-01-13 16:45'},
        
        {'number': 4, 'title': 'Python vs JavaScript for web scraping', 'subreddit': 'webdev', 
         'content': "Python with BeautifulSoup or Scrapy is generally easier for beginners. JavaScript with Puppeteer is better for dynamic sites that require browser rendering...", 
         'url': 'https://reddit.com/r/webdev/comments/jkl012', 'score': 67, 'created': '2024-01-12 09:20'},
        
        {'number': 5, 'title': 'Why does my code throw IndexError?', 'subreddit': 'learnprogramming', 
         'content': "IndexError happens when you try to access a list element that doesn't exist. Check your loop conditions - are you going beyond the list length?...", 
         'url': 'https://reddit.com/r/learnprogramming/comments/mno345', 'score': 23, 'created': '2024-01-11 11:30'},
    ]
    
    # Add more metadata entries
    subreddits = ['Python', 'datascience', 'MachineLearning', 'javascript', 'webdev', 'programming', 'opensource']
    topics = [
        'Database optimization techniques',
        'React vs Vue comparison',
        'Machine learning model deployment',
        'Git workflow best practices',
        'API design principles',
        'Code review checklist',
        'Testing strategies',
        'Docker containerization',
        'CI/CD pipeline setup',
        'Security best practices',
        'Performance profiling',
        'Debugging techniques',
        'Documentation standards',
        'Refactoring patterns',
        'Algorithm complexity',
        'Data structure choices',
        'Framework comparisons',
        'Cloud deployment options',
        'Microservices architecture',
        'State management patterns',
        'Error handling strategies',
        'Logging best practices',
        'Code organization tips',
        'Version control tips',
        'Open source contribution',
        'Learning resources',
        'Career advice',
        'Interview preparation',
        'Project ideas',
        'Tool recommendations'
    ]
    
    for i in range(6, 36):
        post_metadata.append({
            'number': i,
            'title': topics[(i-6) % len(topics)],
            'subreddit': subreddits[i % len(subreddits)],
            'content': f'This is a detailed response about {topics[(i-6) % len(topics)].lower()}. '
                      f'The user provides helpful insights and practical examples to illustrate the concepts...',
            'url': f'https://reddit.com/r/{subreddits[i % len(subreddits)]}/comments/post{i}',
            'score': 10 + (i * 2),
            'created': f'2024-01-{(i % 28) + 1:02d} {10 + (i % 14):02d}:30'
        })
    
    return sample_analysis, post_metadata

def main():
    print("🚀 Reddit User Analysis - Tooltip Demo")
    print("=" * 50)
    
    # Generate demo content
    print("📝 Creating demo analysis with post references...")
    analysis_text, metadata = create_demo_analysis()
    
    # Create converter
    converter = MarkdownTooltipConverter(metadata)
    
    # Generate HTML with tooltips
    output_file = 'demo_analysis_with_tooltips.html'
    converter.save_html(analysis_text, output_file, 'Reddit User Analysis - Demo')
    
    print(f"✅ HTML file created: {output_file}")
    print(f"📊 Total posts referenced: {len(metadata)}")
    
    # Save metadata for reference
    with open('demo_metadata.json', 'w', encoding='utf-8') as f:
        json.dump(metadata, f, indent=2)
    print(f"💾 Metadata saved: demo_metadata.json")
    
    # Try to open in browser
    full_path = os.path.abspath(output_file)
    print(f"\n🌐 Opening in browser: {full_path}")
    try:
        webbrowser.open(f'file://{full_path}')
        print("✨ Browser opened successfully!")
    except:
        print("⚠️  Please open the file manually in your browser")
    
    print("\n📌 Features to try:")
    print("  • Hover over the numbered circles to see post details")
    print("  • Click on the circles to open the post on Reddit")
    print("  • Notice how the tooltips show title, subreddit, date, and content preview")
    print("  • The tooltips are styled with Reddit's color scheme")

if __name__ == "__main__":
    main()