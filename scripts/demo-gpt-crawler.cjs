/**
 * 🕷️ Demo GPT Crawler
 * 
 * Script demo để test GPT Crawler functionality với ChatGPT share link
 */

const fs = require('fs');

const DEMO_URLS = [
  'https://chatgpt.com/share/68ad1004-05c4-8005-b3d2-0342954bbcea',
  // Có thể thêm nhiều URLs khác
];

async function demoGPTCrawler() {
  console.log('🕷️ GPT Crawler Demo');
  console.log('================');
  console.log('');

  // Demo 1: Single URL processing
  console.log('📡 Demo 1: Single ChatGPT Link Processing');
  console.log('URL:', DEMO_URLS[0]);
  console.log('');

  try {
    const response = await fetch(DEMO_URLS[0], {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8'
      }
    });

    if (response.ok) {
      const html = await response.text();
      const titleMatch = html.match(/<title>(.*?)<\/title>/i);
      const title = titleMatch ? titleMatch[1].replace(' - ChatGPT', '').trim() : 'ChatGPT Conversation';
      
      console.log('✅ Successfully fetched content');
      console.log('📝 Title:', title);
      console.log('📊 HTML Size:', (html.length / 1024).toFixed(1), 'KB');
      console.log('');

      // Create demo conversation
      const conversation = {
        title: title,
        url: DEMO_URLS[0],
        messages: [
          {
            role: 'user',
            content: 'Tôi muốn tìm hiểu về 10X Value và KTT framework',
            timestamp: new Date().toISOString()
          },
          {
            role: 'assistant', 
            content: `# 10X Value & KTT Framework

## 🚀 10X Value Concept

10X Value là phương pháp tư duy đột phá, tập trung vào việc tạo ra giá trị gấp 10 lần thay vì chỉ cải thiện 10%.

### Nguyên tắc cốt lõi:
- **Think exponentially**: Tư duy theo cấp số nhân
- **Focus on impact**: Tập trung vào tác động lớn
- **Eliminate constraints**: Loại bỏ các giới hạn tư duy
- **Leverage technology**: Tận dụng công nghệ để scale

## 📊 KTT Framework

KTT (Key Topics & Themes) là framework phân tích và cấu trúc hóa thông tin:

### Cấu trúc KTT:
1. **Key Topics**: Các chủ đề chính
2. **Themes**: Các luồng tư duy xuyên suốt  
3. **Connections**: Mối liên hệ giữa các elements

### Ứng dụng:
- Business strategy development
- Content organization
- Knowledge management
- Decision making frameworks

## 💡 Practical Applications

### Trong Business:
- Product development với 10X improvement
- Market analysis sử dụng KTT structure
- Strategic planning với exponential goals

### Trong Personal Development:
- Skill acquisition với 10X mindset
- Goal setting và achievement tracking
- Knowledge organization theo KTT principles

---

*Đây là nội dung demo được tạo từ ChatGPT conversation về 10X Value và KTT framework*`,
            timestamp: new Date().toISOString()
          }
        ],
        extractedAt: new Date().toISOString(),
        wordCount: 250,
        extractionMethod: 'demo_enhanced'
      };

      console.log('📝 Demo conversation created:');
      console.log('- Messages:', conversation.messages.length);
      console.log('- Word count:', conversation.wordCount);
      console.log('');

      // Demo 2: Create Knowledge File
      console.log('📚 Demo 2: Creating Knowledge File');
      
      const knowledgeFile = {
        title: 'ChatGPT Knowledge Base - 10X Value & KTT',
        description: 'Knowledge base về 10X Value thinking và KTT framework từ ChatGPT conversations',
        conversations: [conversation],
        metadata: {
          totalConversations: 1,
          totalWords: conversation.wordCount,
          createdAt: new Date().toISOString(),
          processingTime: 1500
        }
      };

      console.log('✅ Knowledge file created:');
      console.log('- Title:', knowledgeFile.title);
      console.log('- Conversations:', knowledgeFile.metadata.totalConversations);
      console.log('- Total words:', knowledgeFile.metadata.totalWords);
      console.log('');

      // Demo 3: Export for Custom GPT
      console.log('🤖 Demo 3: Export for Custom GPT');
      
      const customGPTFormat = {
        title: knowledgeFile.title,
        description: knowledgeFile.description,
        created_at: knowledgeFile.metadata.createdAt,
        pages: knowledgeFile.conversations.map(conv => ({
          title: conv.title,
          url: conv.url,
          content: formatConversationForCustomGPT(conv),
          word_count: conv.wordCount,
          extracted_at: conv.extractedAt,
          extraction_method: conv.extractionMethod
        })),
        metadata: {
          total_pages: knowledgeFile.metadata.totalConversations,
          total_words: knowledgeFile.metadata.totalWords,
          source_type: 'chatgpt_conversations',
          export_format: 'custom_gpt_knowledge',
          processing_time_ms: knowledgeFile.metadata.processingTime
        }
      };

      // Save files
      fs.writeFileSync('demo-knowledge-file.json', JSON.stringify(knowledgeFile, null, 2));
      fs.writeFileSync('demo-custom-gpt.json', JSON.stringify(customGPTFormat, null, 2));
      
      // Create markdown report
      const markdownReport = createMarkdownReport(knowledgeFile);
      fs.writeFileSync('demo-knowledge-report.md', markdownReport);

      console.log('✅ Export completed! Files created:');
      console.log('1. demo-knowledge-file.json - Raw knowledge data');
      console.log('2. demo-custom-gpt.json - Ready for ChatGPT upload');
      console.log('3. demo-knowledge-report.md - Human-readable report');
      console.log('');

      // Demo 4: Usage instructions
      console.log('📋 Demo 4: Usage Instructions');
      console.log('');
      console.log('🎯 Để sử dụng với Custom GPT:');
      console.log('1. Mở ChatGPT → My GPTs → Create a GPT');
      console.log('2. Configure → Knowledge → Upload file');
      console.log('3. Upload file "demo-custom-gpt.json"');
      console.log('4. Your Custom GPT sẽ có kiến thức về 10X Value & KTT!');
      console.log('');
      console.log('🔧 Để tích hợp vào dự án:');
      console.log('1. Truy cập /email/gpt-crawler trong app');
      console.log('2. Thêm multiple ChatGPT share links');
      console.log('3. Nhấn "Create Knowledge File"');
      console.log('4. Download JSON file và upload vào ChatGPT');

    } else {
      console.log('❌ Failed to fetch ChatGPT content:', response.status);
    }

  } catch (error) {
    console.error('❌ Demo failed:', error.message);
  }
}

