'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi, getAccessToken } from '@/lib/api';
import { socketClient } from '@/lib/socket';
import { cn, getInitials, formatDate, truncate } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import {
  MessageSquare, Send, Plus, Users, UserPlus, Search,
  Loader2, X, ChevronRight, Circle, ArrowLeft, CheckCheck,
} from 'lucide-react';

interface Participant {
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  lastReadAt?: string;
  isOnline: boolean;
}

interface Conversation {
  id: string;
  name?: string;
  type: 'direct' | 'group';
  participants: Participant[];
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
    sender: { id: string; username: string; displayName?: string; avatarUrl?: string };
  };
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: string;
  content: string;
  type: string;
  senderId: string;
  receiverId?: string;
  roomId: string;
  createdAt: string;
  sender: { id: string; username: string; displayName?: string; avatarUrl?: string };
}

interface Friend {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  isOnline: boolean;
  lastActiveAt?: string;
  createdAt: string;
}

function formatMessageTime(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return formatDate(dateStr);
}

function FriendRequestDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [username, setUsername] = useState('');
  const queryClient = useQueryClient();

  const sendMutation = useMutation({
    mutationFn: () => chatApi.sendFriendRequest(username),
    onSuccess: () => {
      toast.success('Friend request sent');
      setUsername('');
      onOpenChange(false);
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to send request');
    },
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg rounded-xl">
          <Dialog.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100">
            <X className="h-4 w-4" />
          </Dialog.Close>
          <Dialog.Title className="text-lg font-semibold">Add Friend</Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">Send a friend request by username</Dialog.Description>
          <div className="space-y-4 mt-4">
            <Input
              placeholder="Enter username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && username.trim() && sendMutation.mutate()}
            />
            <div className="flex justify-end gap-3">
              <Dialog.Close asChild>
                <Button variant="outline">Cancel</Button>
              </Dialog.Close>
              <Button
                onClick={() => sendMutation.mutate()}
                disabled={!username.trim() || sendMutation.isPending}
              >
                {sendMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Send Request
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ConversationsList({
  conversations,
  activeId,
  onSelect,
  isLoading,
}: {
  conversations: Conversation[];
  activeId?: string;
  onSelect: (c: Conversation) => void;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center px-4">
        <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
        <p className="text-sm font-medium">No conversations yet</p>
        <p className="text-xs text-muted-foreground">Start chatting with friends!</p>
      </div>
    );
  }

  return (
    <div className="space-y-1 p-1">
      {conversations.map((conv, i) => {
        const other = conv.participants?.[0];
        const isActive = conv.id === activeId;
        return (
          <motion.button
            key={conv.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => onSelect(conv)}
            className={cn(
              'w-full flex items-center gap-3 rounded-lg p-3 text-left transition-colors',
              isActive ? 'bg-accent' : 'hover:bg-accent/50',
            )}
          >
            <div className="relative shrink-0">
              <Avatar className="h-10 w-10">
                {other?.avatarUrl ? <AvatarImage src={other.avatarUrl} /> : null}
                <AvatarFallback>{getInitials(other?.displayName || other?.username || '?')}</AvatarFallback>
              </Avatar>
              {other?.isOnline && (
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium truncate">
                  {other?.displayName || other?.username || 'Unknown'}
                </p>
                {conv.lastMessage && (
                  <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                    {formatMessageTime(conv.lastMessage.createdAt)}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {conv.lastMessage?.content || 'No messages yet'}
              </p>
            </div>
            {conv.unreadCount > 0 && (
              <Badge variant="default" className="h-5 min-w-5 px-1 text-[10px] shrink-0">
                {conv.unreadCount}
              </Badge>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

function FriendsList({
  friends,
  onStartChat,
  isLoading,
}: {
  friends: Friend[];
  onStartChat: (friend: Friend) => void;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    );
  }

  if (friends.length === 0) {
    return (
      <div className="text-center py-6 px-4">
        <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-1" />
        <p className="text-xs text-muted-foreground">No friends yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-0.5 p-1">
      {friends.map((friend) => (
        <button
          key={friend.id}
          onClick={() => onStartChat(friend)}
          className="w-full flex items-center gap-2.5 rounded-lg p-2 hover:bg-accent/50 transition-colors text-left"
        >
          <div className="relative shrink-0">
            <Avatar className="h-8 w-8">
              {friend.avatarUrl ? <AvatarImage src={friend.avatarUrl} /> : null}
              <AvatarFallback className="text-[10px]">{getInitials(friend.displayName || friend.username)}</AvatarFallback>
            </Avatar>
            {friend.isOnline && (
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate">{friend.displayName || friend.username}</p>
          </div>
          <Circle
            className={cn('h-2.5 w-2.5 shrink-0', friend.isOnline ? 'fill-emerald-500 text-emerald-500' : 'fill-muted-foreground/30 text-muted-foreground/30')}
          />
        </button>
      ))}
    </div>
  );
}

function ChatWindow({
  conversation,
  messages,
  myUserId,
  onSend,
  isLoading,
}: {
  conversation: Conversation;
  messages: Message[];
  myUserId: string;
  onSend: (content: string) => void;
  isLoading: boolean;
}) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const other = conversation.participants?.[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 border-b p-4">
        <div className="relative shrink-0">
          <Avatar className="h-9 w-9">
            {other?.avatarUrl ? <AvatarImage src={other.avatarUrl} /> : null}
            <AvatarFallback>{getInitials(other?.displayName || other?.username || '?')}</AvatarFallback>
          </Avatar>
          {other?.isOnline && (
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{other?.displayName || other?.username || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{other?.isOnline ? 'Online' : 'Offline'}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={cn('flex', i % 2 === 0 ? 'justify-start' : 'justify-end')}>
                <Skeleton className={cn('h-10 rounded-lg', i % 2 === 0 ? 'w-48' : 'w-36')} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No messages yet</p>
            <p className="text-xs text-muted-foreground/60">Send a message to start the conversation</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isMe = msg.senderId === myUserId;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn('flex', isMe ? 'justify-end' : 'justify-start')}
                >
                  <div className="flex gap-2 max-w-[75%]">
                    {!isMe && (
                      <Avatar className="h-7 w-7 mt-1 shrink-0">
                        {msg.sender?.avatarUrl ? <AvatarImage src={msg.sender.avatarUrl} /> : null}
                        <AvatarFallback className="text-[9px]">
                          {getInitials(msg.sender?.displayName || msg.sender?.username || '?')}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div>
                      <div
                        className={cn(
                          'rounded-2xl px-4 py-2 text-sm',
                          isMe
                            ? 'bg-primary text-primary-foreground rounded-tr-sm'
                            : 'bg-muted rounded-tl-sm',
                        )}
                      >
                        {msg.content}
                      </div>
                      <div className={cn('flex items-center gap-1 mt-0.5', isMe ? 'justify-end' : 'justify-start')}>
                        <span className="text-[10px] text-muted-foreground">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                        {isMe && <CheckCheck className="h-3 w-3 text-muted-foreground" />}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t p-4">
        <div className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            className="flex-1"
          />
          <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const queryClient = useQueryClient();
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [friendRequestOpen, setFriendRequestOpen] = useState(false);
  const [myUserId, setMyUserId] = useState<string>('');
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [showMobileList, setShowMobileList] = useState(true);
  const socketRef = useRef<any>(null);

  const { data: convData, isLoading: convLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatApi.getConversations(),
    refetchInterval: 10000,
  });

  const { data: friendsData, isLoading: friendsLoading } = useQuery({
    queryKey: ['friends'],
    queryFn: () => chatApi.getFriends(),
  });

  const conversations: Conversation[] = convData?.data?.data || [];
  const friends: Friend[] = friendsData?.data?.data || [];

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const payload = JSON.parse(atob(token.split('.')[1]));
    setMyUserId(payload.sub);
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    const socket = socketClient.connectChat(token);
    socketRef.current = socket;

    socket.on('chat:message', (msg: Message) => {
      setMessages((prev) => {
        const roomId = msg.roomId;
        return {
          ...prev,
          [roomId]: [...(prev[roomId] || []), msg],
        };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    socket.on('chat:typing', (data: { roomId: string; userId: string }) => {
      // handle typing indicator if needed
    });

    return () => {
      socket.off('chat:message');
      socket.off('chat:typing');
    };
  }, [queryClient]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;

  const sendMutation = useMutation({
    mutationFn: (content: string) => chatApi.sendMessage({ roomId: activeConvId, content }),
    onSuccess: (res) => {
      const msg = res?.data?.data;
      if (msg) {
        setMessages((prev) => ({
          ...prev,
          [msg.roomId]: [...(prev[msg.roomId] || []), msg],
        }));
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (err: any) => toast.error('Failed to send message'),
  });

  const { data: msgData, isLoading: msgLoading } = useQuery({
    queryKey: ['messages', activeConvId],
    queryFn: () => chatApi.getMessages(activeConvId!),
    enabled: !!activeConvId,
  });

  useEffect(() => {
    if (msgData?.data?.data && activeConvId) {
      const items: Message[] = msgData.data.data.items || msgData.data.data || [];
      setMessages((prev) => ({
        ...prev,
        [activeConvId]: items,
      }));
    }
  }, [msgData, activeConvId]);

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setActiveConvId(conv.id);
    setShowMobileList(false);
  }, []);

  const handleStartChat = useCallback(async (friend: Friend) => {
    try {
      const res = await chatApi.sendMessage({ receiverId: friend.userId, content: '' });
      const conversationId = res?.data?.data?.roomId;
      if (conversationId) {
        setActiveConvId(conversationId);
        setShowMobileList(false);
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      }
    } catch {
      const existing = conversations.find((c) =>
        c.participants?.some((p) => p.userId === friend.userId),
      );
      if (existing) {
        setActiveConvId(existing.id);
        setShowMobileList(false);
      } else {
        toast.error('Could not start conversation');
      }
    }
  }, [conversations, queryClient]);

  const handleSendMessage = useCallback(
    (content: string) => {
      if (!activeConvId) return;
      sendMutation.mutate(content);
    },
    [activeConvId, sendMutation],
  );

  const activeMessages = activeConvId ? messages[activeConvId] || [] : [];

  return (
    <div className="h-[calc(100vh-5rem)] max-w-6xl mx-auto">
      <div className="flex h-full rounded-xl border overflow-hidden bg-card">
        {/* Sidebar */}
        <div className={cn(
          'w-80 border-r flex flex-col shrink-0',
          !showMobileList && 'hidden lg:flex',
          showMobileList && 'flex w-full lg:w-80',
        )}>
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="font-semibold">Messages</h2>
            <Button variant="ghost" size="icon" onClick={() => setFriendRequestOpen(true)}>
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-3 border-b">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-2">
              <Users className="h-4 w-4" />
              Friends
            </div>
            <FriendsList friends={friends} onStartChat={handleStartChat} isLoading={friendsLoading} />
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="p-3 border-b">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-2">
                <MessageSquare className="h-4 w-4" />
                Recent Chats
              </div>
            </div>
            <ConversationsList
              conversations={conversations}
              activeId={activeConvId || undefined}
              onSelect={handleSelectConversation}
              isLoading={convLoading}
            />
          </div>
        </div>

        {/* Chat Area */}
        <div className={cn(
          'flex-1 flex flex-col min-w-0',
          showMobileList && 'hidden lg:flex',
        )}>
          {activeConv ? (
            <>
              <div className="lg:hidden flex items-center gap-2 p-3 border-b">
                <Button variant="ghost" size="icon" onClick={() => setShowMobileList(true)}>
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </div>
              <ChatWindow
                conversation={activeConv}
                messages={activeMessages}
                myUserId={myUserId}
                onSend={handleSendMessage}
                isLoading={msgLoading}
              />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <MessageSquare className="h-16 w-16 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-medium">Your Messages</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                Select a conversation or start a new chat with a friend
              </p>
            </div>
          )}
        </div>
      </div>

      <FriendRequestDialog open={friendRequestOpen} onOpenChange={setFriendRequestOpen} />
    </div>
  );
}
