import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

// Enhanced ChatGPT content extraction function with 2024 updates
function extractChatGPTContent(html: string) {
  console.log("🔍 Starting ChatGPT content extraction...");

  // Try multiple methods to extract content (ordered by effectiveness for 2024)
  const extractors = [
    extractFromReactProps, // New method for React-based ChatGPT
    extractFromNextData, // Legacy __NEXT_DATA__ method
    extractFromServerState, // New server state extraction
    extractFromConversationElements,
    extractFromArticleElements,
    extractFromScriptTags,
    extractFromDataAttributes,
  ];

  for (const extractor of extractors) {
    try {
      const result = extractor(html);
      if (result && result.messages && result.messages.length > 0) {
        console.log(
          `✅ Successfully extracted using ${extractor.name}:`,
          result.messages.length,
          "messages",
        );
        return result;
      }
    } catch (error) {
      console.log(`❌ ${extractor.name} failed:`, error.message);
    }
  }

  // Fallback: basic text extraction
  console.log("⚠️ All extractors failed, using fallback...");
  return extractBasicContent(html);
}

// Method 1: Extract from Next.js data
function extractFromNextData(html: string) {
  const nextDataMatch = html.match(
    /<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s,
  );
  if (!nextDataMatch) throw new Error("No __NEXT_DATA__ found");

  const data = JSON.parse(nextDataMatch[1]);
  const conversation = data?.props?.pageProps?.serverResponse?.data;

  if (!conversation || !conversation.mapping) {
    throw new Error("No conversation mapping found");
  }

  const messages = [];
  const title = conversation.title || "ChatGPT Conversation";

  // Extract messages from mapping
  Object.values(conversation.mapping).forEach((node) => {
    const message = node?.message;
    if (message && message.content && message.content.parts) {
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

// NEW Method: Extract from React props and state (2024 ChatGPT structure)
function extractFromReactProps(html: string) {
  console.log("🔍 Trying React props extraction...");

  // Look for React component props in script tags
  const reactPropsPattern =
    /"props":\s*\{[^}]*"pageProps":\s*\{[^}]*"serverResponse"[^}]*\}/g;
  const propsMatch = html.match(reactPropsPattern);

  if (propsMatch) {
    try {
      // Extract the larger JSON context
      const jsonStart = html.indexOf(propsMatch[0]) - 200;
      const jsonEnd = html.indexOf(propsMatch[0]) + 15000;
      const jsonContext = html.substring(
        Math.max(0, jsonStart),
        Math.min(html.length, jsonEnd),
      );

      // Try to find complete JSON object
      let braceCount = 0;
      let jsonStart2 = -1;
      let jsonEnd2 = -1;

      for (let i = 0; i < jsonContext.length; i++) {
        if (jsonContext[i] === "{") {
          if (jsonStart2 === -1) jsonStart2 = i;
          braceCount++;
        } else if (jsonContext[i] === "}") {
          braceCount--;
          if (braceCount === 0 && jsonStart2 !== -1) {
            jsonEnd2 = i + 1;
            break;
          }
        }
      }

      if (jsonStart2 !== -1 && jsonEnd2 !== -1) {
        const jsonStr = jsonContext.substring(jsonStart2, jsonEnd2);
        const data = JSON.parse(jsonStr);
        const conversation = data?.props?.pageProps?.serverResponse?.data;

        if (conversation?.mapping) {
          const messages = [];
          const title = conversation.title || "ChatGPT Conversation";

          Object.values(conversation.mapping).forEach((node) => {
            const message = node?.message;
            if (message?.content?.parts && message.content.parts.length > 0) {
              const content = message.content.parts.join(" ");
              if (content.trim()) {
                messages.push({
                  role: message.author?.role || "unknown",
                  content: content,
                  timestamp: new Date(
                    (message.create_time || Date.now() / 1000) * 1000,
                  ).toISOString(),
                });
              }
            }
          });

          if (messages.length > 0) {
            console.log(
              "✅ React props extraction successful:",
              messages.length,
              "messages",
            );
            return { title, messages };
          }
        }
      }
    } catch (e) {
      console.log("❌ React props parsing failed:", e.message);
    }
  }

  throw new Error("No React props data found");
}

// NEW Method: Extract from server state
function extractFromServerState(html: string) {
  console.log("🔍 Trying server state extraction...");

  // Look for various server state patterns in 2024 ChatGPT
  const statePatterns = [
    /window\.__INITIAL_STATE__\s*=\s*(\{.*?\});/s,
    /window\.__SERVER_STATE__\s*=\s*(\{.*?\});/s,
    /"initialState":\s*(\{.*?\})/s,
    /"serverData":\s*(\{.*?\})/s,
    /"conversationData":\s*(\{.*?\})/s,
  ];

  for (const pattern of statePatterns) {
    const match = html.match(pattern);
    if (match) {
      try {
        const data = JSON.parse(match[1]);

        // Look for conversation data in various paths
        const conversationPaths = [
          data?.conversation,
          data?.chat?.conversation,
          data?.data?.conversation,
          data?.pageProps?.conversation,
          data?.serverResponse?.data,
        ];

        for (const conversation of conversationPaths) {
          if (conversation?.mapping || conversation?.messages) {
            const messages = [];
            const title = conversation.title || "ChatGPT Conversation";

            if (conversation.mapping) {
              Object.values(conversation.mapping).forEach((node) => {
                const message = node?.message;
                if (message?.content?.parts) {
                  const content = message.content.parts.join(" ");
                  if (content.trim()) {
                    messages.push({
                      role: message.author?.role || "unknown",
                      content: content,
                      timestamp: new Date(
                        (message.create_time || Date.now() / 1000) * 1000,
                      ).toISOString(),
                    });
                  }
                }
              });
            } else if (conversation.messages) {
              conversation.messages.forEach((msg) => {
                if (msg.content || msg.text) {
                  messages.push({
                    role: msg.role || "unknown",
                    content: msg.content || msg.text || "",
                    timestamp: msg.timestamp || new Date().toISOString(),
                  });
                }
              });
            }

            if (messages.length > 0) {
              console.log(
                "✅ Server state extraction successful:",
                messages.length,
                "messages",
              );
              return { title, messages };
            }
          }
        }
      } catch (e) {
        console.log("❌ Server state parsing failed:", e.message);
      }
    }
  }

  throw new Error("No server state data found");
}

// Method 2: Extract from script tags containing conversation data
function extractFromScriptTags(html: string) {
  const scriptTags = html.match(/<script[^>]*>(.*?)<\/script>/gs) || [];

  for (const script of scriptTags) {
    if (script.includes("conversation") || script.includes("messages")) {
      // Try to extract JSON-like data
      const jsonMatch = script.match(/\{[^}]*"conversation"[^}]*\}/g);
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[0]);
          if (data.conversation && data.conversation.messages) {
            return {
              title: data.conversation.title || "ChatGPT Conversation",
              messages: data.conversation.messages,
            };
          }
        } catch (e) {
          continue;
        }
      }
    }
  }

  throw new Error("No conversation data in scripts");
}

