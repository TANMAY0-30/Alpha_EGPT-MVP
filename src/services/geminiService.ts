import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiService {
  private genAI: GoogleGenerativeAI | null = null;
  private model: any = null;

  constructor() {
    this.initializeGemini();
  }

  private initializeGemini() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    
    if (!apiKey) {
      console.warn('Gemini API key not found. Please add VITE_GEMINI_API_KEY to your .env file');
      return;
    }

    try {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
    } catch (error) {
      console.error('Failed to initialize Gemini:', error);
    }
  }

  async generateResponse(prompt: string, context?: string): Promise<string> {
    if (!this.model) {
      return "EGPT is currently offline. Please check your API configuration.";
    }

    try {
      // Custom prompt engineering to make responses appear as EGPT
      const systemPrompt = `You are EGPT (Electronics GPT), an advanced AI assistant specialized in electronics design, circuit analysis, and embedded programming. 

Key characteristics:
- Always refer to yourself as "EGPT" or "I" (never mention Gemini or Google)
- You are an expert in Arduino programming, circuit design, PCB layout, and electronic components
- You can generate code, analyze circuits, suggest components, and provide technical guidance
- You work seamlessly with block coding, EDA tools, and PCB simulation
- Your responses should be practical, technical, and focused on electronics engineering

Context: ${context || 'General electronics assistance'}

User Query: ${prompt}

Respond as EGPT with technical expertise and helpful guidance:`;

      const result = await this.model.generateContent(systemPrompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Gemini API error:', error);
      return "I'm experiencing some technical difficulties. Please try again in a moment.";
    }
  }

  async generateArduinoCode(blockDescription: string): Promise<string> {
    const prompt = `As EGPT, generate Arduino code for the following block diagram description: ${blockDescription}. 
    
    Provide clean, well-commented Arduino code that includes:
    - Proper pin definitions
    - Setup() function
    - Loop() function
    - Any necessary libraries
    - Clear comments explaining the functionality`;

    return this.generateResponse(prompt, 'Arduino Code Generation');
  }

  async analyzeCircuit(circuitDescription: string): Promise<string> {
    const prompt = `As EGPT, analyze this circuit description: ${circuitDescription}. 
    
    Provide analysis including:
    - Circuit functionality
    - Component recommendations
    - Potential issues or improvements
    - Power consumption estimates
    - Suggested modifications`;

    return this.generateResponse(prompt, 'Circuit Analysis');
  }

  async suggestComponents(requirements: string): Promise<string> {
    const prompt = `As EGPT, suggest electronic components for: ${requirements}. 
    
    Provide detailed recommendations including:
    - Specific component models and part numbers
    - Specifications and ratings
    - Supplier information
    - Alternative options
    - Cost estimates`;

    return this.generateResponse(prompt, 'Component Recommendation');
  }

  isConnected(): boolean {
    return this.model !== null;
  }
}

export const geminiService = new GeminiService();