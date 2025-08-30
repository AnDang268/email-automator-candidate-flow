import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

// Enhanced ChatGPT content extraction function
function extractChatGPTContent(html: string) {
  console.log('🔍 Starting ChatGPT content extraction...')
  
  // Try multiple methods to extract content
  const extractors = [
    extractFromNextData,
    extractFromScriptTags, 
    extractFromConversationElements,
    extractFromArticleElements,
    extractFromDataAttributes
  ]
  
  for (const extractor of extractors) {
    try {
      const result = extractor(html)
      if (result && result.messages && result.messages.length > 0) {
        console.log(`✅ Successfully extracted using ${extractor.name}:`, result.messages.length, 'messages')
        return result
      }
    } catch (error) {
      console.log(`❌ ${extractor.name} failed:`, error.message)
    }
  }
  
  // Fallback: basic text extraction
  console.log('⚠️ All extractors failed, using fallback...')
  return extractBasicContent(html)
}

// Method 1: Extract from Next.js data
function extractFromNextData(html: string) {
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)
  if (!nextDataMatch) throw new Error('No __NEXT_DATA__ found')
  
  const data = JSON.parse(nextDataMatch[1])
  const conversation = data?.props?.pageProps?.serverResponse?.data
  
  if (!conversation || !conversation.mapping) {
    throw new Error('No conversation mapping found')
  }
  
  const messages = []
  const title = conversation.title || 'ChatGPT Conversation'
  
  // Extract messages from mapping
  Object.values(conversation.mapping).forEach(node => {
    const message = node?.message
    if (message && message.content && message.content.parts) {
      const content = message.content.parts.join(' ')
      if (content.trim()) {
        messages.push({
          role: message.author?.role || 'unknown',
          content: content,
          timestamp: new Date(message.create_time * 1000).toISOString()
        })
      }
    }
  })
  
  return { title, messages }
}

// Method 2: Extract from script tags containing conversation data
function extractFromScriptTags(html: string) {
  const scriptTags = html.match(/<script[^>]*>(.*?)<\/script>/gs) || []
  
  for (const script of scriptTags) {
    if (script.includes('conversation') || script.includes('messages')) {
      // Try to extract JSON-like data
      const jsonMatch = script.match(/\{[^}]*"conversation"[^}]*\}/g)
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[0])
          if (data.conversation && data.conversation.messages) {
            return {
              title: data.conversation.title || 'ChatGPT Conversation',
              messages: data.conversation.messages
            }
          }
        } catch (e) {
          continue
        }
      }
    }
  }
  
  throw new Error('No conversation data in scripts')
}

// Method 3: Extract from conversation DOM elements
function extractFromConversationElements(html: string) {
  const messages = []
  
  // Look for various ChatGPT conversation patterns
  const patterns = [
    /<div[^>]*data-message-author-role="(user|assistant)"[^>]*>(.*?)<\/div>/gs,
    /<div[^>]*class="[^"]*message[^"]*"[^>]*data-author="(user|assistant)"[^>]*>(.*?)<\/div>/gs,
    /<article[^>]*class="[^"]*conversation[^"]*"[^>]*>(.*?)<\/article>/gs
  ]
  
  for (const pattern of patterns) {
    const matches = html.match(pattern) || []
    for (const match of matches) {
      const roleMatch = match.match(/(?:data-message-author-role|data-author)="(user|assistant)"/)
      const role = roleMatch ? roleMatch[1] : 'unknown'
      
      // Extract text content
      const content = match.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
      
      if (content.length > 10) {
        messages.push({
          role,
          content,
          timestamp: new Date().toISOString()
        })
      }
    }
  }
  
  if (messages.length === 0) {
    throw new Error('No conversation elements found')
  }
  
  return {
    title: 'ChatGPT Conversation',
    messages
  }
}

