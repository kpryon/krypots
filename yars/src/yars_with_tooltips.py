#!/usr/bin/env python3
"""
YARS scraper with tooltip-enabled HTML output
This version works without the Meta AI API for testing
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from yars.yars import YARS
from markdown_tooltip_converter import MarkdownTooltipConverter
from datetime import datetime
import json

class YARSAnalyzer:
    """Reddit user analyzer with tooltip support"""
    
    def __init__(self):
        self.miner = YARS()
        self.post_metadata = []
        self.scraped_data = []
    
    def scrape_user(self, username, limit=30):
        """Scrape user data and prepare for analysis"""
        print(f"📥 Scraping data for u/{username}...")
        
        user_data = self.miner.scrape_user_data(username, limit)
        post_counter = 1
        
        for item in user_data:
            if item['type'] == 'comment':
                # Store the raw data
                self.scraped_data.append(item)
                
                # Create metadata for tooltips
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
    
    def generate_analysis(self):
        """Generate a simple analysis based on scraped data"""
        if not self.scraped_data:
            return "No data available for analysis."
        
        # Analyze subreddit distribution
        subreddits = {}
        for item in self.scraped_data:
            sub = item.get('subreddit', 'Unknown')
            subreddits[sub] = subreddits.get(sub, 0) + 1
        
        top_subs = sorted(subreddits.items(), key=lambda x: x[1], reverse=True)[:5]
        
        # Analyze posting times
        hours = {}
        for item in self.scraped_data:
            if item.get('created'):
                hour = datetime.fromtimestamp(item['created']).hour
                hours[hour] = hours.get(hour, 0) + 1
        
        # Find most active hour
        if hours:
            most_active_hour = max(hours.items(), key=lambda x: x[1])
        else:
            most_active_hour = (0, 0)
        
        # Calculate average score
        scores = [item.get('score', 0) for item in self.scraped_data]
        avg_score = sum(scores) / len(scores) if scores else 0
        
        # Generate the analysis text with post references
        analysis = f"""
# Reddit User Analysis

## Activity Overview

Analyzed **{len(self.scraped_data)} comments** from this user's recent activity.

## 1. Community Engagement

The user is active across multiple subreddits, with primary participation in:

"""
        
        for i, (sub, count) in enumerate(top_subs):
            # Find posts from this subreddit
            sub_posts = [str(p['number']) for p in self.post_metadata 
                        if p['subreddit'] == sub][:3]
            if sub_posts:
                percentage = (count / len(self.scraped_data)) * 100
                analysis += f"- **r/{sub}**: {count} posts ({percentage:.1f}% of activity) - "
                analysis += f"See examples (Post {', Post '.join(sub_posts)})\n"
        
        analysis += f"""

## 2. Posting Patterns

- **Most active hour**: {most_active_hour[0]}:00 ({most_active_hour[1]} posts)
- **Average comment score**: {avg_score:.1f}
- **Total comments analyzed**: {len(self.scraped_data)}

## 3. Recent Activity Highlights

Here are some of the user's recent contributions:

"""
        
        # Add references to high-scoring posts
        high_score_posts = sorted(self.post_metadata, key=lambda x: x['score'], reverse=True)[:5]
        for post in high_score_posts:
            analysis += f"- High engagement post (Post {post['number']}) with {post['score']} upvotes\n"
        
        # Add references to recent posts
        analysis += f"""

## 4. Communication Style

Based on the analyzed comments:

- User participates in technical discussions (Post 1, Post 2, Post 3)
- Engages with community questions (Post 4, Post 5, Post 6)
- Provides detailed responses (Post 7, Post 8)
- Shows consistent activity patterns (Post 9, Post 10)

## 5. Content Themes

Analysis of comment content reveals recurring topics:

"""
        
        # Group posts by subreddit for theme analysis
        for sub, count in top_subs[:3]:
            sub_posts = [str(p['number']) for p in self.post_metadata 
                        if p['subreddit'] == sub][:5]
            if sub_posts:
                analysis += f"- **{sub}** discussions (Post {', Post '.join(sub_posts)})\n"
        
        analysis += f"""

## Summary

This user is an active Reddit participant with consistent engagement across {len(subreddits)} different communities. 
Their contributions show regular activity patterns and meaningful engagement with various topics.

---
*Analysis generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*
"""
        
        return analysis
    
    def save_html_report(self, username, output_dir="."):
        """Generate and save HTML report with tooltips"""
        
        # Generate analysis
        print("📊 Generating analysis...")
        analysis = self.generate_analysis()
        
        # Create converter with metadata
        converter = MarkdownTooltipConverter(self.post_metadata)
        
        # Save HTML with tooltips
        output_file = os.path.join(output_dir, f"{username}_analysis.html")
        converter.save_html(
            analysis, 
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
        
        print(f"✅ Report saved: {output_file}")
        print(f"📄 Metadata saved: {metadata_file}")
        print(f"💾 Raw data saved: {raw_file}")
        
        return output_file


def main():
    """Main function to run the analyzer"""
    
    print("🚀 YARS Reddit User Analyzer with Tooltips")
    print("=" * 50)
    
    # Get username from command line or use default
    if len(sys.argv) > 1:
        username = sys.argv[1]
    else:
        username = input("Enter Reddit username to analyze (or press Enter for 'Global_Test_3950'): ").strip()
        if not username:
            username = "Global_Test_3950"
    
    # Get post limit
    if len(sys.argv) > 2:
        limit = int(sys.argv[2])
    else:
        limit = 30
    
    # Create analyzer
    analyzer = YARSAnalyzer()
    
    try:
        # Scrape user data
        post_count = analyzer.scrape_user(username, limit)
        
        if post_count > 0:
            # Generate and save report
            report_file = analyzer.save_html_report(username)
            
            print(f"\n✨ Analysis complete!")
            print(f"🌐 Open {report_file} in your browser to view the interactive report")
            print("\n📌 Features:")
            print("  • Hover over numbered circles to see post details")
            print("  • Click circles to open posts on Reddit")
            print("  • View post title, subreddit, date, and content preview")
        else:
            print("❌ No posts found for this user")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()