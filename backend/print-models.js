const https = require('https');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;

function fetchModels(pageToken = '') {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}${pageToken ? `&pageToken=${pageToken}` : ''}`;
  
  https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        if (parsed.models) {
          parsed.models.forEach(m => {
            console.log(`- ${m.name} (${m.displayName})`);
          });
        }
        if (parsed.nextPageToken) {
          fetchModels(parsed.nextPageToken);
        }
      } catch (e) {
        console.log(data);
      }
    });
  }).on('error', (err) => {
    console.error('Error:', err.message);
  });
}

console.log('Listing all supported models for this API key:');
fetchModels();
