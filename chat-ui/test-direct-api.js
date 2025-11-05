import 'dotenv/config';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.log('❌ No GEMINI_API_KEY found');
    process.exit(1);
}

async function testDirectAPI() {
    try {
        console.log('🔑 API Key (first 10 chars):', apiKey.substring(0, 10) + '...');
        
        // Test with v1 API (instead of v1beta)
        const url = `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: "Hello, can you add 5 and 3?"
                    }]
                }]
            })
        });
        
        console.log('📡 Response status:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Direct API call successful!');
            console.log('Response:', data.candidates[0].content.parts[0].text);
            
            console.log('\n💡 The issue is that AI Studio keys work with v1 API, but SDK uses v1beta');
            console.log('   We need to use direct REST calls instead of the SDK');
        } else {
            const errorText = await response.text();
            console.log('❌ API Error:', response.status, errorText);
        }
        
    } catch (error) {
        console.error('❌ Network error:', error.message);
    }
}

testDirectAPI();