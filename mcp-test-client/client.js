#!/usr/bin/env node

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

class MCPArithmeticClient {
  constructor() {
    this.client = null;
    this.serverProcess = null;
  }

  async connect() {
    try {
      // Path to the MCP server script (ES modules compatible)
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);
      const serverScript = path.join(__dirname, '..', 'mcp-arith-server', 'mcp-server.js');
      
      console.log('🚀 Starting MCP server...');
      console.log('📍 Server script path:', serverScript);
      console.log('🔍 __filename:', __filename);
      console.log('🔍 __dirname:', __dirname);
      
      // Spawn the MCP server process
      console.log('🔧 Spawning with args:', ['node', serverScript]);
      this.serverProcess = spawn('node', [serverScript], {
        stdio: ['pipe', 'pipe', 'pipe'], // pipe all stdio streams
        env: {
          ...process.env,
          API_BASE: process.env.API_BASE || 'http://localhost:3001'
        }
      });

      // Handle server errors and output
      this.serverProcess.on('error', (error) => {
        console.error('❌ Failed to start MCP server:', error.message);
        process.exit(1);
      });

      // Log server stderr for debugging
      this.serverProcess.stderr.on('data', (data) => {
        console.error('MCP Server:', data.toString().trim());
      });

      // Wait a moment for the server to start
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('🔄 Server process PID:', this.serverProcess.pid);

      // Create MCP client and connect via stdio
      this.client = new Client(
        {
          name: 'arithmetic-test-client',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      console.log('🔍 stdout:', typeof this.serverProcess.stdout);
      console.log('🔍 stdin:', typeof this.serverProcess.stdin);
      
      const transport = new StdioClientTransport({
        readable: this.serverProcess.stdout,
        writable: this.serverProcess.stdin,
      });

      await this.client.connect(transport);
      console.log('✅ Connected to MCP server');
      
    } catch (error) {
      console.error('❌ Connection failed:', error.message);
      await this.cleanup();
      process.exit(1);
    }
  }

  async listTools() {
    try {
      const response = await this.client.request(
        { method: 'tools/list' },
        { method: 'tools/list' }
      );
      return response.tools;
    } catch (error) {
      console.error('❌ Failed to list tools:', error.message);
      return [];
    }
  }

  async callTool(name, args) {
    try {
      const response = await this.client.request(
        {
          method: 'tools/call',
          params: {
            name,
            arguments: args,
          },
        },
        { method: 'tools/call' }
      );

      return response.content[0]?.text || 'No result';
    } catch (error) {
      throw new Error(`Tool call failed: ${error.message}`);
    }
  }

  async cleanup() {
    if (this.client) {
      try {
        await this.client.close();
      } catch (error) {
        console.error('Warning: Error closing client:', error.message);
      }
    }

    if (this.serverProcess) {
      this.serverProcess.kill();
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const client = new MCPArithmeticClient();

  // Set up cleanup handlers
  process.on('SIGINT', async () => {
    console.log('\\n🛑 Shutting down...');
    await client.cleanup();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await client.cleanup();
    process.exit(0);
  });

  try {
    await client.connect();

    // If no arguments, list available tools
    if (args.length === 0) {
      console.log('\\n📋 Available tools:');
      const tools = await client.listTools();
      tools.forEach(tool => {
        console.log(`  ${tool.name} - ${tool.description}`);
      });
      console.log('\\nUsage: node client.js <tool> <a> <b>');
      console.log('Example: node client.js add 10 20');
      await client.cleanup();
      return;
    }

    // Parse command line arguments
    const [toolName, aStr, bStr] = args;
    
    if (!toolName || aStr === undefined || bStr === undefined) {
      console.error('❌ Usage: node client.js <tool> <a> <b>');
      console.error('Example: node client.js add 10 20');
      await client.cleanup();
      process.exit(1);
    }

    const a = Number(aStr);
    const b = Number(bStr);

    if (isNaN(a) || isNaN(b)) {
      console.error('❌ Both a and b must be valid numbers');
      await client.cleanup();
      process.exit(1);
    }

    // Call the tool
    console.log(`🔢 Calling ${toolName}(${a}, ${b})...`);
    const result = await client.callTool(toolName, { a, b });
    
    if (result.startsWith('Error:')) {
      console.error(`❌ ${result}`);
    } else {
      console.log(`✅ [${toolName}] ${a}, ${b} => ${result}`);
    }

  } catch (error) {
    console.error('❌', error.message);
    process.exit(1);
  } finally {
    await client.cleanup();
  }
}

main();