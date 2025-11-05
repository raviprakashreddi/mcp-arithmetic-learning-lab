import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.log('❌ No GEMINI_API_KEY found in environment');
    process.exit(1);
}

console.log('🔑 API Key (first 10 chars):', apiKey.substring(0, 10) + '...');

const genAI = new GoogleGenerativeAI(apiKey);

async function testSimpleModel() {
    try {
        console.log('🧪 Testing with basic gemini-pro model...');
        
        // Try the most basic approach first
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        console.log('✅ Model created successfully');
        
        const result = await model.generateContent("Hello world");
        console.log('✅ Generate content successful');
        console.log('Response:', result.response.text());
        
    } catch (error) {
        console.error('❌ Error details:');
        console.error('  Message:', error.message);
        console.error('  Status:', error.status);
        console.error('  Full error:', error);
        
        // Try a different approach - check if it's an API key issue
        if (error.message?.includes('API key')) {
            console.log('\n💡 This looks like an API key issue.');
            console.log('   1. Make sure your API key is correct');
            console.log('   2. Check that the Gemini API is enabled in your Google Cloud project');
            console.log('   3. Verify you have proper billing/quotas set up');
        }
    }
}

testSimpleModel();