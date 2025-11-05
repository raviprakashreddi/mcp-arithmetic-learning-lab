import express from 'express';
import { WebSocketServer } from 'ws';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { GeminiService } from './gemini-service.js';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3002;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Start HTTP server
const server = app.listen(PORT, () => {
  console.log('💬 MCP Chat UI running at http://localhost:3002');
  console.log('🔗 WebSocket server ready for connections');
});

// WebSocket server
const wss = new WebSocketServer({ server });

class MCPChatBridge {
  constructor() {
    this.mcpProcess = null;
    this.messageId = 0;
  }

  async startMCPServer() {
    const serverScript = path.join(__dirname, '..', 'mcp-arith-server', 'mcp-server.js');
    
    this.mcpProcess = spawn('node', [serverScript], {
      stdio: ['pipe', 'pipe', 'inherit'],
      env: { ...process.env, API_BASE: 'http://localhost:3001' }
    });

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('✅ MCP Server ready');
  }

  async sendMCPMessage(method, params = {}) {
    return new Promise((resolve, reject) => {
      const message = {
        jsonrpc: "2.0",
        id: ++this.messageId,
        method,
        ...(Object.keys(params).length > 0 && { params })
      };

      console.log(`📤 Calling ${method}...`);
      
      // Set up response handler
      const onData = (data) => {
        try {
          const response = JSON.parse(data.toString().trim());
          if (response.id === message.id) {
            this.mcpProcess.stdout.off('data', onData);
            if (response.error) {
              reject(new Error(response.error.message || 'MCP Error'));
            } else {
              resolve(response.result);
            }
          }
        } catch (e) {
          // Ignore parsing errors for partial messages
        }
      };

      this.mcpProcess.stdout.on('data', onData);

      // Send message
      this.mcpProcess.stdin.write(JSON.stringify(message) + '\n');

      // Timeout after 5 seconds
      setTimeout(() => {
        this.mcpProcess.stdout.off('data', onData);
        reject(new Error('Request timeout'));
      }, 5000);
    });
  }

  async callTool(name, args) {
    try {
      const result = await this.sendMCPMessage('tools/call', {
        name,
        arguments: args
      });
      return result.content[0]?.text || 'No result';
    } catch (error) {
      throw error;
    }
  }

  async listTools() {
    try {
      const result = await this.sendMCPMessage('tools/list');
      return result.tools;
    } catch (error) {
      throw error;
    }
  }

  stop() {
    if (this.mcpProcess) {
      this.mcpProcess.kill();
    }
  }
}

// Create MCP bridge instance
const mcpBridge = new MCPChatBridge();

// Initialize Gemini service (requires API key)
let geminiService = null;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (GEMINI_API_KEY) {
  try {
    geminiService = new GeminiService(GEMINI_API_KEY, mcpBridge);
    console.log('🧠 Gemini AI service initialized');
  } catch (error) {
    console.error('❌ Failed to initialize Gemini:', error.message);
    console.log('💡 Set GEMINI_API_KEY environment variable to enable AI features');
  }
} else {
  console.log('💡 No GEMINI_API_KEY found - running in basic mode');
  console.log('   Set environment variable to enable AI-powered natural language processing');
}

