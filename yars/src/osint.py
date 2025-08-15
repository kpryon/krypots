from yars.yars import YARS
from meta_ai_api import MetaAI
import json

class RedditUserAnalyzer:
    def __init__(self):
        self.miner = YARS()
        self.ai = MetaAI()
        self.data = []

    def scrape_user_data(self, username, limit=30):
        user_data = self.miner.scrape_user_data(username, limit)
        post_counter = 1
        for item in user_data:
            if item['type'] == 'comment':
                body_text = item['body'].replace('\n', ' <line gap> ')
                self.data.append(f"Post {post_counter}: {item['subreddit']} > {body_text}")
                post_counter += 1

    def generate_ai_prompt(self):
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
        # Add the scraped data to the prompt
        prompt += "\n".join(self.data)
        
        return prompt

    def analyze_user(self):
        prompt = self.generate_ai_prompt()
        return self.ai.prompt(message=prompt)

if __name__ == "__main__":
    analyzer = RedditUserAnalyzer()
    analyzer.scrape_user_data("Global_Test_3950")
    ai_response = analyzer.analyze_user()
    print(ai_response)