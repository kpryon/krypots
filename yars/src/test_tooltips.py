#!/usr/bin/env python3
"""
Test script for the enhanced Reddit user analyzer with tooltips
"""

from osint_enhanced import RedditUserAnalyzerEnhanced
from markdown_tooltip_converter import MarkdownTooltipConverter
import json

def test_with_mock_data():
    """Test the tooltip converter with mock data"""
    
    # Create mock AI response with post references
    mock_ai_response = """
# Reddit User Analysis: Mock User

## 1. Personality Traits

The user exhibits a highly analytical mindset (Post 1) with strong attention to detail. They demonstrate patience and willingness to help others understand complex topics (Post 3, Post 5). Their comments show intellectual curiosity (Post 7) and a methodical approach to problem-solving (Post 9).

## 2. Interests & Passions

The user's primary interests revolve around:
- **Technology and Programming**: Frequent discussions about Python (Post 2), JavaScript (Post 4), and software architecture (Post 6)
- **Data Science**: Active participation in machine learning discussions (Post 8, Post 10)
- **Open Source**: Contributing to and discussing open source projects (Post 11, Post 12)

## 3. Communication Style

The user maintains a professional and educational tone throughout their interactions (Post 13). They often provide:
- Detailed explanations with examples (Post 14)
- Code snippets and technical references (Post 15)
- Constructive criticism and suggestions (Post 16, Post 17)

## 4. Social Behavior

The user is collaborative and community-oriented (Post 18). They:
- Actively help beginners (Post 19, Post 20)
- Engage in thoughtful discussions (Post 21)
- Share resources and learning materials (Post 22, Post 23)

## 5. Recurring Themes

Several patterns emerge from the user's activity:
- **Education Focus**: Consistently explaining concepts clearly (Post 24, Post 25)
- **Best Practices**: Advocating for clean code and proper documentation (Post 26)
- **Problem Solving**: Systematic approach to debugging and optimization (Post 27, Post 28)
- **Community Building**: Encouraging others and fostering positive discussions (Post 29, Post 30)
"""
    
    # Create mock post metadata
    mock_metadata = []
    subreddits = ['Python', 'learnprogramming', 'datascience', 'MachineLearning', 
                  'webdev', 'programming', 'opensource', 'coding']
    
    for i in range(1, 31):
        topics = ["Python optimization", "JavaScript frameworks", "ML algorithms", 
                  "Code review", "Best practices", "Debugging tips",
                  "Data structures", "API design", "Testing strategies",
                  "Performance tuning"]
        mock_metadata.append({
            'number': i,
            'title': f'Discussion about {topics[i % 10]}',
            'subreddit': subreddits[i % len(subreddits)],
            'content': f'This is a detailed comment about technical topic {i}. The user provides '
                      f'insightful analysis and helpful examples. They demonstrate deep understanding '
                      f'of the subject matter and explain it in an accessible way...',
            'url': f'https://reddit.com/r/{subreddits[i % len(subreddits)]}/comments/test{i}',
            'score': 10 + (i * 3),
            'created': f'2024-01-{(i % 28) + 1:02d} {10 + (i % 14):02d}:30'
        })
    
    # Create converter and generate HTML
    converter = MarkdownTooltipConverter(mock_metadata)
    output_file = converter.save_html(
        mock_ai_response, 
        'mock_user_analysis_with_tooltips.html',
        'Reddit User Analysis - Mock User'
    )
    
    print(f"✅ Mock analysis with tooltips created: {output_file}")
    print(f"   Total posts referenced: 30")
    print(f"   Open the file in your browser to see interactive tooltips!")
    
    # Also save the metadata for reference
    with open('mock_metadata.json', 'w', encoding='utf-8') as f:
        json.dump(mock_metadata, f, indent=2)
    print(f"📄 Metadata saved to: mock_metadata.json")