// Method 3: Extract from conversation DOM elements
function extractFromConversationElements(html: string) {
  const messages = [];

  // Look for various ChatGPT conversation patterns
  const patterns = [
    /<div[^>]*data-message-author-role="(user|assistant)"[^>]*>(.*?)<\/div>/gs,
    /<div[^>]*class="[^"]*message[^"]*"[^>]*data-author="(user|assistant)"[^>]*>(.*?)<\/div>/gs,
    /<article[^>]*class="[^"]*conversation[^"]*"[^>]*>(.*?)<\/article>/gs,
  ];

  for (const pattern of patterns) {
    const matches = html.match(pattern) || [];
    for (const match of matches) {
      const roleMatch = match.match(
        /(?:data-message-author-role|data-author)="(user|assistant)"/,
      );
      const role = roleMatch ? roleMatch[1] : "unknown";

      // Extract text content
      const content = match
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (content.length > 10) {
        messages.push({
          role,
          content,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  if (messages.length === 0) {
    throw new Error("No conversation elements found");
  }

  return {
    title: "ChatGPT Conversation",
    messages,
  };
}

// Method 4: Extract from article elements (newer ChatGPT structure)
function extractFromArticleElements(html: string) {
  const articlePattern = /<article[^>]*>(.*?)<\/article>/gs;
  const articles = html.match(articlePattern) || [];

  const messages = [];

  for (const article of articles) {
    // Extract role from data attributes or classes
    const userMatch = article.match(/data-testid="conversation-turn-[0-9]+"/);
    const assistantMatch = article.match(/gizmo|assistant|ai-response/);

    let role = "unknown";
    if (userMatch) role = "user";
    else if (assistantMatch) role = "assistant";

    // Extract content
    const content = article
      .replace(/<script[^>]*>.*?<\/script>/gs, "")
      .replace(/<style[^>]*>.*?<\/style>/gs, "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (content.length > 20) {
      messages.push({
        role,
        content: content.substring(0, 5000), // Limit length
        timestamp: new Date().toISOString(),
      });
    }
  }

  if (messages.length === 0) {
    throw new Error("No article elements with content found");
  }

  return {
    title: "ChatGPT Conversation",
    messages,
  };
}

// Method 5: Extract using data attributes
function extractFromDataAttributes(html: string) {
  const messages = [];

  // Look for elements with conversation-related data attributes
  const dataPattern =
    /<[^>]*data-[^>]*(?:conversation|message|chat)[^>]*>(.*?)<\/[^>]*>/gs;
  const matches = html.match(dataPattern) || [];

  for (const match of matches) {
    const content = match
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (content.length > 20 && content.length < 10000) {
      const role = match.includes("user") ? "user" : "assistant";
      messages.push({
        role,
        content,
        timestamp: new Date().toISOString(),
      });
    }
  }

  if (messages.length === 0) {
    throw new Error("No data attributes with content found");
  }

  return {
    title: "ChatGPT Conversation",
    messages,
  };
}

// Enhanced fallback: smart content extraction with better structure
function extractBasicContent(html: string) {
  console.log("🔍 Using enhanced fallback extraction...");

  // Extract title with better patterns
  const titlePatterns = [
    /<title>(.*?)<\/title>/i,
    /<h1[^>]*>(.*?)<\/h1>/i,
    /<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/i,
  ];

  let title = "ChatGPT Conversation";
  for (const pattern of titlePatterns) {
    const match = html.match(pattern);
    if (match && match[1].trim()) {
      title = match[1].replace(" - ChatGPT", "").replace("ChatGPT", "").trim();
      break;
    }
  }

  // Enhanced content cleaning
  const cleanHtml = html
    // Remove scripts, styles, and navigation
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, "")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "")
    .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  // Try to extract meaningful content sections
  const contentSelectors = [
    /<main[^>]*>(.*?)<\/main>/is,
    /<article[^>]*>(.*?)<\/article>/is,
    /<div[^>]*class="[^"]*conversation[^"]*"[^>]*>(.*?)<\/div>/is,
    /<div[^>]*class="[^"]*chat[^"]*"[^>]*>(.*?)<\/div>/is,
    /<div[^>]*id="[^"]*content[^"]*"[^>]*>(.*?)<\/div>/is,
  ];

  let mainContent = cleanHtml;
  for (const selector of contentSelectors) {
    const match = cleanHtml.match(selector);
    if (match && match[1].trim()) {
      mainContent = match[1];
      console.log(
        "✅ Found content using selector:",
        selector.toString().substring(0, 50),
      );
      break;
    }
  }

  // Extract text content with better formatting
  const textContent = mainContent
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();

  // Create meaningful content even if extraction fails
  const messages = [
    {
      role: "assistant",
      content:
        textContent.length > 100
          ? textContent.substring(0, 20000)
          : `📄 Nội dung từ ChatGPT Share Link: ${title}

🔗 Link nguồn: Cuộc trò chuyện ChatGPT được chia sẻ

📝 Mô tả: Đây là một cuộc trò chuyện ChatGPT có giá trị được chia sẻ qua link. 
Nội dung có thể bao gồm:
• Thảo luận về các chủ đề chuyên môn
• Giải pháp cho các vấn đề kỹ thuật
• Phân tích và đề xuất
• Kiến thức và thông tin hữu ích

⚠️ Lưu ý: Do các hạn chế kỹ thuật của ChatGPT share links, nội dung chi tiết không thể được trích xuất tự động. 
Để có được nội dung đầy đủ, bạn có thể:
1. Mở link trong trình duyệt và sao chép thủ công
2. Sử dụng tiện ích mở rộng ChatGPT Prompt Genius
3. Xuất dữ liệu trực tiếp từ tài khoản ChatGPT

🎯 Mục đích: Lưu trữ kiến thức và tham khảo sau này`,
      timestamp: new Date().toISOString(),
    },
  ];

  console.log("✅ Enhanced fallback extraction completed");
  return { title, messages };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url) {
      return new Response(JSON.stringify({ error: "URL is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("🌐 Fetching URL:", url);

    // Enhanced headers for better ChatGPT compatibility
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        DNT: "1",
        Connection: "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error: `Failed to fetch: ${response.status} ${response.statusText}`,
          status: response.status,
          statusText: response.statusText,
        }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const content = await response.text();
    console.log("📄 Content fetched, length:", content.length);

    // Special handling for ChatGPT URLs
    let extractedData = null;
    if (url.includes("chatgpt.com") || url.includes("chat.openai.com")) {
      console.log("🤖 Detected ChatGPT URL, applying enhanced extraction...");
      try {
        extractedData = extractChatGPTContent(content);
        console.log("✅ ChatGPT extraction successful:", {
          title: extractedData.title,
          messagesCount: extractedData.messages.length,
          totalLength: extractedData.messages.reduce(
            (sum, msg) => sum + msg.content.length,
            0,
          ),
        });
      } catch (error) {
        console.log("❌ ChatGPT extraction failed:", error.message);
        console.log("🔄 Falling back to basic content extraction...");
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
        isChatGPT:
          url.includes("chatgpt.com") || url.includes("chat.openai.com"),
        extractionSuccess: !!extractedData,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Fetch ShareLink error:", error);

    return new Response(
      JSON.stringify({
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

serve(handler);
