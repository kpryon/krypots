# Interactive Tooltip Implementation for Reddit Post References

## Overview
This implementation adds interactive tooltips to your React/Node.js Reddit analysis application. When the AI references specific posts using `(Post n)` format, these are automatically converted to clickable numbered circles with hover tooltips.

## What Was Changed

### 1. Server-Side Changes (`server.js`)
- **No changes needed** - The server already formats posts as `Post 1:`, `Post 2:`, etc. in the `prepareContext` function (line 301-324)

### 2. Prompt Updates (`prompts_store.json`)
- **System Prompt**: Added instruction for AI to use `(Post n)` format when referencing posts
- **Quick Prompts**: Updated all three prompts (themes, patterns, summary) to remind the AI to use `(Post n)` references
- Maintains your fun pirate theme! 🏴‍☠️

### 3. React Components

#### New Component: `PostReferenceTooltip.tsx`
Created a new component that:
- Renders post references as styled circular badges with post numbers
- Shows detailed tooltips on hover with:
  - Post title
  - Subreddit and author
  - Score and comment count
  - Creation date
  - Content preview (first 200 characters)
  - Direct link to Reddit post
- Clicking the circle opens the Reddit post in a new tab
- Includes custom ReactMarkdown renderers to parse `(Post n)` patterns

#### Updated Component: `AIChatbot.tsx`
- Imported the new `createCustomRenderers` function
- Updated ReactMarkdown to use custom renderers that convert `(Post n)` to tooltips
- Maintains all existing functionality (code syntax highlighting, tables, etc.)

## How It Works

### Data Flow:
1. **User searches Reddit** → Posts are loaded into `searchResults` array
2. **Server formats context** → Each post is labeled as `Post 1:`, `Post 2:`, etc.
3. **AI generates response** → Uses `(Post n)` format per the updated prompts
4. **React renders response** → ReactMarkdown with custom renderers
5. **Pattern detection** → `(Post n)` patterns are replaced with `<PostReferenceTooltip>` components
6. **Interactive display** → Users can hover for details or click to open on Reddit

### Post Data Structure:
The component expects posts in the `searchResults` array with this structure:
```typescript
{
  title?: string;
  author?: string;
  subreddit?: string;
  score?: number;
  num_comments?: number;
  body?: string;
  selftext?: string;
  permalink?: string;
  created?: number;
  created_utc?: number;
}
```

## Features

### Visual Design:
- **Numbered Circles**: Clean, Reddit-themed orange circles with white numbers
- **Smooth Animations**: Scale effect on hover
- **Material-UI Integration**: Uses MUI components for consistent theming
- **Dark Mode Support**: Automatically adapts to theme mode

### Tooltip Content:
- **Title**: Post title prominently displayed
- **Metadata**: Subreddit, author, score, comments in chip format
- **Timestamp**: Formatted creation date and time
- **Preview**: First 200 characters of post content
- **Reddit Link**: Direct link to view full post on Reddit

### Interactivity:
- **Hover**: Shows detailed tooltip above the reference
- **Click**: Opens the Reddit post in a new browser tab
- **Keyboard Accessible**: Fully accessible with keyboard navigation

## Testing the Implementation

1. **Start your server**: The prompts are already updated
2. **Search for Reddit posts**: Load some posts into the app
3. **Ask the AI a question**: Try "Analyze the main themes"
4. **Watch for references**: The AI should now use `(Post 1)`, `(Post 2)`, etc.
5. **Hover over numbers**: You'll see detailed tooltips
6. **Click to navigate**: Opens the actual Reddit post

## Example AI Response

With the updated prompts, the AI will now respond like:
```
"Arrr matey! The main themes be quite interesting indeed (Post 3). 
Multiple posts discuss programming troubles (Post 7, Post 12, Post 15), 
while others focus on gaming adventures (Post 1, Post 4)..."
```

Each `(Post n)` becomes an interactive element in the UI.

## Files Modified/Created

### Created:
- `/client/src/components/PostReferenceTooltip.tsx` - New tooltip component

### Modified:
- `/prompts_store.json` - Updated AI prompts
- `/client/src/components/AIChatbot.tsx` - Integrated tooltip rendering

### No Changes Needed:
- `/server.js` - Already formats posts correctly
- `/api_wrapper.py` - Python scraper unchanged
- YARS library files - Not involved in LLM interaction

## Troubleshooting

If tooltips aren't appearing:
1. **Check AI responses**: Ensure the AI is using `(Post n)` format
2. **Verify searchResults**: Make sure posts are loaded before asking questions
3. **Check console**: Look for any React rendering errors
4. **Prompt updates**: Confirm `prompts_store.json` has the new instructions

## Future Enhancements

Potential improvements:
- Add post thumbnails to tooltips
- Include award/flair information
- Show nested comment previews
- Add sentiment indicators
- Cache tooltip data for performance
- Add copy-to-clipboard for post URLs