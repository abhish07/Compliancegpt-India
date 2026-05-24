export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  files?: Array<{ name: string; type: string }>; // Metadata about uploaded files
  isStreaming?: boolean;
}
