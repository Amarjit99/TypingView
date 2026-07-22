export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId?: string;
  roomId?: string;
  content: string;
  type: 'text' | 'system' | 'challenge' | 'invite';
  metadata?: Record<string, unknown>;
  isRead: boolean;
  isEdited: boolean;
  createdAt: Date;
  readAt?: Date;
}

export interface ChatRoom {
  id: string;
  name?: string;
  type: 'direct' | 'group' | 'match' | 'tournament';
  participants: ChatParticipant[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatParticipant {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  lastReadAt: Date;
  isOnline: boolean;
}

export interface Friend {
  id: string;
  userId: string;
  friendId: string;
  friend: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    isOnline: boolean;
    lastActiveAt?: Date;
  };
  status: 'PENDING' | 'ACCEPTED' | 'BLOCKED';
  createdAt: Date;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
}
