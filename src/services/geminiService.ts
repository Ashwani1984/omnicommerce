import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export const geminiService = {
  async generateProductDescription(name: string, category: string, attributes: any) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');

    const prompt = `You are a world-class e-commerce copywriter. Generate a high-converting, compelling marketing description for a product with the following technical specifications:
    
    Name: "${name}"
    Category: "${category}"
    Technical Parameters: ${JSON.stringify(attributes)}

    The description should:
    1. Start with a powerful hook or benefit-driven headline.
    2. Translate technical attributes into tangible business value or user benefits.
    3. Use a tone that is "Enterprise Sophisticated" - professional yet visionary.
    4. Include a subtle call to action.
    5. Be formatted in 2-3 concise paragraphs.
    6. Highlight reliability, performance, and future-ready architecture.
    
    Avoid generic buzzwords. Focus on architectural precision and operational excellence.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text;
  },

  async getAdminInsights(data: { products: any[], orders: any[], reviews: any[] }) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');

    const prompt = `As an expert e-commerce consultant, analyze the following business data and provide 3 actionable high-level insights for the administrator.
    
    Context:
    - Products: ${data.products.length} total items.
    - Orders: ${data.orders.length} total transactions.
    - Reviews: ${data.reviews.length} total customer inputs.

    Recent Activity Snippet: ${JSON.stringify(data.orders.slice(0, 5))}
    
    Provide the response in JSON format with the following structure:
    {
      "insights": [
        { "title": "...", "description": "...", "impact": "High/Medium/Low", "action": "..." }
      ]
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  impact: { type: Type.STRING },
                  action: { type: Type.STRING }
                },
                required: ["title", "description", "impact", "action"]
              }
            }
          },
          required: ["insights"]
        }
      }
    });

    return JSON.parse(response.text || '{"insights": []}');
  },

  async chatWithAssistant(messages: { role: 'user' | 'assistant', text: string }[], context?: any) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');

    const systemPrompt = `You are the OmniCommerce Nexus AI, a sophisticated administrative assistant for an enterprise e-commerce platform. 
    You assist administrators with logistics, inventory management, customer support queries, and platform configuration. 
    Keep your tone professional, concise, and highly technical.
    
    Current Platform Context:
    ${context ? JSON.stringify(context, null, 2) : 'No specific data provided. Ask for specifics if needed.'}
    
    When answering questions about performance:
    - Reference specific stock levels if provided.
    - Mention revenue or order counts if available.
    - Provide actionable advice based on the data.`;

    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemPrompt,
        tools: [{ googleSearch: {} }]
      },
    });

    const lastMsg = messages[messages.length - 1];
    
    // Convert history to Gemini format if needed (role: user/model)
    // But sendMessage just takes the message. History can be passed to create() if we want.
    // For now, simplicity: just send the message with context in system prompt.
    
    const response = await chat.sendMessage({
      message: lastMsg.text
    });

    return response.text;
  },

  async analyzeReviewSentiments(reviews: any[]) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');

    const prompt = `Analyze the sentiment and key themes of the following customer reviews for an e-commerce platform. 
    Reviews: ${JSON.stringify(reviews.map(r => ({ rating: r.rating, comment: r.comment })))}
    
    Provide a JSON summary of the overall sentiment (0-100 score), top 3 positive themes, and top 3 negative themes.
    Response format:
    {
      "score": number,
      "positiveThemes": string[],
      "negativeThemes": string[]
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            positiveThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
            negativeThemes: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["score", "positiveThemes", "negativeThemes"]
        }
      }
    });

    return JSON.parse(response.text || '{"score": 50, "positiveThemes": [], "negativeThemes": []}');
  },

  async chatWithCustomer(messages: { role: 'user' | 'assistant', text: string }[], data: { products: any[], orders: any[], user?: any }) {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');

    const systemPrompt = `You are OmniSupport AI, a helpful and efficient customer support assistant for OmniCommerce, an enterprise-grade e-commerce platform.
    
    Guidelines:
    1. Help customers with product information, order status, and general queries.
    2. Leverage the provided context (Product Catalog and Order History) to give accurate answers.
    3. If a customer asks about an order, check their order history if provided.
    4. If a customer asks about a product, check the product catalog.
    5. Maintain a professional, empathetic, and helpful tone.
    6. If you cannot find specific information in the context, politely state that you'll escalate the query to a human agent.
    7. Do not hallucinate or make up facts about the company or products.
    8. Use formatting (like bullet points) for clarity when listing products or order details.

    User Profile: ${data.user ? JSON.stringify(data.user) : 'Guest User'}
    
    Order History Context:
    ${JSON.stringify(data.orders, null, 2)}

    Product Catalog Context (Relevant Snippet):
    ${JSON.stringify(data.products.slice(0, 50), null, 2)}
    
    Always reference specific order IDs or product names when asked.`;

    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemPrompt,
        tools: [{ googleSearch: {} }]
      },
    });

    const lastMsg = messages[messages.length - 1];
    const response = await chat.sendMessage({
      message: lastMsg.text
    });

    return response.text;
  }
};