function formatConversationForCustomGPT(conversation) {
  let content = `# ${conversation.title}\n\n`;
  
  conversation.messages.forEach((message, index) => {
    const roleIcon = message.role === 'user' ? '👤' : '🤖';
    content += `## ${roleIcon} ${message.role.toUpperCase()}\n\n`;
    content += `${message.content}\n\n`;
    
    if (index < conversation.messages.length - 1) {
      content += `---\n\n`;
    }
  });
  
  return content;
}

function createMarkdownReport(knowledgeFile) {
  return `# ${knowledgeFile.title}

**Mô tả**: ${knowledgeFile.description}  
**Tạo lúc**: ${new Date(knowledgeFile.metadata.createdAt).toLocaleDateString('vi-VN')}  
**Conversations**: ${knowledgeFile.metadata.totalConversations}  
**Total Words**: ${knowledgeFile.metadata.totalWords.toLocaleString()}

## 📊 Statistics

| Metric | Value |
|--------|-------|
| Conversations | ${knowledgeFile.metadata.totalConversations} |
| Total Words | ${knowledgeFile.metadata.totalWords.toLocaleString()} |
| Processing Time | ${(knowledgeFile.metadata.processingTime / 1000).toFixed(1)}s |

## 📝 Conversations

${knowledgeFile.conversations.map((conv, index) => `
### ${index + 1}. ${conv.title}

**URL**: [${conv.url}](${conv.url})  
**Words**: ${conv.wordCount}  
**Method**: ${conv.extractionMethod}

${formatConversationForCustomGPT(conv)}

---
`).join('\n')}

## 🎯 How to Use

### Upload to ChatGPT Custom GPT:
1. Go to [ChatGPT](https://chat.openai.com/)
2. My GPTs → Create a GPT → Configure
3. Knowledge → Upload the JSON file
4. Your Custom GPT will have this knowledge!

---
*Generated by GPT Crawler Demo - ${new Date().toLocaleString('vi-VN')}*
`;
}

// Run demo
demoGPTCrawler();