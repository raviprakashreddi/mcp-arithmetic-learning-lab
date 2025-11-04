#!/usr/bin/env node

// Simple test to call MCP server directly without the complex client
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverScript = path.join(__dirname, '..', 'mcp-arith-server', 'mcp-server.js');

console.log('🚀 Testing MCP server communication...');
console.log('📍 Server script:', serverScript);

const server = spawn('node', [serverScript], {
  stdio: ['pipe', 'pipe', 'inherit'],
  env: { ...process.env, API_BASE: 'http://localhost:3001' }
});

// Send a simple MCP message to list tools
const listToolsMessage = {
  jsonrpc: "2.0",
  id: 1,
  method: "tools/list"
};

console.log('📤 Sending:', JSON.stringify(listToolsMessage));
server.stdin.write(JSON.stringify(listToolsMessage) + '\n');

// Listen for response
server.stdout.on('data', (data) => {
  console.log('📥 Received:', data.toString().trim());
  server.kill();
});

server.on('error', (error) => {
  console.error('❌ Server error:', error);
});

setTimeout(() => {
  console.log('⏰ Timeout - killing server');
  server.kill();
}, 5000);