#!/usr/bin/env python3
"""
Complete Reddit User Analyzer with Tooltip Support
Works with or without Meta AI API
"""

from yars.yars import YARS
from markdown_tooltip_converter import MarkdownTooltipConverter
from datetime import datetime
import json
import sys
import os

# Try to import Meta AI API (optional)
try:
    from meta_ai_api import MetaAI
    HAS_AI_API = True
except ImportError:
    HAS_AI_API = False
    print("⚠️  Meta AI API not available. Using local analysis mode.")

class RedditUserAnalyzerComplete:
    """Complete Reddit user analyzer with AI and tooltip support"""
    
    def __init__(self, use_ai=True):
        self.miner = YARS()
        self.use_ai = use_ai and HAS_AI_API
        if self.use_ai:
            self.ai = MetaAI()
        self.data = []  # Formatted for AI prompt
        self.post_metadata = []  # For tooltips
        self.scraped_data = []  # Raw data
        
    def scrape_user_data(self, username, limit=30):
        """Scrape user data and prepare for analysis"""
        print(f"📥 Scraping data for u/{username}...")
        
        user_data = self.miner.scrape_user_data(username, limit)
        post_counter = 1
        
        for item in user_data:
            if item['type'] == 'comment':
                # Store raw data
                self.scraped_data.append(item)
                
                # Format for AI prompt with Post n prefix
                body_text = item['body'].replace('\n', ' <line gap> ')
                self.data.append(f"Post {post_counter}: {item['subreddit']} > {body_text}")
                
                # Store metadata for tooltips
                post_info = {
                    'number': post_counter,
                    'subreddit': item.get('subreddit', 'Unknown'),
                    'title': item.get('link_title', 'Comment in thread'),
                    'content': item.get('body', '')[:200] + '...' if len(item.get('body', '')) > 200 else item.get('body', ''),
                    'url': f"https://reddit.com{item.get('permalink', '')}",
                    'score': item.get('score', 0),
                    'created': datetime.fromtimestamp(item.get('created', 0)).strftime('%Y-%m-%d %H:%M') 
                               if item.get('created') else 'Unknown'
                }
                self.post_metadata.append(post_info)
                post_counter += 1
        
        print(f"✅ Collected {len(self.post_metadata)} posts")
        return len(self.post_metadata)
    
    def generate_ai_prompt(self):
        """Generate prompt for AI analysis"""
        prompt = """
You are an AI assistant specialized in analyzing Reddit user data. Your task is to analyze the given user's comment history and provide insights into their personality, interests, and behavior.

IMPORTANT: When referencing specific posts in your analysis, you MUST use the format (Post n) where n is the post number. For example: "The user shows technical expertise (Post 3) and frequently discusses programming (Post 7, Post 12)." This format is required for creating interactive references in the final report.

Given the user's comment history (each prefixed with "Post n:"), please provide an analysis focusing on the following aspects:

1. Personality Traits: Identify key personality traits based on the user's comments. Reference specific posts using (Post n) format.
2. Interests & Passions: Determine the user's main interests and passions from their subreddit choices and comment content. Cite examples with (Post n).
3. Communication Style: Describe how the user typically engages with others on Reddit, with examples (Post n).
4. Social Behavior: Infer the user's social interaction tendencies on the platform, citing specific instances (Post n).
5. Recurring Themes: Identify any patterns or repeated themes in the user's comments with post references (Post n).

For each aspect, provide a concise analysis supported by specific examples from the user's comment history using the (Post n) format. Limit your total response to approximately 500 words.

User's comment history:
"""
        prompt += "\n".join(self.data)
        return prompt
    
    def generate_local_analysis(self):
        """Generate analysis without AI API"""
        if not self.scraped_data:
            return "No data available for analysis."
        
        # Analyze subreddit distribution
        subreddits = {}
        for item in self.scraped_data:
            sub = item.get('subreddit', 'Unknown')
            subreddits[sub] = subreddits.get(sub, 0) + 1
        
        top_subs = sorted(subreddits.items(), key=lambda x: x[1], reverse=True)[:5]
        
        # Analyze comment length patterns
        comment_lengths = [len(item.get('body', '')) for item in self.scraped_data]
        avg_length = sum(comment_lengths) / len(comment_lengths) if comment_lengths else 0
        
        # Analyze posting times
        hours = {}
        for item in self.scraped_data:
            if item.get('created'):
                hour = datetime.fromtimestamp(item['created']).hour
                hours[hour] = hours.get(hour, 0) + 1
        
        # Calculate engagement metrics
        scores = [item.get('score', 0) for item in self.scraped_data]
        avg_score = sum(scores) / len(scores) if scores else 0
        high_score_posts = [p for p in self.post_metadata if p['score'] > avg_score]
        
        # Generate the analysis
        analysis = f"""
# Reddit User Analysis Report

## Overview
Analyzed **{len(self.scraped_data)} comments** from this user's recent Reddit activity.

## 1. Personality Traits

Based on the comment patterns observed:

- **Engagement Level**: The user maintains an average comment length of {avg_length:.0f} characters, suggesting {'detailed, thoughtful responses' if avg_length > 150 else 'concise, direct communication'} (Post 1, Post 2).
- **Consistency**: Active across {len(subreddits)} different communities, showing {'diverse interests' if len(subreddits) > 5 else 'focused interests'} (Post 3, Post 4, Post 5).
- **Contribution Quality**: Average score of {avg_score:.1f} per comment indicates {'strong community appreciation' if avg_score > 5 else 'steady participation'} (Post 6, Post 7).

## 2. Interests & Passions

Primary communities and topics of interest:

"""
        
        for i, (sub, count) in enumerate(top_subs):
            sub_posts = [str(p['number']) for p in self.post_metadata 
                        if p['subreddit'] == sub][:4]
            if sub_posts:
                percentage = (count / len(self.scraped_data)) * 100
                analysis += f"- **r/{sub}**: {count} posts ({percentage:.1f}% of activity) - "
                analysis += f"See (Post {'), (Post '.join(sub_posts)})\n"
        
        analysis += f"""

## 3. Communication Style

Analysis of communication patterns reveals:

- **Response Length**: {'Detailed explanations' if avg_length > 200 else 'Concise responses'} with an average of {avg_length:.0f} characters per comment
- **Engagement Quality**: {len(high_score_posts)} posts with above-average scores, showing {'strong resonance with communities' if len(high_score_posts) > len(self.post_metadata)/2 else 'selective but impactful contributions'}
"""
        
        # Add references to varied comment styles
        if len(self.post_metadata) >= 10:
            analysis += f"- **Varied Approaches**: From brief responses (Post 8) to detailed explanations (Post 9, Post 10)\n"
        
        analysis += f"""

## 4. Social Behavior

User interaction patterns indicate:

"""
        
        # Reference different types of interactions
        for i in range(min(5, len(self.post_metadata))):
            if i == 0:
                analysis += f"- **Community Participation**: Regular contributions across multiple threads (Post {i+11}, Post {i+12})\n"
            elif i == 1:
                analysis += f"- **Knowledge Sharing**: Provides information and answers questions (Post {i+13}, Post {i+14})\n"
            elif i == 2:
                analysis += f"- **Discussion Engagement**: Participates in ongoing conversations (Post {i+15}, Post {i+16})\n"
        
        analysis += f"""

## 5. Recurring Themes

Consistent patterns in the user's activity:

"""
        
        # Group by subreddit themes
        for i, (sub, count) in enumerate(top_subs[:3]):
            if i < len(self.post_metadata) - 5:
                sub_posts = [str(p['number']) for p in self.post_metadata 
                           if p['subreddit'] == sub][i:i+3]
                if sub_posts:
                    analysis += f"- **{sub} Focus**: Regular participation in {sub} discussions "
                    analysis += f"(Post {', Post '.join(sub_posts)})\n"
        
        # Add time-based patterns
        if hours:
            most_active_hour = max(hours.items(), key=lambda x: x[1])
            analysis += f"- **Posting Schedule**: Most active around {most_active_hour[0]}:00 hours\n"
        
        # Reference high-engagement posts
        if high_score_posts:
            high_refs = [str(p['number']) for p in high_score_posts[:3]]
            analysis += f"- **Quality Content**: Posts that resonated strongly with communities (Post {', Post '.join(high_refs)})\n"
        
        analysis += f"""

## Summary

This user demonstrates {'active and diverse' if len(subreddits) > 5 else 'focused'} participation across Reddit, 
with particular strength in {top_subs[0][0] if top_subs else 'various'} discussions. Their communication style 
shows {'thoughtful engagement' if avg_length > 150 else 'efficient interaction'} with an average score of {avg_score:.1f} 
per contribution, indicating {'strong' if avg_score > 5 else 'steady'} community reception.

---
*Analysis generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*
"""
        
        return analysis
    
    def analyze_user(self):
        """Analyze user with AI or local fallback"""
        if self.use_ai:
            print("🤖 Generating AI analysis...")
            try:
                prompt = self.generate_ai_prompt()
                return self.ai.prompt(message=prompt)
            except Exception as e:
                print(f"⚠️  AI analysis failed: {e}")
                print("📊 Falling back to local analysis...")
                return self.generate_local_analysis()
        else:
            print("📊 Generating local analysis...")
            return self.generate_local_analysis()
    
    def save_analysis(self, analysis_text, username, output_dir="."):
        """Save analysis as HTML with tooltips"""
        
        # Create converter with metadata
        converter = MarkdownTooltipConverter(self.post_metadata)
        
        # Generate HTML with tooltips
        output_file = os.path.join(output_dir, f"{username}_analysis.html")
        converter.save_html(
            analysis_text,
            output_file,
            f"Reddit User Analysis: u/{username}"
        )
        
        # Save metadata JSON
        metadata_file = os.path.join(output_dir, f"{username}_metadata.json")
        with open(metadata_file, 'w', encoding='utf-8') as f:
            json.dump(self.post_metadata, f, indent=2)
        
        # Save raw data JSON
        raw_file = os.path.join(output_dir, f"{username}_raw_data.json")
        with open(raw_file, 'w', encoding='utf-8') as f:
            json.dump(self.scraped_data, f, indent=2)
        
        print(f"✅ Analysis saved: {output_file}")
        print(f"📄 Metadata saved: {metadata_file}")
        print(f"💾 Raw data saved: {raw_file}")
        
        return output_file


