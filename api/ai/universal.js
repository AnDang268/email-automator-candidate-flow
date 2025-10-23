// Vercel Serverless Function for Universal AI Provider
// Production-ready endpoint for /api/ai/universal

import { createClient } from '@supabase/supabase-js';

// Dynamic AI Provider loader based on app_config
async function getAIProviders(supabase) {
  const providers = {};
  
  // Get all AI provider configs from app_config
  const { data: configs } = await supabase
    .from('app_config')
    .select('key, value')
    .like('key', 'ai.providers.%');

  // Initialize default configs if not exists
  const defaultConfigs = [
    { key: 'ai.providers.gemini.enabled', value: 'true' },
    { key: 'ai.providers.gemini.api_key', value: process.env.GEMINI_API_KEY || '' },
    { key: 'ai.providers.gemini.model', value: 'gemini-1.5-flash' },
    { key: 'ai.active_provider', value: 'gemini' }
  ];

  // Check existing keys to avoid conflicts
  const existingKeys = configs?.map(c => c.key) || [];
  const missingConfigs = defaultConfigs.filter(dc => !existingKeys.includes(dc.key));
  
  if (missingConfigs.length > 0) {
    // Insert missing configs with proper app_config structure
    const insertData = missingConfigs.map(mc => ({
      key: mc.key,
      value: mc.value,
      description: `AI provider configuration for ${mc.key.split('.').pop()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    await supabase
      .from('app_config')
      .insert(insertData);
  }

  // Re-fetch all configs after potential inserts
  const { data: allConfigs } = await supabase
    .from('app_config')
    .select('key, value')
    .like('key', 'ai.providers.%');

  // Build provider config object
  const providerConfigs = {};
  allConfigs?.forEach(config => {
    const parts = config.key.split('.');
    const provider = parts[2]; // ai.providers.{provider}.{setting}
    const setting = parts[3];
    
    if (!providerConfigs[provider]) {
      providerConfigs[provider] = {};
    }
    providerConfigs[provider][setting] = config.value;
  });

  // Only load enabled providers with API keys
  for (const [providerName, config] of Object.entries(providerConfigs)) {
    if (config.enabled === 'true' && config.api_key && config.api_key.length > 0) {
      providers[providerName] = await createProviderFunction(providerName, config);
    }
  }

  return providers;
}

// Dynamic provider function creator
async function createProviderFunction(providerName, config) {
  switch (providerName) {
    case 'gemini':
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      return async (content, options = {}) => {
        const genAI = new GoogleGenerativeAI(config.api_key);
        const model = genAI.getGenerativeModel({ model: config.model });
        
        const result = await model.generateContent(content);
        const response = await result.response;
        return {
          text: response.text(),
          provider: 'gemini',
          model: config.model,
          usage: { tokens: response.text().length }
        };
      };

    case 'openai':
      if (!process.env.OPENAI_API_KEY && !config.api_key) return null;
      const { OpenAI } = await import('openai');
      return async (content, options = {}) => {
        const openai = new OpenAI({ apiKey: config.api_key });
        const completion = await openai.chat.completions.create({
          model: config.model,
          messages: [{ role: 'user', content }],
          max_tokens: options.maxTokens || 1000,
        });
        
        return {
          text: completion.choices[0].message.content,
          provider: 'openai',
          model: config.model,
          usage: completion.usage
        };
      };

    case 'claude':
      if (!process.env.CLAUDE_API_KEY && !config.api_key) return null;
      const { Anthropic } = await import('@anthropic-ai/sdk');
      return async (content, options = {}) => {
        const anthropic = new Anthropic({ apiKey: config.api_key });
        const message = await anthropic.messages.create({
          model: config.model,
          max_tokens: options.maxTokens || 1000,
          messages: [{ role: 'user', content }],
        });
        
        return {
          text: message.content[0].text,
          provider: 'claude',
          model: config.model,
          usage: message.usage
        };
      };

    default:
      return null;
  }
}

export default async function handler(req, res) {
  // CORS headers for production
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Method not allowed' 
    });
  }

  try {
    const { content, preferredProvider, format = 'text', fallback = true, maxTokens = 1000 } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: 'Content is required'
      });
    }

    // Initialize Supabase client for config
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role for server-side
    );

    // Get dynamic AI providers from app_config
    const AI_PROVIDERS = await getAIProviders(supabase);

    if (Object.keys(AI_PROVIDERS).length === 0) {
      return res.status(500).json({
        success: false,
        error: 'No AI providers configured or available'
      });
    }

    // Get active provider from config
    let activeProvider = preferredProvider;
    if (!activeProvider) {
      const { data: configData } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ai.active_provider')
        .single();
      
      activeProvider = configData?.value || Object.keys(AI_PROVIDERS)[0];
    }

    // Try providers in order: preferred -> active -> all available
    let result;
    let fallbackUsed = false;
    const availableProviders = Object.keys(AI_PROVIDERS);
    const providerOrder = [
      activeProvider,
      ...availableProviders.filter(p => p !== activeProvider)
    ].filter(Boolean);
    
    for (const provider of providerOrder) {
      if (!AI_PROVIDERS[provider]) continue;
      
      try {
        console.log(`🤖 Trying provider: ${provider}`);
        result = await AI_PROVIDERS[provider](content, { maxTokens });
        
        if (provider !== activeProvider) {
          fallbackUsed = true;
        }
        break;
        
      } catch (error) {
        console.error(`❌ ${provider} failed:`, error.message);
        if (!fallback) {
          throw error;
        }
        continue;
      }
    }

    if (!result) {
      return res.status(500).json({
        success: false,
        error: 'All configured AI providers failed'
      });
    }

    // Format response based on requested format
    if (format === 'json') {
      try {
        const jsonMatch = result.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          result.text = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // Keep as text if JSON parsing fails
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        ...result,
        fallbackUsed,
        format,
        timestamp: new Date().toISOString(),
        availableProviders: availableProviders
      }
    });

  } catch (error) {
    console.error('❌ Universal AI endpoint error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}