const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

async function test() {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
    console.log('Testing gemini-3.1-flash-lite...');
    const result = await model.generateContent('Say hello.');
    const response = await result.response;
    console.log('Success! Result:', response.text());
  } catch (err) {
    console.error('Error with gemini-2.0-flash:', err.message);
  }
}

test();
