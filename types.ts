
export type IntentType = 'TEXT' | 'IMAGE_GEN' | 'IMAGE_EDIT' | 'IMAGE_ANALYZE';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  media?: {
    type: 'image';
    url: string;
    mimeType: string;
  };
  imageInput?: string; // Base64 of image uploaded by user
  isProcessing?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isGuest: boolean;
}

export interface IntentResponse {
  intent: IntentType;
  refinedPrompt: string;
  replyText: string;
}
