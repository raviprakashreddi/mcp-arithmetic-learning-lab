#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverScript = path.join(__dirname, '..', 'mcp-arith-server', 'mcp-server.js');

class SimpleMCPClient {
  constructor() {
    this.server = null;
    this.messageId = 0;
  }

  async start() {
    console.log('🚀 Starting MCP Arithmetic Client...');
    
    this.server = spawn('node', [serverScript], {
      stdio: ['pipe', 'pipe', 'inherit'],
      env: { ...process.env, API_BASE: 'http://localhost:3001' }
    });

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('✅ MCP Server ready');

    return this;
  }

  async sendMessage(method, params = {}) {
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
            this.server.stdout.off('data', onData);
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

      this.server.stdout.on('data', onData);

      // Send message
      this.server.stdin.write(JSON.stringify(message) + '\n');

      // Timeout after 5 seconds
      setTimeout(() => {
        this.server.stdout.off('data', onData);
        reject(new Error('Request timeout'));
      }, 5000);
    });
  }

  async listTools() {
    const result = await this.sendMessage('tools/list');
    return result.tools;
  }

  async callTool(name, args) {
    const result = await this.sendMessage('tools/call', {
      name,
      arguments: args
    });
    return result.content[0]?.text || 'No result';
  }

  stop() {
    if (this.server) {
      this.server.kill();
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const client = new SimpleMCPClient();

  try {
    await client.start();

    if (args.length === 0) {
      // List tools
      console.log('\n📋 Available tools:');
      const tools = await client.listTools();
      tools.forEach(tool => {
        console.log(`  ${tool.name} - ${tool.description}`);
      });
      console.log('\nUsage: node working-client.js <tool> <a> <b>');
      console.log('Example: node working-client.js add 10 20');
    } else {
      // Call tool
      const [toolName, aStr, bStr] = args;
      
      if (!toolName || aStr === undefined || bStr === undefined) {
        console.error('❌ Usage: node working-client.js <tool> <a> <b>');
        process.exit(1);
      }

      const a = Number(aStr);
      const b = Number(bStr);

      if (isNaN(a) || isNaN(b)) {
        console.error('❌ Both a and b must be valid numbers');
        process.exit(1);
      }

      console.log(`🔢 Computing ${toolName}(${a}, ${b})...`);
      const result = await client.callTool(toolName, { a, b });
      
      if (result.startsWith('Error:')) {
        console.error(`❌ ${result}`);
      } else {
        console.log(`✅ [${toolName}] ${a}, ${b} => ${result}`);
      }
    }

  } catch (error) {
    console.error('❌', error.message);
    process.exit(1);
  } finally {
    client.stop();
  }
}

// Handle cleanup
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  process.exit(0);
});

main();