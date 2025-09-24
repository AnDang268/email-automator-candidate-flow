#!/usr/bin/env node

/**
 * API Server to serve email endpoints for Vite development
 * This server provides the /api/email endpoint that the frontend expects
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import the email handler
import emailHandler from './api/email.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:8080', 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Email API Server',
    timestamp: new Date().toISOString(),
    endpoints: ['/api/email']
  });
});

// Email API endpoint - matches what the frontend expects
app.all('/api/email', async (req, res) => {
  try {
    console.log('📧 Processing /api/email request');
    console.log('Method:', req.method);
    console.log('Body:', req.body);

    // Create a mock Next.js-style request/response object
    const mockReq = {
      ...req,
      query: req.query,
      body: req.body,
      method: req.method
    };

    const mockRes = {
      status: (code) => {
        res.status(code);
        return mockRes;
      },
      json: (data) => {
        res.json(data);
        return mockRes;
      },
      setHeader: (name, value) => {
        res.setHeader(name, value);
        return mockRes;
      },
      end: () => {
        res.end();
        return mockRes;
      }
    };

    // Call the email handler
    await emailHandler(mockReq, mockRes);
  } catch (error) {
    console.error('❌ API Error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Catch all for other /api routes
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.path} not found`,
    availableEndpoints: ['/api/email']
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('💥 Unhandled error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 API Server started successfully!');
  console.log(`📧 Email API: http://localhost:${PORT}/api/email`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 CORS enabled for: http://localhost:8080`);
  console.log('');
  console.log('📋 Available endpoints:');
  console.log('  POST /api/email - Send email');
  console.log('  GET /health - Health check');
});

export default app;