// WebSocket connection handling
wss.on('connection', async (ws) => {
  console.log('👤 New chat client connected');
  
  // Start MCP server for this connection (or reuse existing)
  if (!mcpBridge.mcpProcess) {
    try {
      await mcpBridge.startMCPServer();
      console.log('🔧 MCP server started for chat connections');
    } catch (error) {
      console.error('❌ Failed to start MCP server:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Failed to initialize MCP server'
      }));
      return;
    }
  }

  // Send welcome message with available operations
  try {
    const tools = await mcpBridge.listTools();
    const welcomeMessage = geminiService ? 
      'Welcome to MCP Arithmetic Chat! 🧠 AI-powered math assistant ready. Ask me anything about calculations in natural language!' :
      'Welcome to MCP Arithmetic Chat! I can help you with calculations using pattern matching.';
    
    ws.send(JSON.stringify({
      type: 'welcome',
      message: welcomeMessage,
      availableOperations: tools.map(tool => tool.name),
      aiEnabled: !!geminiService
    }));
  } catch (error) {
    console.error('Failed to get tools list:', error);
  }

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString());
      
      if (message.type === 'chat') {
        const userMessage = message.text.trim();
        console.log('📨 User message:', userMessage);
        
        let result;
        
        if (geminiService) {
          // Use Gemini AI for natural language processing
          console.log('🧠 Processing with Gemini AI...');
          const aiResult = await geminiService.processMessage(userMessage);
          
          result = {
            message: aiResult.response,
            calculation: aiResult.functionCalls?.length > 0 ? aiResult.functionCalls[0] : null,
            aiProcessed: true
          };
        } else {
          // Fallback to pattern matching
          console.log('🔤 Processing with pattern matching...');
          result = await parseMathFromChat(userMessage.toLowerCase(), mcpBridge);
          result.aiProcessed = false;
        }
        
        ws.send(JSON.stringify({
          type: 'response',
          ...result
        }));
      }
    } catch (error) {
      console.error('Error processing message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Sorry, I had trouble processing that request.'
      }));
    }
  });

  ws.on('close', () => {
    console.log('👤 Chat client disconnected');
  });
});

// Parse mathematical expressions from natural language
async function parseMathFromChat(text, mcpBridge) {
  try {
    // Simple patterns for math operations
    const patterns = [
      { regex: /(?:add|plus|\+)\s*(\d+(?:\.\d+)?)\s*(?:and|to|\+)\s*(\d+(?:\.\d+)?)/i, op: 'add' },
      { regex: /(?:subtract|minus|-)\s*(\d+(?:\.\d+)?)\s*(?:from|-)\s*(\d+(?:\.\d+)?)/i, op: 'sub', swap: true },
      { regex: /(\d+(?:\.\d+)?)\s*(?:subtract|minus|-)\s*(\d+(?:\.\d+)?)/i, op: 'sub' },
      { regex: /(?:multiply|times|\*)\s*(\d+(?:\.\d+)?)\s*(?:by|and|\*)\s*(\d+(?:\.\d+)?)/i, op: 'mul' },
      { regex: /(?:divide|\/)\s*(\d+(?:\.\d+)?)\s*(?:by|\/)\s*(\d+(?:\.\d+)?)/i, op: 'div' },
      { regex: /(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)/i, op: 'add' },
      { regex: /(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/i, op: 'sub' },
      { regex: /(\d+(?:\.\d+)?)\s*\*\s*(\d+(?:\.\d+)?)/i, op: 'mul' },
      { regex: /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/i, op: 'div' }
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern.regex);
      if (match) {
        let a = parseFloat(match[1]);
        let b = parseFloat(match[2]);
        
        // Handle "subtract X from Y" -> Y - X
        if (pattern.swap) {
          [a, b] = [b, a];
        }
        
        const result = await mcpBridge.callTool(pattern.op, { a, b });
        
        const operationName = {
          add: 'addition',
          sub: 'subtraction', 
          mul: 'multiplication',
          div: 'division'
        }[pattern.op];
        
        return {
          message: `I performed ${operationName}: ${a} ${getSymbol(pattern.op)} ${b} = ${result}`,
          calculation: { operation: pattern.op, a, b, result: parseFloat(result) }
        };
      }
    }

    // If no math pattern found, provide helpful message
    return {
      message: "I can help you with calculations! Try saying things like:\\n" +
               "• 'Add 10 and 5'\\n" +
               "• '15 - 3'\\n" +
               "• 'Multiply 4 by 6'\\n" +
               "• 'Divide 20 by 4'\\n" +
               "• '7 * 8'\\n" +
               "• '100 / 25'",
      calculation: null
    };
    
  } catch (error) {
    return {
      message: `Error: ${error.message}`,
      calculation: null
    };
  }
}

function getSymbol(op) {
  const symbols = { add: '+', sub: '-', mul: '×', div: '÷' };
  return symbols[op] || op;
}

// Cleanup on exit
process.on('SIGINT', () => {
  console.log('\\n🛑 Shutting down chat server...');
  mcpBridge.stop();
  process.exit(0);
});

console.log('🚀 Starting MCP Chat UI Server...');
console.log('📡 Make sure the arithmetic API is running on http://localhost:3001');