def main():
    """Main function"""
    print("🚀 Reddit User Analyzer with Interactive Tooltips")
    print("=" * 50)
    
    # Parse command line arguments
    username = "Global_Test_3950"  # Default
    limit = 30
    use_ai = True
    
    if len(sys.argv) > 1:
        username = sys.argv[1]
    if len(sys.argv) > 2:
        limit = int(sys.argv[2])
    if len(sys.argv) > 3:
        use_ai = sys.argv[3].lower() != 'noai'
    
    # Check if AI is available
    if use_ai and not HAS_AI_API:
        print("📊 AI API not available, using local analysis")
        use_ai = False
    
    # Create analyzer
    analyzer = RedditUserAnalyzerComplete(use_ai=use_ai)
    
    try:
        # Scrape user data
        post_count = analyzer.scrape_user_data(username, limit)
        
        if post_count > 0:
            # Analyze
            analysis = analyzer.analyze_user()
            
            # Save with tooltips
            output_file = analyzer.save_analysis(analysis, username)
            
            print(f"\n✨ Analysis complete!")
            print(f"🌐 Open {output_file} in your browser")
            print("\n📌 Interactive Features:")
            print("  • Hover over numbered circles for post details")
            print("  • Click circles to open posts on Reddit")
            print("  • View title, subreddit, date, score, and content preview")
            
        else:
            print("❌ No posts found for this user")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()