const axios = require('axios');

async function testSubredditAPI() {
  console.log('Testing subreddit API endpoint...\n');
  
  try {
    const response = await axios.post('http://localhost:5001/api/subreddit', {
      subreddit: 'technology',
      limit: 5,
      sort: 'hot'
    });
    
    console.log('✅ Success! Received response:');
    console.log(`   Status: ${response.status}`);
    console.log(`   Posts received: ${response.data.length}`);
    
    if (response.data.length > 0) {
      console.log('\n📝 First post:');
      console.log(`   Title: ${response.data[0].title}`);
      console.log(`   Link: ${response.data[0].link}`);
      console.log(`   Score: ${response.data[0].score}`);
    }
    
    return response.data;
  } catch (error) {
    console.error('❌ Error calling API:');
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.error(`   ${error.message}`);
    }
    throw error;
  }
}

// Run the test
testSubredditAPI()
  .then(() => {
    console.log('\n✅ Test completed successfully');
    process.exit(0);
  })
  .catch(() => {
    console.log('\n❌ Test failed');
    process.exit(1);
  });