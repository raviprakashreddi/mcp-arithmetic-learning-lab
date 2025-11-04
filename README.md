# MCP Arithmetic Learning Lab

A complete end-to-end learning project demonstrating the Model Context Protocol (MCP) with three interconnected components.

## 🏗️ Architecture Overview

```
                    ┌─────────────────┐
                    │   Chat UI       │ ◄─── User Browser
                    │ (WebSocket/HTTP)│      (Port 3002)
                    └─────────┬───────┘
                              │ WebSocket
                              ▼
┌─────────────────┐    HTTP     ┌─────────────────┐    stdio    ┌─────────────────┐
│                 │ ◄────────── │                 │ ◄────────── │                 │
│ Arithmetic API  │             │  MCP Server     │             │  Test Client    │
│ (Express)       │ ──────────► │ (@mcp/sdk)      │ ──────────► │ (@mcp/sdk)      │
│                 │  REST calls │                 │  MCP tools  │                 │
└─────────────────┘             └─────────────────┘             └─────────────────┘
     Port 3001                    stdio transport               spawns MCP server
                                       ▲
                                       │ spawns & communicates
                               ┌─────────────────┐
                               │   Chat Server   │
                               │ (Express + WS)  │
                               └─────────────────┘
                                    Port 3002
```

## 📁 Project Structure

```
mcp-arith-lab/
├── README.md                 # This file
├── .gitignore               # Node.js gitignore  
├── .nvmrc                   # Node version (18.20.0)
├── arithmetic-api/          # Express REST API
│   ├── package.json
│   └── server.js           # HTTP endpoints: /add, /sub, /mul, /div
├── mcp-arith-server/       # MCP server wrapping API
│   ├── package.json
│   └── mcp-server.js       # MCP tools via stdio transport
├── mcp-test-client/        # Test client for MCP server
│   ├── package.json
│   ├── client.js           # Original MCP SDK client
│   └── working-client.js   # Simplified working client
└── chat-ui/                # Web-based chat interface
    ├── package.json
    ├── chat-server.js      # Express + WebSocket server
    └── public/
        └── index.html      # Chat UI frontend
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Install all dependencies
cd mcp-arith-lab

# Arithmetic API
cd arithmetic-api
npm install

# MCP Server  
cd ../mcp-arith-server
npm install

# Test Client
cd ../mcp-test-client  
npm install

cd ..
```

### 2. Start the API (Terminal 1)

```bash
cd arithmetic-api
npm start
```

Expected output:
```
🧮 Arithmetic API running at http://localhost:3001
Available endpoints:
  GET/POST /health - Health check
  GET/POST /add   - Addition (a + b)
  GET/POST /sub   - Subtraction (a - b)
  GET/POST /mul   - Multiplication (a * b)
  GET/POST /div   - Division (a / b)
```

### 3. Start the Chat UI (Terminal 2)

```bash
cd chat-ui
npm start
```

Expected output:
```
💬 MCP Chat UI running at http://localhost:3002
🔗 WebSocket server ready for connections
```

**Open your browser to http://localhost:3002** for the interactive chat interface!

### 4. Test the Command Line Client (Terminal 3)

```bash  
cd mcp-test-client

# Test addition
npm run start:add
# Expected: ✅ [add] 10, 20 => 30

# Test division  
npm run start:div
# Expected: ✅ [div] 10, 2 => 5

# Test subtraction
npm run start:sub  
# Expected: ✅ [sub] 15, 5 => 10

# Test multiplication
npm run start:mul
# Expected: ✅ [mul] 6, 7 => 42
```

## � Chat UI Usage

The web-based chat interface provides a natural language way to interact with your MCP system:

**Chat Examples:**
- "add 15 and 25" → **15 + 25 = 40**
- "subtract 8 from 20" → **20 − 8 = 12**  
- "multiply 6 by 7" → **6 × 7 = 42**
- "divide 100 by 4" → **100 ÷ 4 = 25**
- "25 + 17" → **25 + 17 = 42**
- "50 * 3" → **50 × 3 = 150**

