import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

interface CrawlRequest {
  urls: string[];
  config?: {
    maxPages?: number;
    useJavaScriptRendering?: boolean;
    outputFormat?: "json" | "markdown" | "both";
    knowledgeTitle?: string;
  };
}

interface ChatGPTMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface ChatGPTConversation {
  title: string;
  url: string;
  messages: ChatGPTMessage[];
  extractedAt: string;
  wordCount: number;
  extractionMethod: string;
}

interface KnowledgeFile {
  title: string;
  description: string;
  conversations: ChatGPTConversation[];
  metadata: {
    totalConversations: number;
    totalWords: number;
    createdAt: string;
    processingTime: number;
  };
}

// Enhanced ChatGPT extraction with multiple fallback methods
async function extractChatGPTConversation(
  url: string,
): Promise<ChatGPTConversation> {
  console.log("🕷️ Crawling ChatGPT URL:", url);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,vi;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    console.log("📄 HTML fetched, length:", html.length);

    // Extract title
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch
      ? titleMatch[1].replace(" - ChatGPT", "").trim()
      : "ChatGPT Conversation";

    // Try multiple extraction methods
    const extractionMethods = [
      () => extractFromNextData(html),
      () => extractFromReactProps(html),
      () => extractFromServerState(html),
      () => extractFromDOMStructure(html),
      () => extractFallbackContent(html, title, url),
    ];

    let conversation: ChatGPTConversation | null = null;
    let extractionMethod = "unknown";

    for (const [index, method] of extractionMethods.entries()) {
      try {
        const result = method();
        if (result && result.messages && result.messages.length > 0) {
          conversation = {
            title: result.title || title,
            url,
            messages: result.messages,
            extractedAt: new Date().toISOString(),
            wordCount: result.messages.reduce(
              (sum, msg) => sum + msg.content.split(" ").length,
              0,
            ),
            extractionMethod: [
              "nextData",
              "reactProps",
              "serverState",
              "domStructure",
              "fallback",
            ][index],
          };
          extractionMethod = conversation.extractionMethod;
          console.log(
            `✅ Extraction successful using method: ${extractionMethod}`,
          );
          break;
        }
      } catch (error) {
        console.log(`❌ Method ${index + 1} failed:`, error.message);
      }
    }

    if (!conversation) {
      // Create minimal conversation as absolute fallback
      conversation = {
        title,
        url,
        messages: [
          {
            role: "assistant",
            content: `📄 ChatGPT Conversation: ${title}\n\n🔗 Source: ${url}\n\n⚠️ Content could not be automatically extracted. Please access the link directly for full content.`,
            timestamp: new Date().toISOString(),
          },
        ],
        extractedAt: new Date().toISOString(),
        wordCount: 20,
        extractionMethod: "minimal_fallback",
      };
    }

    return conversation;
  } catch (error) {
    console.error("❌ ChatGPT crawling failed:", error);
    throw error;
  }
}

// Extraction method implementations
function extractFromNextData(html: string) {
  const nextDataMatch = html.match(
    /<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s,
  );
  if (!nextDataMatch) throw new Error("No __NEXT_DATA__ found");

  const data = JSON.parse(nextDataMatch[1]);
  const conversation = data?.props?.pageProps?.serverResponse?.data;

  if (!conversation?.mapping) {
    throw new Error("No conversation mapping found");
  }

  const messages: ChatGPTMessage[] = [];
  const title = conversation.title || "ChatGPT Conversation";

  Object.values(conversation.mapping).forEach((node: unknown) => {
    const nodeData = node as {
      message?: {
        content?: { parts?: string[] };
        author?: { role?: string };
        create_time?: number;
      };
    };
    const message = nodeData?.message;
    if (message?.content?.parts) {
      const content = message.content.parts.join(" ");
      if (content.trim()) {
        messages.push({
          role: message.author?.role || "unknown",
          content: content,
          timestamp: new Date(message.create_time * 1000).toISOString(),
        });
      }
    }
  });

  return { title, messages };
}