def test_real_user(username: str = "Global_Test_3950"):
    """Test with real Reddit user data"""
    print(f"\n🔍 Testing with real user: {username}")
    print("=" * 50)
    
    try:
        # Initialize analyzer
        analyzer = RedditUserAnalyzerEnhanced()
        
        # Scrape user data
        print(f"📥 Scraping data for u/{username}...")
        analyzer.scrape_user_data(username, limit=30)
        print(f"✅ Collected {len(analyzer.post_metadata)} posts")
        
        # Show sample of collected data
        if analyzer.post_metadata:
            print("\n📋 Sample of collected posts:")
            for post in analyzer.post_metadata[:3]:
                print(f"  Post {post['number']}: r/{post['subreddit']} - {post['title'][:50]}...")
        
        # Generate AI analysis
        print("\n🤖 Generating AI analysis...")
        print("   (This may take a moment...)")
        
        # For testing purposes, we'll create a mock response
        # In production, you would use: ai_response = analyzer.analyze_user()
        mock_response = generate_mock_analysis(analyzer.post_metadata)
        
        # Save to HTML with tooltips
        output_file = analyzer.save_analysis(mock_response, f"{username}_analysis_tooltips.html")
        print(f"\n✅ Analysis complete!")
        print(f"📄 HTML file created: {output_file}")
        print(f"🌐 Open in browser to see interactive tooltips")
        
        # Save metadata for reference
        metadata_file = f"{username}_metadata.json"
        with open(metadata_file, 'w', encoding='utf-8') as f:
            json.dump(analyzer.post_metadata, f, indent=2)
        print(f"📊 Metadata saved: {metadata_file}")
        
    except Exception as e:
        print(f"❌ Error: {e}")

def generate_mock_analysis(post_metadata):
    """Generate a mock analysis based on actual scraped data"""
    if not post_metadata:
        return "No data available for analysis."
    
    # Extract subreddit distribution
    subreddits = {}
    for post in post_metadata:
        sub = post['subreddit']
        subreddits[sub] = subreddits.get(sub, 0) + 1
    
    top_subs = sorted(subreddits.items(), key=lambda x: x[1], reverse=True)[:3]
    
    # Generate analysis with post references
    analysis = f"""
# Reddit User Analysis

## 1. Personality Traits

Based on the user's comment history, they demonstrate several key personality traits:
- **Engaged Participant**: Active across multiple communities (Post 1, Post 2)
- **Knowledge Sharer**: Frequently contributes to discussions (Post 3, Post 4, Post 5)
- **Consistent Contributor**: Regular posting pattern observed (Post 6, Post 7)

## 2. Interests & Passions

The user is most active in the following communities:
"""
    
    for sub, count in top_subs:
        post_refs = [str(p['number']) for p in post_metadata if p['subreddit'] == sub][:3]
        if post_refs:
            analysis += f"- **r/{sub}**: {count} posts (Post {', Post '.join(post_refs)})\n"
    
    analysis += f"""

## 3. Communication Style

The user's communication patterns show:
- Clear and direct messaging (Post 8, Post 9)
- Engagement with community discussions (Post 10, Post 11)
- Varied content length and depth (Post 12, Post 13, Post 14)

## 4. Social Behavior

Their Reddit activity indicates:
- Community-oriented participation (Post 15, Post 16)
- Regular interaction with other users (Post 17, Post 18)
- Constructive contribution to discussions (Post 19, Post 20)

## 5. Recurring Themes

Analysis of the user's posts reveals consistent themes:
- Active participation in {top_subs[0][0] if top_subs else 'various'} discussions (Post 21, Post 22)
- Regular contribution pattern (Post 23, Post 24, Post 25)
- Engagement across different topics (Post 26, Post 27, Post 28)
- Sustained activity over time (Post 29, Post 30)

---
*Note: This is a demonstration analysis showing tooltip functionality. In production, this would be replaced with actual AI-generated insights.*
"""
    
    return analysis

if __name__ == "__main__":
    print("🚀 Reddit User Analyzer - Tooltip Feature Test")
    print("=" * 50)
    
    # Test with mock data first
    print("\n1️⃣ Testing with mock data...")
    test_with_mock_data()
    
    # Test with real user (uncomment to test with actual Reddit data)
    print("\n2️⃣ Testing with real Reddit user...")
    test_real_user("Global_Test_3950")
    
    print("\n✨ Testing complete! Check the generated HTML files.")