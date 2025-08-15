#!/usr/bin/env python3
"""
Script to load Kryptos K4 data into the AI assistant
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'yars', 'src'))

from ai_assistant import RedditAIAssistant

def main():
    print("Loading Kryptos K4 Reddit Data...")
    print("-" * 50)
    
    # Initialize the AI assistant
    assistant = RedditAIAssistant()
    
    # Load the archived Kryptos K4 data
    data_path = "archived_scripts/kryptosk4_archive"
    
    try:
        result = assistant.load_scraped_data(data_path)
        print(f"✓ Successfully loaded {result['posts_count']} posts")
        print("\nSummary:")
        print(result['summary'])
        
        print("\n" + "=" * 50)
        print("Testing AI Chat...")
        print("=" * 50)
        
        # Test a simple query
        response = assistant.chat("What are the main theories about solving K4?")
        if response['success']:
            print("\nQ: What are the main theories about solving K4?")
            print(f"A: {response['answer'][:500]}...")
            print(f"\n[Using {response['model']} with {response['posts_in_context']} posts in context]")
        else:
            print(f"Error: {response['error']}")
            
        print("\n" + "=" * 50)
        print("Data loaded successfully! The AI assistant is ready.")
        print("You can now use the web interface at http://localhost:5555")
        
    except Exception as e:
        print(f"Error loading data: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()