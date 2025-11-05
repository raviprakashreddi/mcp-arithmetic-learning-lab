# Getting Started with Gemini AI Integration

## Overview
The MCP Arithmetic Learning Lab now supports AI-powered natural language processing using Google's Gemini API. This allows you to interact with the calculator using conversational language instead of rigid patterns.

## Features

### Without Gemini API (Basic Mode)
- Pattern-based math parsing
- Supports basic operations: add, subtract, multiply, divide
- Works with simple expressions like "5 + 3" or "add 10 and 5"

### With Gemini API (AI Mode) 🧠
- Natural language processing
- Intelligent conversation context
- Multi-step calculation planning
- Better error handling and explanations
- Conversational responses

## Setup Instructions

### 1. Get Your Free Gemini API Key
1. Visit [Google AI Studio](https://ai.google.dev/)
2. Click "Get API key" 
3. Create a new project or use existing one
4. Generate your API key
5. Copy the key for next step

### 2. Configure Environment
1. Navigate to the `chat-ui` directory:
   ```bash
   cd mcp-arith-lab/chat-ui
   ```

2. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

3. Edit `.env` and add your API key:
   ```
   GEMINI_API_KEY=your_actual_api_key_here
   API_BASE=http://localhost:3001
   ```

### 3. Restart the Chat Server
```bash
# Stop current server (Ctrl+C if running in terminal)
# Then restart:
node chat-server.js
```

You should see:
```
🧠 Gemini AI service initialized
💬 MCP Chat UI running at http://localhost:3002
```

## Usage Examples

### Basic Mode (No API Key)
- "5 + 3"
- "add 10 and 5" 
- "multiply 4 by 6"
- "divide 20 by 4"

### AI Mode (With API Key) 🧠
- "What's fifteen plus twenty seven?"
- "Calculate the sum of 12 and 8, then multiply by 3"
- "I have 100 apples and give away 35, how many do I have left?"
- "What's the area of a rectangle that's 8 by 6?"

## Architecture

```
User Input → Chat UI → WebSocket → Chat Server → Gemini SDK → Function Calling → MCP Tools → Arithmetic API
```

The Gemini AI service:
1. Receives natural language input
2. Determines which mathematical operations are needed
3. Calls the appropriate MCP tools via function calling
4. Formats results into conversational responses
5. Maintains conversation context for follow-up questions

## Troubleshooting

### "No GEMINI_API_KEY found - running in basic mode"
- This is normal if you haven't set up the API key yet
- The system will work with pattern matching
- Follow setup instructions above to enable AI features

### API Key Not Working
- Verify the API key is correct in `.env` file
- Check that Gemini API is enabled in your Google Cloud project
- Ensure you haven't exceeded free tier limits

### Connection Issues
- Make sure arithmetic API is running on port 3001
- Verify chat server is running on port 3002
- Check that MCP server can communicate with the API

## Cost Information

Google Gemini 1.5 Flash offers generous free usage:
- 15 requests per minute
- 1,500 requests per day
- 1 million tokens per day

This is more than sufficient for learning and experimentation!