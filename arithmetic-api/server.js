import express from 'express';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware for JSON parsing
app.use(express.json());

// Helper function to validate and parse numbers
function parseNumbers(req) {
  let { a, b } = req.method === 'GET' ? req.query : req.body;
  
  // Convert strings to numbers
  a = Number(a);
  b = Number(b);
  
  // Validate inputs
  if (isNaN(a) || isNaN(b)) {
    throw new Error('Both a and b must be valid numbers');
  }
  
  return { a, b };
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// Addition endpoint
app.all('/add', (req, res) => {
  try {
    const { a, b } = parseNumbers(req);
    const result = a + b;
    res.json({ operation: 'add', a, b, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Subtraction endpoint
app.all('/sub', (req, res) => {
  try {
    const { a, b } = parseNumbers(req);
    const result = a - b;
    res.json({ operation: 'sub', a, b, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Multiplication endpoint
app.all('/mul', (req, res) => {
  try {
    const { a, b } = parseNumbers(req);
    const result = a * b;
    res.json({ operation: 'mul', a, b, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Division endpoint
app.all('/div', (req, res) => {
  try {
    const { a, b } = parseNumbers(req);
    
    // Check for division by zero
    if (b === 0) {
      return res.status(400).json({ error: 'Division by zero' });
    }
    
    const result = a / b;
    res.json({ operation: 'div', a, b, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🧮 Arithmetic API running at http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  GET/POST /health - Health check');
  console.log('  GET/POST /add   - Addition (a + b)');
  console.log('  GET/POST /sub   - Subtraction (a - b)');
  console.log('  GET/POST /mul   - Multiplication (a * b)');
  console.log('  GET/POST /div   - Division (a / b)');
});