#!/usr/bin/env python3
"""
Python wrapper to interface between Node.js backend and YARS library
"""

import sys
import json
import argparse
import logging
from yars.src.yars.yars import YARS
from yars.src.yars.utils import download_image

# Configure logging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('api_wrapper.log'),
        logging.StreamHandler(sys.stderr)
    ]
)
logger = logging.getLogger(__name__)

def filter_results(results, min_score=0, min_comments=0, include_deleted=False):
    """Filter results based on criteria"""
    if not results:
        return results
    
    filtered = []
    for post in results:
        # Check if it's a post dictionary with score/num_comments
        if isinstance(post, dict):
            # Filter by score if available
            if 'score' in post and post['score'] < min_score:
                continue
            
            # Filter by number of comments if available  
            if 'num_comments' in post and post['num_comments'] < min_comments:
                continue
            
            # Filter deleted/removed content unless explicitly included
            if not include_deleted:
                # Check various fields that might indicate deleted content
                if 'selftext' in post and post.get('selftext') in ['[deleted]', '[removed]']:
                    continue
                if 'body' in post and post.get('body') in ['[deleted]', '[removed]']:
                    continue
                if 'author' in post and post.get('author') in ['[deleted]', '[removed]']:
                    continue
            
            filtered.append(post)
    
    return filtered

def handle_image_downloads(results, download_images=False):
    """Download images if requested"""
    if not download_images or not results:
        return results
    
    for post in results:
        if isinstance(post, dict):
            # Check for image URLs
            image_url = post.get('image_url') or post.get('thumbnail_url')
            if image_url and image_url not in ['self', 'default', 'nsfw', 'spoiler']:
                try:
                    download_image(image_url)
                    logger.info(f"Downloaded image from: {image_url}")
                except Exception as e:
                    logger.error(f"Failed to download image from {image_url}: {e}")
    
    return results

def main():
    parser = argparse.ArgumentParser(description='YARS API Wrapper')
    parser.add_argument('command', choices=['search', 'post', 'user', 'subreddit'])
    parser.add_argument('query', help='Search query, permalink, username, or subreddit')
    parser.add_argument('--limit', type=int, default=10)
    parser.add_argument('--sort', default='relevance')
    parser.add_argument('--subreddit', help='Specific subreddit to search in')
    parser.add_argument('--min_score', type=int, default=0, help='Minimum score for posts')
    parser.add_argument('--min_comments', type=int, default=0, help='Minimum number of comments')
    parser.add_argument('--include_deleted', action='store_true', help='Include deleted/removed content')
    parser.add_argument('--download_images', action='store_true', help='Download embedded images')
    parser.add_argument('--time_filter', default='week', choices=['hour', 'day', 'week', 'month', 'year', 'all'], help='Time filter for search results')
    
    args = parser.parse_args()
    
    logger.info(f"Command: {args.command}")
    logger.info(f"Query: {args.query}")
    logger.info(f"Limit: {args.limit}")
    logger.info(f"Sort: {args.sort}")
    logger.info(f"Min Score: {args.min_score}")
    logger.info(f"Min Comments: {args.min_comments}")
    logger.info(f"Include Deleted: {args.include_deleted}")
    logger.info(f"Download Images: {args.download_images}")
    logger.info(f"Time Filter: {args.time_filter}")
    
    # Initialize YARS
    logger.info("Initializing YARS scraper")
    scraper = YARS()
    
    try:
        if args.command == 'search':
            if args.subreddit:
                logger.info(f"Searching subreddit r/{args.subreddit} for: {args.query}")
                results = scraper.search_subreddit(
                    args.subreddit, 
                    args.query, 
                    limit=args.limit,
                    sort=args.sort,
                    time_filter=args.time_filter
                )
            else:
                logger.info(f"Searching all of Reddit for: {args.query}")
                results = scraper.search_reddit(
                    args.query, 
                    limit=args.limit,
                    time_filter=args.time_filter
                )
            
            # Apply filters
            results = filter_results(results, args.min_score, args.min_comments, args.include_deleted)
            
            # Handle image downloads if requested
            results = handle_image_downloads(results, args.download_images)
            
            logger.info(f"Search returned {len(results)} results after filtering")
            print(json.dumps(results))
            
        elif args.command == 'post':
            logger.info(f"Fetching post details for: {args.query}")
            result = scraper.scrape_post_details(args.query)
            logger.info(f"Post details fetched: {result is not None}")
            print(json.dumps(result if result else {}))
            
        elif args.command == 'user':
            logger.info(f"Fetching user data for: {args.query}")
            # Use scrape_user_data method which exists in YARS
            result = scraper.scrape_user_data(args.query, limit=args.limit)
            
            # Apply filters (user data might have different structure but we try anyway)
            result = filter_results(result, args.min_score, args.min_comments, args.include_deleted)
            
            # Handle image downloads if requested
            result = handle_image_downloads(result, args.download_images)
            
            logger.info(f"User data fetched: {len(result) if result else 0} items after filtering")
            print(json.dumps(result if result else []))
            
        elif args.command == 'subreddit':
            logger.info(f"Fetching posts from subreddit r/{args.query}")
            # Use get_subreddit_posts for category-based retrieval
            if args.sort in ['hot', 'new', 'top']:
                result = scraper.get_subreddit_posts(
                    args.query, 
                    limit=args.limit, 
                    sort=args.sort,
                    time_filter=args.time_filter
                )
            else:
                # For searches within subreddit
                result = scraper.search_subreddit(
                    args.query, 
                    '', 
                    limit=args.limit, 
                    sort=args.sort,
                    time_filter=args.time_filter
                )
            
            # Apply filters
            result = filter_results(result, args.min_score, args.min_comments, args.include_deleted)
            
            # Handle image downloads if requested
            result = handle_image_downloads(result, args.download_images)
            
            logger.info(f"Subreddit fetch returned {len(result) if result else 0} posts after filtering")
            print(json.dumps(result if result else []))
            
    except Exception as e:
        logger.error(f"Error occurred: {str(e)}", exc_info=True)
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()