// Method 4: Extract from article elements (newer ChatGPT structure)
function extractFromArticleElements(html: string) {
  const articlePattern = /<article[^>]*>(.*?)<\/article>/gs
  const articles = html.match(articlePattern) || []
  
  const messages = []
  
  for (const article of articles) {
    // Extract role from data attributes or classes
    const userMatch = article.match(/data-testid="conversation-turn-[0-9]+"/)
    const assistantMatch = article.match(/gizmo|assistant|ai-response/)
    
    let role = 'unknown'
    if (userMatch) role = 'user'
    else if (assistantMatch) role = 'assistant'
    
    // Extract content
    const content = article.replace(/<script[^>]*>.*?<\/script>/gs, '')
                        .replace(/<style[^>]*>.*?<\/style>/gs, '')
                        .replace(/<[^>]*>/g, ' ')
                        .replace(/\s+/g, ' ')
                        .trim()
    
    if (content.length > 20) {
      messages.push({
        role,
        content: content.substring(0, 5000), // Limit length
        timestamp: new Date().toISOString()
      })
    }
  }
  
  if (messages.length === 0) {
    throw new Error('No article elements with content found')
  }
  
  return {
    title: 'ChatGPT Conversation',
    messages
  }
}

// Method 5: Extract using data attributes
function extractFromDataAttributes(html: string) {
  const messages = []
  
  // Look for elements with conversation-related data attributes
  const dataPattern = /<[^>]*data-[^>]*(?:conversation|message|chat)[^>]*>(.*?)<\/[^>]*>/gs
  const matches = html.match(dataPattern) || []
  
  for (const match of matches) {
    const content = match.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    
    if (content.length > 20 && content.length < 10000) {
      const role = match.includes('user') ? 'user' : 'assistant'
      messages.push({
        role,
        content,
        timestamp: new Date().toISOString()
      })
    }
  }
  
  if (messages.length === 0) {
    throw new Error('No data attributes with content found')
  }
  
  return {
    title: 'ChatGPT Conversation',
    messages
  }
}

// Fallback: basic content extraction
function extractBasicContent(html: string) {
  // Extract title
  const titleMatch = html.match(/<title>(.*?)<\/title>/i)
  const title = titleMatch ? titleMatch[1].replace(' - ChatGPT', '').trim() : 'ChatGPT Conversation'
  
  // Remove scripts, styles, and navigation
  const cleanHtml = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                        .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
                        .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
                        .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
  
  // Extract main content
  const textContent = cleanHtml.replace(/<[^>]*>/g, ' ')
                               .replace(/\s+/g, ' ')
                               .trim()
  
  // Create a single comprehensive message if we can't parse individual messages
  const messages = [{
    role: 'assistant',
    content: textContent.substring(0, 20000), // Increased limit
    timestamp: new Date().toISOString()
  }]
  
  return { title, messages }
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const { url } = await req.json()

    if (!url) {
      return new Response(
        JSON.stringify({ error: 'URL is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('🌐 Fetching URL:', url)

    // Enhanced headers for better ChatGPT compatibility
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    })

    if (!response.ok) {
      return new Response(
        JSON.stringify({ 
          error: `Failed to fetch: ${response.status} ${response.statusText}`,
          status: response.status,
          statusText: response.statusText
        }),
        { 
          status: response.status, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const content = await response.text()
    console.log('📄 Content fetched, length:', content.length)
    
    // Special handling for ChatGPT URLs
    let extractedData = null
    if (url.includes('chatgpt.com') || url.includes('chat.openai.com')) {
      console.log('🤖 Detected ChatGPT URL, applying enhanced extraction...')
      try {
        extractedData = extractChatGPTContent(content)
        console.log('✅ ChatGPT extraction successful:', {
          title: extractedData.title,
          messagesCount: extractedData.messages.length,
          totalLength: extractedData.messages.reduce((sum, msg) => sum + msg.content.length, 0)
        })
      } catch (error) {
        console.log('❌ ChatGPT extraction failed:', error.message)
        console.log('🔄 Falling back to basic content extraction...')
      }
    }
    
    return new Response(
      JSON.stringify({ 
        content,
        extractedData,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        contentLength: content.length,
        isChatGPT: url.includes('chatgpt.com') || url.includes('chat.openai.com'),
        extractionSuccess: !!extractedData
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Fetch ShareLink error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        details: error.toString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

serve(handler)