#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fetch from 'node-fetch';

// Configuration
const API_BASE = process.env.API_BASE || 'http://localhost:3001';

// MCP Server instance
const server = new Server(
  {
    name: 'arithmetic-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Helper function to make API calls
async function callArithmeticAPI(operation, a, b) {
  try {
    const url = `${API_BASE}/${operation}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ a, b }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `API call failed with status ${response.status}`);
    }
    
    return data.result;
  } catch (error) {
    throw new Error(`Failed to call arithmetic API: ${error.message}`);
  }
}

// Define the arithmetic tools
const tools = [
  {
    name: 'add',
    description: 'Add two numbers',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'number', description: 'First number' },
        b: { type: 'number', description: 'Second number' },
      },
      required: ['a', 'b'],
    },
  },
  {
    name: 'sub',
    description: 'Subtract second number from first number',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'number', description: 'First number (minuend)' },
        b: { type: 'number', description: 'Second number (subtrahend)' },
      },
      required: ['a', 'b'],
    },
  },
  {
    name: 'mul',
    description: 'Multiply two numbers',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'number', description: 'First number' },
        b: { type: 'number', description: 'Second number' },
      },
      required: ['a', 'b'],
    },
  },
  {
    name: 'div',
    description: 'Divide first number by second number',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'number', description: 'First number (dividend)' },
        b: { type: 'number', description: 'Second number (divisor)' },
      },
      required: ['a', 'b'],
    },
  },
];

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools,
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Validate tool exists
    if (!tools.find(tool => tool.name === name)) {
      throw new Error(`Unknown tool: ${name}`);
    }

    // Validate arguments
    if (!args || typeof args.a !== 'number' || typeof args.b !== 'number') {
      throw new Error('Invalid arguments: both a and b must be numbers');
    }

    // Call the arithmetic API
    const result = await callArithmeticAPI(name, args.a, args.b);

    return {
      content: [
        {
          type: 'text',
          text: String(result),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  console.error('🔧 MCP Arithmetic Server starting...');
  console.error(`📡 API Base URL: ${API_BASE}`);
  console.error('📝 Available tools: add, sub, mul, div');
  console.error('⚡ Ready to accept MCP connections via stdio');
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('💥 Server failed to start:', error);
  process.exit(1);
});