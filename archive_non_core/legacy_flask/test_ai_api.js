const axios = require('axios');

const API_BASE = 'http://localhost:5001';

// Test data - sample Reddit posts
const samplePosts = [
  {
    title: "What's your favorite programming language?",
    body: "I've been learning Python and JavaScript. Which one do you prefer?",
    author: "testuser1",
    score: 42,
    comments_count: 15
  },
  {
    title: "Best practices for React development",
    body: "Looking for tips on React best practices and patterns",
    author: "testuser2",
    score: 89,
    comments_count: 23
  },
  {
    title: "AI and Machine Learning resources",
    body: "Can anyone recommend good resources for learning AI/ML?",
    author: "testuser3",
    score: 156,
    comments_count: 34
  }
];

async function testAIChat() {
  console.log('🤖 Testing AI Chat endpoint...\n');
  
  try {
    const response = await axios.post(`${API_BASE}/api/ai/chat`, {
      query: "What are the main topics being discussed in these posts?",
      posts: samplePosts
    });
    
    console.log('✅ AI Chat Response:');
    console.log('Success:', response.data.success);
    if (response.data.answer) {
      console.log('Answer:', response.data.answer.substring(0, 200) + '...');
    }
    console.log('Model:', response.data.model);
    console.log('Posts in context:', response.data.posts_in_context);
  } catch (error) {
    console.error('❌ AI Chat Error:', error.response?.data || error.message);
  }
}

async function testAIAnalyze() {
  console.log('\n📊 Testing AI Analyze endpoint...\n');
  
  try {
    const response = await axios.post(`${API_BASE}/api/ai/analyze`, {
      posts: samplePosts,
      analysisType: 'themes'
    });
    
    console.log('✅ AI Analysis Response:');
    console.log('Success:', response.data.success);
    if (response.data.answer) {
      console.log('Analysis:', response.data.answer.substring(0, 200) + '...');
    }
  } catch (error) {
    console.error('❌ AI Analysis Error:', error.response?.data || error.message);
  }
}

async function runTests() {
  console.log('🚀 Starting AI API Tests\n');
  console.log('='*50 + '\n');
  
  await testAIChat();
  await testAIAnalyze();
  
  console.log('\n' + '='*50);
  console.log('✅ Tests completed!');
}

runTests();