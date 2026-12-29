export type CategoryId =
  | 'long_distance'
  | 'love_romance'
  | 'flirty_teasing'
  | 'bold'
  | 'spicy_18'
  | 'shopping_dates'
  | 'present'
  | 'past'
  | 'future'
  | 'deep_talks';

export type PromptType = 'truth' | 'dare';

export type SpiceLevel = 1 | 2 | 3;

export interface PromptItem {
  id: string;
  type: PromptType;
  category: CategoryId;
  spiceLevel: SpiceLevel;
  text: string;
  isAIGenerated?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  emoji: string;
  vibe: string;
  description: string;
  defaultSpice: SpiceLevel;
  accentGradient: string;
  badgeColor: string;
  isAdult?: boolean;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  joinedAt: number;
  online: boolean;
}

export type ChatMessageKind = 'chat' | 'system' | 'reaction';

export type MessageReceiptStatus = 'sent' | 'delivered' | 'seen';

export interface ChatMessage {
  id: string;
  kind: ChatMessageKind;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: number;
  status?: MessageReceiptStatus;
  meta?: {
    promptType?: PromptType;
    categoryId?: CategoryId;
  };
}

export interface TypingState {
  senderId: string;
  senderName: string;
  isTyping: boolean;
  charCount: number;
}

export interface PresenceAlert {
  id: string;
  type: 'offline' | 'online';
  playerId: string;
  playerName: string;
  playerAvatar?: string;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  xPercent: number;
  createdAt: number;
}

export type GamePhase = 'lobby' | 'playing';

export interface RoomState {
  roomCode: string;
  phase: GamePhase;
  selectedCategories: CategoryId[];
  currentTurnPlayerId: string | null;
  activePrompt: PromptItem | null;
  activePromptChosenBy: string | null;
  activePromptChosenAt: number | null;
  seenPromptIds: string[];
  aiPrompts: PromptItem[];
  roundNumber: number;
  lastUpdated: number;
  soloMode: boolean;
}

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'local-demo';

export type BroadcastEvent =
  | { type: 'STATE_UPDATE'; payload: RoomState }
  | { type: 'REQUEST_STATE'; payload: { requesterId: string } }
  | { type: 'CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'REACTION'; payload: FloatingReaction }
  | { type: 'typing_update'; payload: TypingState }
  | { type: 'msg_delivered'; payload: { messageId: string; receiverId: string } }
  | { type: 'msg_seen'; payload: { messageIds: string[]; receiverId: string } }
  | { type: 'PLAYER_LEAVE'; payload: { playerId: string; playerName: string } };
