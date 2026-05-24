import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SYSTEM_PROMPT } from "./systemPrompt";

const ai = new GoogleGenAI({
  apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || (process.env.GEMINI_API_KEY as string),
});

export type FilePart = {
  inlineData: {
    data: string;
    mimeType: string;
  };
};

export interface ComplianceMatrixItem {
  id: string;
  item: string;
  lawSection: string;
  dueDate: string;
  status: "Completed" | "Overdue" | "Due Soon" | "Pending" | "Verify" | "Not Applicable";
  statusColor?: string; // Optional, can be derived
  consequence: string;
  category?: string;
}

export interface EntityProfile {
  type: string;
  industry?: string;
  listedStatus?: string;
  isSmallCo: string;
  turnover: string;
  netWorth: string;
  borrowings?: string;
  foreignExposure?: string;
  employeeCount?: string;
}

export interface ThresholdTrigger {
  id: string;
  name: string;
  status: "Active" | "Inactive" | "Alert";
  lawSection: string;
  triggerValue: string;
  actualValue: string;
  category?: string;
}

export interface ComplianceRisk {
  id: string;
  level: "Critical" | "Warning" | "Info";
  title: string;
  description: string;
}

export interface ComplianceReport {
  entityProfile: EntityProfile;
  triggers: ThresholdTrigger[];
  matrix: ComplianceMatrixItem[];
  risks: ComplianceRisk[];
}

export async function generateComplianceReport(files: FilePart[], promptText: string, maxRetries = 4): Promise<ComplianceReport> {
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      const contents: any[] = [];
      if (files && files.length > 0) {
        contents.push(...files);
      }
      
      // Add instruction to return JSON matching the schema
      const instruction = `
You must respond with a valid JSON object representing the compliance report.
Do not wrap it in markdown block quotes (no \`\`\`json). Just return the raw JSON object.
Be concise in your responses. Do not repeat the same sentences. Limit the number of risks to the top 5 most critical ones.
CRITICAL INSTRUCTIONS FOR JSON GENERATION:
1. Ensure ALL text values are EXTREMELY short and concise (Max 15-20 words per field).
2. DO NOT repeat sentences or phrases. Once you state a fact, move on.
3. For the entity profile, keep details under 20 words.
4. Keep threshold triggers concise. State the condition and the value. No long paragraphs.
5. Limit the number of triggers to the top 10 most critical ones. Limit matrix items to top 10.
6. Bucket down the laws pertaining to Income Tax, GST, FEMA, SEBI, Companies Act, Labour Laws in their respective categories.
FAILURE TO FOLLOW THESE RULES EXACTLY WILL CAUSE PARSING ERRORS.

Input Context: ${promptText}
`;

      contents.push(instruction);

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.2,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              entityProfile: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: "Max 5 words, e.g., Public Limited Company" },
                  industry: { type: Type.STRING, description: "Max 5 words, e.g., Manufacturing" },
                  listedStatus: { type: Type.STRING, description: "Max 5 words, e.g., Listed on BSE/NSE" },
                  isSmallCo: { type: Type.STRING, description: "Max 5 words, e.g., Not Small Company" },
                  turnover: { type: Type.STRING, description: "Short, e.g., ₹500 Cr" },
                  netWorth: { type: Type.STRING, description: "Short, e.g., ₹200 Cr" },
                  borrowings: { type: Type.STRING, description: "Short, e.g., ₹50 Cr" },
                  foreignExposure: { type: Type.STRING, description: "Max 10 words" },
                  employeeCount: { type: Type.STRING, description: "Short number/range" },
                },
              },
              triggers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING, description: "Max 10 words" },
                    status: { type: Type.STRING, enum: ["Active", "Inactive", "Alert"] },
                    lawSection: { type: Type.STRING, description: "Max 10 words" },
                    triggerValue: { type: Type.STRING, description: "Max 15 words" },
                    actualValue: { type: Type.STRING, description: "Max 10 words" },
                    category: { type: Type.STRING },
                  },
                },
              },
              matrix: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    item: { type: Type.STRING, description: "Max 15 words" },
                    lawSection: { type: Type.STRING, description: "Max 10 words" },
                    dueDate: { type: Type.STRING, description: "Max 10 words" },
                    status: { type: Type.STRING, enum: ["Completed", "Overdue", "Due Soon", "Pending", "Verify", "Not Applicable"] },
                    consequence: { type: Type.STRING, description: "Max 15 words" },
                    category: { type: Type.STRING },
                  },
                },
              },
              risks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    level: { type: Type.STRING, enum: ["Critical", "Warning", "Info"] },
                    title: { type: Type.STRING, description: "Max 10 words" },
                    description: { type: Type.STRING, description: "Max 20 words" },
                  },
                },
              },
            },
            required: ["entityProfile", "triggers", "matrix", "risks"],
          },
        },
      });

      if (response.text) {
        try {
          let rawText = response.text;
          // Clean markdown JSON wrappers just in case
          rawText = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          
          return JSON.parse(rawText) as ComplianceReport;
        } catch (parseError) {
          console.error("Failed to parse JSON string:", response.text);
          throw new Error("Invalid response format from AI");
        }
      }
      throw new Error("No response text");
    } catch (error: any) {
      console.error(`Attempt ${attempt + 1} failed:`, error);
      
      const isRateLimited = 
        error?.status === 429 || 
        error?.message?.includes("429") || 
        error?.message?.includes("RESOURCE_EXHAUSTED") ||
        error?.message?.includes("high demand") ||
        error?.message?.includes("currently experiencing high demand");
        
      const isParseError = error?.message?.includes("Invalid response format from AI");

      if (isRateLimited || isParseError) {
        attempt++;
        if (attempt >= maxRetries) {
          throw new Error(isParseError ? "Invalid response format from AI. Please try again or with a smaller document." : "The AI model is currently experiencing high demand. Please try again later.");
        }
        
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000 + (Math.random() * 1000);
        console.log(`${isParseError ? 'Parse error' : 'Rate limited or high demand'}. Retrying in ${Math.round(delay)}ms... (Attempt ${attempt + 1} of ${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error;
      }
    }
  }
  throw new Error("Failed to generate report after maximum retries.");
}

