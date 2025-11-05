import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Gemini AI Service for MCP Arithmetic Learning Lab
 * Handles natural language processing and function calling to MCP tools
 */
class GeminiService {
    constructor(apiKey, mcpBridge) {
        if (!apiKey) {
            throw new Error('Gemini API key is required');
        }
        
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.mcpBridge = mcpBridge;
        
        // Use the actual available models from AI Studio API
        this.modelNames = ['models/gemini-2.5-flash', 'models/gemini-2.0-flash', 'models/gemini-2.5-pro'];
        this.model = null;
        
        this.initializeModel();
    }

    async initializeModel() {
        for (const modelName of this.modelNames) {
            try {
                console.log(`🔍 Trying model: ${modelName}`);
                this.model = this.genAI.getGenerativeModel({
                    model: modelName,
                    generationConfig: {
                        temperature: 0.1, // Low temperature for consistent math results
                        topP: 0.8,
                        topK: 40,
                        maxOutputTokens: 1024,
                    }
                });
                
                // Test the model with a simple request
                await this.model.generateContent("Hello");
                console.log(`✅ Successfully initialized with model: ${modelName}`);
                return;
            } catch (error) {
                console.log(`❌ Model ${modelName} failed: ${error.message}`);
                continue;
            }
        }
        
        throw new Error('No compatible Gemini model found. Please check your API key and try again.');
    }

    async ensureModelReady() {
        if (!this.model) {
            await this.initializeModel();
        }
    }

    /**
     * Define function schemas that map to our MCP arithmetic tools
     */
    getFunctionDeclarations() {
        return [
            {
                name: "add_numbers",
                description: "Add two numbers together",
                parameters: {
                    type: "object",
                    properties: {
                        a: {
                            type: "number",
                            description: "First number to add"
                        },
                        b: {
                            type: "number", 
                            description: "Second number to add"
                        }
                    },
                    required: ["a", "b"]
                }
            },
            {
                name: "subtract_numbers",
                description: "Subtract the second number from the first number",
                parameters: {
                    type: "object",
                    properties: {
                        a: {
                            type: "number",
                            description: "Number to subtract from"
                        },
                        b: {
                            type: "number",
                            description: "Number to subtract"
                        }
                    },
                    required: ["a", "b"]
                }
            },
            {
                name: "multiply_numbers",
                description: "Multiply two numbers together",
                parameters: {
                    type: "object",
                    properties: {
                        a: {
                            type: "number",
                            description: "First number to multiply"
                        },
                        b: {
                            type: "number",
                            description: "Second number to multiply"
                        }
                    },
                    required: ["a", "b"]
                }
            },
            {
                name: "divide_numbers",
                description: "Divide the first number by the second number",
                parameters: {
                    type: "object",
                    properties: {
                        a: {
                            type: "number",
                            description: "Number to be divided (dividend)"
                        },
                        b: {
                            type: "number",
                            description: "Number to divide by (divisor)"
                        }
                    },
                    required: ["a", "b"]
                }
            }
        ];
    }

    /**
     * Execute function calls by mapping to MCP tools
     */
    async executeFunctionCall(functionCall) {
        const { name, args } = functionCall;
        
        console.log(`🔧 Executing function: ${name} with args:`, args);
        
        try {
            let mcpToolName;
            
            // Map Gemini function names to MCP tool names (use actual MCP tool names)
            switch (name) {
                case 'add_numbers':
                    mcpToolName = 'add';
                    break;
                case 'subtract_numbers':
                    mcpToolName = 'sub';  // Correct MCP tool name
                    break;
                case 'multiply_numbers':
                    mcpToolName = 'mul';  // Correct MCP tool name
                    break;
                case 'divide_numbers':
                    mcpToolName = 'div';  // Correct MCP tool name
                    break;
                default:
                    throw new Error(`Unknown function: ${name}`);
            }
            
            // Call the MCP tool
            const result = await this.mcpBridge.callTool(mcpToolName, args);
            
            console.log(`✅ Function ${name} result:`, result);
            return result;
            
        } catch (error) {
            console.error(`❌ Function call failed:`, error);
            return { error: error.message };
        }
    }

    /**
     * Process natural language input and generate AI response with function calling
     */
    async processMessage(userMessage, conversationHistory = []) {
        try {
            await this.ensureModelReady();
            console.log(`🧠 Processing message: "${userMessage}"`);
            
            // Create chat session with function calling
            const chat = this.model.startChat({
                tools: [{
                    functionDeclarations: this.getFunctionDeclarations()
                }],
                history: conversationHistory
            });
            
            // Send message to Gemini
            const result = await chat.sendMessage(userMessage);
            const response = result.response;
            
            // Check if Gemini wants to call functions
            const functionCalls = response.functionCalls();
            
            if (functionCalls && functionCalls.length > 0) {
                console.log(`🔧 Gemini requested ${functionCalls.length} function call(s)`);
                
                // Execute all function calls
                const functionResults = [];
                for (const functionCall of functionCalls) {
                    const result = await this.executeFunctionCall(functionCall);
                    functionResults.push({
                        name: functionCall.name,
                        response: result
                    });
                }
                
                // Send function results back to Gemini for final response
                // Format response as proper JSON object for Gemini
                const functionResponse = {
                    name: functionResults[0].name,
                    response: {
                        result: functionResults[0].response,
                        success: !functionResults[0].response.toString().includes('Error')
                    }
                };
                
                const finalResult = await chat.sendMessage([{
                    functionResponse: functionResponse
                }]);
                
                return {
                    response: finalResult.response.text(),
                    functionCalls: functionResults,
                    conversationHistory: await chat.getHistory()
                };
                
            } else {
                // No function calls needed, return direct response
                return {
                    response: response.text(),
                    functionCalls: [],
                    conversationHistory: await chat.getHistory()
                };
            }
            
        } catch (error) {
            console.error('❌ Gemini processing error:', error);
            
            if (error.message?.includes('API key')) {
                return {
                    response: "❌ I need a valid Gemini API key to process your request. Please check your configuration.",
                    error: 'API_KEY_ERROR'
                };
            }
            
            return {
                response: `❌ I encountered an error: ${error.message}. Could you try rephrasing your question?`,
                error: error.message
            };
        }
    }

    /**
     * Get a simple response without function calling (for testing)
     */
    async getSimpleResponse(message) {
        try {
            await this.ensureModelReady();
            const result = await this.model.generateContent(message);
            return result.response.text();
        } catch (error) {
            console.error('❌ Simple response error:', error);
            return `Error: ${error.message}`;
        }
    }
}

export { GeminiService };