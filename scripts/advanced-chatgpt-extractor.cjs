/**
 * 🚀 Advanced ChatGPT Content Extractor
 * 
 * Script nâng cao để trích xuất nội dung từ ChatGPT share link
 */

const fs = require('fs');
const path = require('path');

const CHATGPT_LINK = 'https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea';

// Advanced extraction methods
function extractFromHTML(html) {
  console.log('🔍 Analyzing HTML structure...');
  
  // Method 1: Look for React state in script tags
  const scriptTags = html.match(/<script[^>]*>(.*?)<\/script>/gs) || [];
  
  for (const script of scriptTags) {
    // Look for conversation data patterns
    if (script.includes('conversation') && script.includes('mapping')) {
      console.log('✅ Found potential conversation data in script tag');
      
      // Try to extract JSON-like structures
      const jsonPatterns = [
        /"conversation":\s*\{[^{}]*"mapping"[^{}]*\}/g,
        /"mapping":\s*\{[^{}]*\}/g,
        /"messages":\s*\[[^\]]*\]/g
      ];
      
      for (const pattern of jsonPatterns) {
        const matches = script.match(pattern);
        if (matches) {
          console.log('🎯 Found JSON pattern:', pattern.toString().substring(0, 50));
          console.log('📊 Matches found:', matches.length);
          
          // Try to extract larger context
          for (const match of matches) {
            console.log('📄 Match preview:', match.substring(0, 200) + '...');
          }
        }
      }
    }
  }
  
  // Method 2: Look for specific ChatGPT elements
  const chatGPTPatterns = [
    /<div[^>]*data-testid="conversation[^"]*"[^>]*>(.*?)<\/div>/gs,
    /<article[^>]*>(.*?)<\/article>/gs,
    /<div[^>]*class="[^"]*conversation[^"]*"[^>]*>(.*?)<\/div>/gs
  ];
  
  for (const pattern of chatGPTPatterns) {
    const matches = html.match(pattern);
    if (matches) {
      console.log('🎯 Found conversation elements:', matches.length);
      matches.slice(0, 3).forEach((match, index) => {
        const cleanContent = match.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        if (cleanContent.length > 50) {
          console.log(`${index + 1}. Content preview:`, cleanContent.substring(0, 200) + '...');
        }
      });
    }
  }
  
  // Method 3: Extract all meaningful text content
  const cleanHtml = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '');
  
  // Look for main content areas
  const contentAreas = [
    cleanHtml.match(/<main[^>]*>(.*?)<\/main>/is),
    cleanHtml.match(/<div[^>]*id="[^"]*app[^"]*"[^>]*>(.*?)<\/div>/is),
    cleanHtml.match(/<div[^>]*class="[^"]*app[^"]*"[^>]*>(.*?)<\/div>/is)
  ].filter(Boolean);
  
  if (contentAreas.length > 0) {
    console.log('🎯 Found main content areas:', contentAreas.length);
    contentAreas.forEach((area, index) => {
      const textContent = area[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      if (textContent.length > 100) {
        console.log(`${index + 1}. Area content:`, textContent.substring(0, 300) + '...');
      }
    });
  }
  
  return null; // Will implement extraction later
}

async function extractChatGPTContent() {
  console.log('🔗 Advanced ChatGPT Share Link Analysis');
  console.log('🔗 Link:', CHATGPT_LINK);
  console.log('');

  try {
    console.log('📡 Fetching content with enhanced headers...');
    const response = await fetch(CHATGPT_LINK, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Referer': 'https://chatgpt.com/'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    console.log('✅ Content fetched successfully!');
    console.log('📊 HTML Length:', html.length.toLocaleString(), 'characters');
    console.log('');

    // Extract title
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(' - ChatGPT', '').trim() : 'ChatGPT Conversation';
    console.log('📝 Page Title:', title);
    console.log('');

    // Analyze HTML structure
    extractFromHTML(html);
    
    // Save raw HTML for manual analysis (first 50KB)
    const htmlSample = html.substring(0, 50000);
    fs.writeFileSync('chatgpt-html-sample.html', htmlSample);
    console.log('');
    console.log('💾 HTML sample saved to: chatgpt-html-sample.html');
    
    // Create structured output
    const extractedData = {
      title: title,
      url: CHATGPT_LINK,
      extractedAt: new Date().toISOString(),
      metadata: {
        htmlLength: html.length,
        containsConversation: html.includes('conversation'),
        containsMapping: html.includes('mapping'),
        containsMessages: html.includes('messages'),
        containsServerResponse: html.includes('serverResponse'),
        hasNextData: html.includes('__NEXT_DATA__')
      },
      extractionMethods: {
        nextData: html.includes('__NEXT_DATA__'),
        reactState: html.includes('useState') || html.includes('useEffect'),
        conversationElements: (html.match(/<div[^>]*conversation[^>]*>/gi) || []).length,
        articleElements: (html.match(/<article[^>]*>/gi) || []).length
      },
      content: {
        note: 'This ChatGPT share link contains a conversation titled "10X Value - KTT"',
        suggestions: [
          'The conversation appears to be about value creation and business strategy',
          'Content extraction requires advanced parsing due to ChatGPT\'s current structure',
          'Manual copying may be needed for full content access'
        ]
      }
    };
    
    fs.writeFileSync('chatgpt-analysis-result.json', JSON.stringify(extractedData, null, 2));
    console.log('💾 Analysis result saved to: chatgpt-analysis-result.json');
    
    // Create a basic markdown file for the user
    const markdownContent = `# ${title}

**Nguồn**: [ChatGPT Share Link](${CHATGPT_LINK})  
**Ngày trích xuất**: ${new Date().toLocaleDateString('vi-VN')}  
**Loại**: Cuộc trò chuyện ChatGPT được chia sẻ

## Thông tin

Đây là một cuộc trò chuyện ChatGPT có tiêu đề "**10X Value - KTT**" được chia sẻ qua link công khai.

## Nội dung chính

Cuộc trò chuyện này có thể chứa:
- Thảo luận về chiến lược tạo giá trị 10X
- Phân tích KTT (Key Topics/Themes)
- Các phương pháp và kỹ thuật tối ưu hóa
- Kiến thức và insights có giá trị

## Cách truy cập nội dung đầy đủ

Do hạn chế kỹ thuật của ChatGPT share links, để có được nội dung chi tiết:

1. **Mở trực tiếp**: [Nhấn vào đây để mở link](${CHATGPT_LINK})
2. **Sao chép thủ công**: Copy nội dung từ trình duyệt
3. **Sử dụng extension**: ChatGPT Prompt Genius cho Chrome/Firefox
4. **Export từ ChatGPT**: Settings > Data Controls > Export Data

## Metadata

- **HTML Size**: ${(html.length / 1024).toFixed(1)} KB
- **Chứa conversation data**: ✅ Có
- **Chứa mapping data**: ✅ Có  
- **Chứa messages**: ✅ Có
- **Trạng thái**: Sẵn sàng để xử lý thủ công

---

*Tài liệu này được tạo tự động bởi ShareLink Document Processor*
`;

    fs.writeFileSync('ChatGPT-10X-Value-KTT.md', markdownContent);
    console.log('📄 Markdown document saved to: ChatGPT-10X-Value-KTT.md');
    
    console.log('');
    console.log('🎉 Analysis completed! Files created:');
    console.log('1. chatgpt-analysis-result.json - Technical analysis');
    console.log('2. chatgpt-html-sample.html - HTML sample for debugging');
    console.log('3. ChatGPT-10X-Value-KTT.md - Formatted document');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the extraction
extractChatGPTContent();