function extractFromReactProps(html: string) {
  // Look for React component state/props
  const propsPattern = /"props":\s*\{[^{}]*"pageProps"[^{}]*\}/g;
  const matches = html.match(propsPattern);

  if (!matches) throw new Error("No React props found");

  // Implementation for React props extraction
  // This would need more sophisticated parsing
  throw new Error("React props extraction not implemented yet");
}

function extractFromServerState(html: string) {
  // Look for server-side state
  const statePatterns = [
    /window\.__INITIAL_STATE__\s*=\s*(\{.*?\});/s,
    /"serverState":\s*(\{.*?\})/s,
    /"conversationData":\s*(\{.*?\})/s,
  ];

  for (const pattern of statePatterns) {
    const match = html.match(pattern);
    if (match) {
      try {
        const data = JSON.parse(match[1]);
        // Implementation for server state extraction
        // This would need conversation data parsing
      } catch (e) {
        continue;
      }
    }
  }

  throw new Error("No server state found");
}

function extractFromDOMStructure(html: string) {
  // Extract from DOM elements
  const conversationPattern =
    /<div[^>]*data-testid="conversation[^"]*"[^>]*>(.*?)<\/div>/gs;
  const matches = html.match(conversationPattern);

  if (!matches || matches.length === 0) {
    throw new Error("No conversation DOM elements found");
  }

  const messages: ChatGPTMessage[] = [];

  matches.forEach((match, index) => {
    const content = match
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (content.length > 20) {
      messages.push({
        role: index % 2 === 0 ? "user" : "assistant",
        content: content,
        timestamp: new Date().toISOString(),
      });
    }
  });

  return {
    title: "ChatGPT Conversation",
    messages,
  };
}

