import 'dotenv/config';

const apiKey = process.env.GEMINI_API_KEY;

async function listAvailableModels() {
    try {
        console.log('🔍 Listing available models with direct API...');
        
        // Use the list models endpoint
        const url = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`;
        
        const response = await fetch(url);
        console.log('📡 List models response status:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('\n📋 Available models:');
            
            if (data.models && data.models.length > 0) {
                data.models.forEach(model => {
                    console.log(`  • ${model.name}`);
                    console.log(`    Display: ${model.displayName || 'N/A'}`);
                    console.log(`    Methods: ${model.supportedGenerationMethods?.join(', ') || 'Unknown'}`);
                    console.log('');
                });
                
                // Try the first available model
                const firstModel = data.models[0];
                console.log(`🧪 Testing first available model: ${firstModel.name}`);
                await testModel(firstModel.name);
                
            } else {
                console.log('  No models found in response');
            }
        } else {
            const errorText = await response.text();
            console.log('❌ List models error:', errorText);
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

async function testModel(modelName) {
    try {
        const url = `https://generativelanguage.googleapis.com/v1/${modelName}:generateContent?key=${apiKey}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: "What is 5 + 3?"
                    }]
                }]
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Model test successful!');
            console.log('Response:', data.candidates[0].content.parts[0].text);
            console.log(`\n🎯 Working model: ${modelName}`);
        } else {
            const errorText = await response.text();
            console.log(`❌ Model test failed for ${modelName}:`, errorText);
        }
        
    } catch (error) {
        console.error(`❌ Test error for ${modelName}:`, error.message);
    }
}

listAvailableModels();