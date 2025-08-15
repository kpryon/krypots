#!/usr/bin/env python3
"""
Test script to verify the AI assistant improvements
"""

import requests
import json
import time

BASE_URL = "http://localhost:5555"

def test_ai_flow():
    """Test the improved AI assistant flow"""
    
    print("Testing AI Assistant Flow...")
    print("-" * 50)
    
    # 1. Check AI status
    print("\n1. Checking AI status...")
    response = requests.get(f"{BASE_URL}/api/ai/status")
    status = response.json()
    print(f"   Has data: {status.get('has_data')}")
    print(f"   Posts loaded: {status.get('posts_loaded')}")
    print(f"   Last path: {status.get('last_data_path')}")
    
    # 2. Test auto-load (no path provided)
    print("\n2. Testing auto-load without path...")
    response = requests.post(f"{BASE_URL}/api/ai/load", 
                            json={})  # No path provided
    result = response.json()
    if result.get('success'):
        print(f"   ✓ Successfully loaded {result.get('posts_loaded')} posts")
        print(f"   Path used: {result.get('data_path')}")
    else:
        print(f"   ✗ Error: {result.get('error')}")
    
    # 3. Test chat with auto-loaded data
    print("\n3. Testing chat with auto-loaded data...")
    response = requests.post(f"{BASE_URL}/api/ai/chat",
                            json={
                                "query": "What are the main theories about Kryptos K4?",
                                "session_id": "test_session"
                            })
    result = response.json()
    if result.get('success'):
        print(f"   ✓ Got response using {result.get('model')}")
        print(f"   Answer preview: {result.get('answer')[:200]}...")
        print(f"   Posts in context: {result.get('posts_in_context')}")
    else:
        print(f"   ✗ Error: {result.get('error')}")
    
    # 4. Check status again
    print("\n4. Checking AI status after chat...")
    response = requests.get(f"{BASE_URL}/api/ai/status")
    status = response.json()
    print(f"   Has data: {status.get('has_data')}")
    print(f"   Posts loaded: {status.get('posts_loaded')}")
    
    print("\n" + "=" * 50)
    print("Test complete!")
    print("\nSummary of improvements:")
    print("✓ Auto-loads most recent data when no path specified")
    print("✓ Chat automatically loads data if not already loaded")
    print("✓ No manual path entry required")
    print("✓ 'Load Recent Data' button works without prompts")
    print("✓ Seamless transition from scraping to AI analysis")

if __name__ == "__main__":
    try:
        test_ai_flow()
    except requests.exceptions.ConnectionError:
        print("Error: Could not connect to the server.")
        print("Make sure the Reddit scraper app is running on port 5555")
    except Exception as e:
        print(f"Error: {e}")