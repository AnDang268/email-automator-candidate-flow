/**
 * 🔍 Simple ChatGPT Link Content Extractor
 * 
 * Script đơn giản để test trích xuất nội dung từ ChatGPT share link
 */

const fs = require('fs');
const path = require('path');

const CHATGPT_LINK = 'https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea';

async function extractChatGPTContent() {
  console.log('🔗 Testing ChatGPT Share Link:', CHATGPT_LINK);
  console.log('');

  try {
    console.log('📡 Fetching content...');
    const response = await fetch(CHATGPT_LINK, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    console.log('📄 Content fetched successfully!');
    console.log('📊 HTML Length:', html.length, 'characters');
    console.log('');

    // Analyze content structure
    console.log('🔍 Content Analysis:');
    console.log('- Contains __NEXT_DATA__:', html.includes('__NEXT_DATA__'));
    console.log('- Contains "conversation":', html.includes('conversation'));
    console.log('- Contains "mapping":', html.includes('mapping'));
    console.log('- Contains "messages":', html.includes('messages'));
    console.log('- Contains "serverResponse":', html.includes('serverResponse'));
    console.log('');

    // Extract title
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(' - ChatGPT', '').trim() : 'Unknown';
    console.log('📝 Extracted Title:', title);
    console.log('');

    // Try to extract __NEXT_DATA__
    const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
    if (nextDataMatch) {
      try {
        const data = JSON.parse(nextDataMatch[1]);
        console.log('✅ Found __NEXT_DATA__!');
        console.log('📊 Data structure keys:', Object.keys(data));
        
        const pageProps = data?.props?.pageProps;
        if (pageProps) {
          console.log('📊 PageProps keys:', Object.keys(pageProps));
          
          const serverResponse = pageProps?.serverResponse;
          if (serverResponse) {
            console.log('📊 ServerResponse keys:', Object.keys(serverResponse));
            
            const conversationData = serverResponse?.data;
            if (conversationData) {
              console.log('📊 Conversation data keys:', Object.keys(conversationData));
              console.log('📝 Conversation title:', conversationData.title);
              console.log('📊 Mapping entries:', conversationData.mapping ? Object.keys(conversationData.mapping).length : 0);
              
              if (conversationData.mapping) {
                const messages = [];
                Object.values(conversationData.mapping).forEach(node => {
                  const message = node?.message;
                  if (message?.content?.parts) {
                    const content = message.content.parts.join(' ');
                    if (content.trim()) {
                      messages.push({
                        role: message.author?.role || 'unknown',
                        content: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
                        timestamp: new Date(message.create_time * 1000).toISOString()
                      });
                    }
                  }
                });
                
                console.log('💬 Extracted Messages:');
                messages.forEach((msg, index) => {
                  console.log(`${index + 1}. [${msg.role}] ${msg.content}`);
                });
                
                // Save to file
                const outputData = {
                  title: conversationData.title || title,
                  url: CHATGPT_LINK,
                  extractedAt: new Date().toISOString(),
                  messages: messages.map(msg => ({
                    role: msg.role,
                    content: msg.content.replace('...', ''), // Remove truncation for file
                    timestamp: msg.timestamp
                  }))
                };
                
                fs.writeFileSync('chatgpt-extracted-content.json', JSON.stringify(outputData, null, 2));
                console.log('');
                console.log('💾 Content saved to: chatgpt-extracted-content.json');
                return;
              }
            }
          }
        }
      } catch (e) {
        console.log('❌ Failed to parse __NEXT_DATA__:', e.message);
      }
    } else {
      console.log('❌ No __NEXT_DATA__ found in HTML');
    }

    // Fallback: save basic HTML info
    console.log('');
    console.log('📄 Creating fallback content...');
    const fallbackData = {
      title: title,
      url: CHATGPT_LINK,
      extractedAt: new Date().toISOString(),
      status: 'fallback_extraction',
      note: 'ChatGPT share link content could not be automatically extracted due to technical limitations',
      htmlLength: html.length,
      suggestions: [
        'Open the link in browser and copy content manually',
        'Use ChatGPT Prompt Genius browser extension',
        'Export data directly from ChatGPT account settings'
      ]
    };
    
    fs.writeFileSync('chatgpt-fallback-info.json', JSON.stringify(fallbackData, null, 2));
    console.log('💾 Fallback info saved to: chatgpt-fallback-info.json');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the extraction
extractChatGPTContent();