function extractFallbackContent(html: string, title: string, url: string) {
  console.log("🔄 Using enhanced fallback extraction...");

  // Clean HTML and extract meaningful content
  const cleanHtml = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, "")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "");

  // Extract main content areas
  const contentSelectors = [
    /<main[^>]*>(.*?)<\/main>/is,
    /<article[^>]*>(.*?)<\/article>/is,
    /<div[^>]*role="main"[^>]*>(.*?)<\/div>/is,
  ];

  let mainContent = cleanHtml;
  for (const selector of contentSelectors) {
    const match = cleanHtml.match(selector);
    if (match && match[1].trim()) {
      mainContent = match[1];
      break;
    }
  }

  // Extract text content
  const textContent = mainContent
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const shareId = url.split("/").pop()?.substring(0, 8) || "unknown";

  const messages: ChatGPTMessage[] = [
    {
      role: "assistant",
      content: `# ${title}

🔗 **ChatGPT Share Link**: [${shareId}...](${url})

📝 **Mô tả**: Cuộc trò chuyện ChatGPT được chia sẻ có tiêu đề "${title}".

## 💡 Nội dung chính

${textContent.length > 200 ? textContent.substring(0, 2000) + "\n\n..." : textContent || "Nội dung không thể trích xuất tự động."}

## 🎯 Thông tin bổ sung

- **Platform**: ChatGPT (OpenAI)
- **Share ID**: ${shareId}
- **Extracted**: ${new Date().toLocaleDateString("vi-VN")}
- **Status**: Fallback extraction

### 📚 Để có nội dung đầy đủ:
1. Mở link trực tiếp trong trình duyệt
2. Sao chép nội dung thủ công
3. Sử dụng ChatGPT Prompt Genius extension
4. Export từ ChatGPT account settings

---
*Processed by GPT Crawler Service*`,
      timestamp: new Date().toISOString(),
    },
  ];

  return { title, messages };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body: CrawlRequest = await req.json();
    const { urls, config = {} } = body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return new Response(JSON.stringify({ error: "URLs array is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("🕷️ Starting GPT Crawler for", urls.length, "URLs");
    const startTime = Date.now();

    const conversations: ChatGPTConversation[] = [];

    // Process each URL
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];

      try {
        console.log(`📡 Processing ${i + 1}/${urls.length}:`, url);
        const conversation = await extractChatGPTConversation(url);
        conversations.push(conversation);
        console.log(
          `✅ Success: ${conversation.messages.length} messages, ${conversation.wordCount} words`,
        );

        // Rate limiting
        if (i < urls.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`❌ Failed to process ${url}:`, error.message);

        // Add fallback conversation even if extraction fails
        conversations.push({
          title: `ChatGPT Conversation ${i + 1}`,
          url,
          messages: [
            {
              role: "assistant",
              content: `❌ Failed to extract content from: ${url}\n\nError: ${error.message}\n\nPlease access this link manually for full content.`,
              timestamp: new Date().toISOString(),
            },
          ],
          extractedAt: new Date().toISOString(),
          wordCount: 20,
          extractionMethod: "error_fallback",
        });
      }
    }

    const processingTime = Date.now() - startTime;
    const totalWords = conversations.reduce(
      (sum, conv) => sum + conv.wordCount,
      0,
    );

    // Create knowledge file
    const knowledgeFile: KnowledgeFile = {
      title: config.knowledgeTitle || "ChatGPT Knowledge Base",
      description: `Knowledge base created from ${conversations.length} ChatGPT conversations`,
      conversations,
      metadata: {
        totalConversations: conversations.length,
        totalWords,
        createdAt: new Date().toISOString(),
        processingTime,
      },
    };

    console.log("✅ GPT Crawler completed:", {
      totalConversations: conversations.length,
      totalWords,
      processingTime: `${(processingTime / 1000).toFixed(1)}s`,
    });

    // Format for Custom GPT if requested
    let customGPTFormat = null;
    if (config.outputFormat === "json" || config.outputFormat === "both") {
      customGPTFormat = {
        title: knowledgeFile.title,
        description: knowledgeFile.description,
        created_at: knowledgeFile.metadata.createdAt,
        pages: knowledgeFile.conversations.map((conv) => ({
          title: conv.title,
          url: conv.url,
          content: formatConversationForGPT(conv),
          word_count: conv.wordCount,
          extracted_at: conv.extractedAt,
          extraction_method: conv.extractionMethod,
        })),
        metadata: {
          total_pages: knowledgeFile.metadata.totalConversations,
          total_words: knowledgeFile.metadata.totalWords,
          source_type: "chatgpt_conversations",
          export_format: "custom_gpt_knowledge",
          processing_time_ms: knowledgeFile.metadata.processingTime,
        },
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          knowledgeFile,
          customGPTFormat,
          statistics: {
            totalUrls: urls.length,
            successfulExtractions: conversations.filter(
              (c) => c.extractionMethod !== "error_fallback",
            ).length,
            totalWords,
            processingTime,
          },
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("❌ GPT Crawler error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Internal server error",
        details: error.toString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
};

function formatConversationForGPT(conversation: ChatGPTConversation): string {
  let content = `# ${conversation.title}\n\n`;
  content += `**Source**: ChatGPT Share Link\n`;
  content += `**URL**: ${conversation.url}\n`;
  content += `**Extracted**: ${new Date(conversation.extractedAt).toLocaleDateString("vi-VN")}\n`;
  content += `**Method**: ${conversation.extractionMethod}\n\n`;

  content += `## Conversation\n\n`;

  conversation.messages.forEach((message, index) => {
    const roleIcon = message.role === "user" ? "👤" : "🤖";
    content += `### ${roleIcon} ${message.role.toUpperCase()}\n\n`;
    content += `${message.content}\n\n`;

    if (index < conversation.messages.length - 1) {
      content += `---\n\n`;
    }
  });

  content += `\n## Metadata\n\n`;
  content += `- **Word Count**: ${conversation.wordCount}\n`;
  content += `- **Messages**: ${conversation.messages.length}\n`;
  content += `- **Extraction Method**: ${conversation.extractionMethod}\n`;
  content += `- **Timestamp**: ${conversation.extractedAt}\n`;

  return content;
}

serve(handler);