**Features:**
- Real-time WebSocket communication
- Natural language parsing
- Visual calculation results
- Connection status monitoring
- Mobile-friendly responsive design

## �🔧 API Testing

Test the arithmetic API directly with curl:

```bash
# Health check
curl http://localhost:3001/health
# {"ok":true}

# Addition (query params)
curl "http://localhost:3001/add?a=15&b=25"  
# {"operation":"add","a":15,"b":25,"result":40}

# Subtraction (JSON body)
curl -X POST http://localhost:3001/sub \\
  -H "Content-Type: application/json" \\
  -d '{"a": 20, "b": 8}'
# {"operation":"sub","a":20,"b":8,"result":12}

# Division by zero (error case)
curl "http://localhost:3001/div?a=10&b=0"
# {"error":"Division by zero"}

# Invalid input (error case)  
curl "http://localhost:3001/mul?a=hello&b=5"
# {"error":"Both a and b must be valid numbers"}
```

## 🔍 MCP Server Testing

The MCP server can be tested standalone:

```bash
cd mcp-test-client

# List available tools
node client.js
# 📋 Available tools:
#   add - Add two numbers
#   sub - Subtract second number from first number  
#   mul - Multiply two numbers
#   div - Divide first number by second number

# Call specific tools
node client.js add 100 50    # ✅ [add] 100, 50 => 150
node client.js div 100 0     # ❌ Error: Failed to call arithmetic API: Division by zero
```

## ⚙️ Configuration

### Environment Variables

- `API_BASE` - Base URL for arithmetic API (default: `http://localhost:3001`)
- `PORT` - API server port (default: `3001`)

### Usage Examples

```bash
# Use different API URL
API_BASE=http://localhost:8080 node client.js add 5 3

# Run API on different port
PORT=8080 npm start  # in arithmetic-api/
```

## 🔌 Integrating with MCP Hosts

To use this MCP server with Claude Desktop or other MCP hosts, add this configuration:

### Claude Desktop Config

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "arithmetic": {
      "command": "node", 
      "args": ["/absolute/path/to/mcp-arith-lab/mcp-arith-server/mcp-server.js"],
      "env": {
        "API_BASE": "http://localhost:3001"
      }
    }
  }
}
```

### Other MCP Hosts

Use these parameters:
- **Command**: `node`
- **Args**: `["/path/to/mcp-server.js"]`  
- **Transport**: `stdio`
- **Environment**: `API_BASE=http://localhost:3001`

## 🧪 Error Handling Examples

The system demonstrates proper error propagation:

```bash
# API errors propagate through MCP
node client.js div 10 0
# ❌ Error: Failed to call arithmetic API: Division by zero

# Invalid tool names  
node client.js invalid 1 2
# ❌ Tool call failed: Unknown tool: invalid

# Missing arguments
node client.js add 1  
# ❌ Usage: node client.js <tool> <a> <b>
```

## 📚 Learning Outcomes

This project demonstrates:

1. **REST API Design** - Express server with validation and error handling
2. **MCP Server Implementation** - Tool registration, stdio transport, API wrapping  
3. **MCP Client Usage** - Process spawning, tool calling, connection management
4. **Error Propagation** - How errors flow from API → MCP Server → Client
5. **Development Workflow** - Multi-component system with clear interfaces

## 🛠️ Troubleshooting

### Common Issues

**"ECONNREFUSED" errors**
- Ensure the arithmetic API is running on port 3001
- Check if another service is using the port

**"spawn ENOENT" errors**  
- Verify Node.js is installed and in PATH
- Check file permissions on scripts

**MCP connection timeouts**
- Ensure MCP server script path is correct
- Verify dependencies are installed

### Debug Mode

Enable detailed logging:

```bash
# MCP server debug output goes to stderr
cd mcp-test-client
node client.js add 1 2 2>debug.log
```

## 📄 License

MIT - Feel free to use this for learning and experimentation.