import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Inject, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PRISMA_CLIENT } from '../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

interface ConnectedUser {
  socketId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

interface ChatMessagePayload {
  roomId?: string;
  receiverId?: string;
  content: string;
  type?: string;
  metadata?: Record<string, unknown>;
}

interface TypingPayload {
  roomId?: string;
  receiverId?: string;
  isTyping: boolean;
}

interface FriendRequestPayload {
  receiverId: string;
}

interface FriendAcceptPayload {
  requestId: string;
}

interface EditMessagePayload {
  messageId: string;
  content: string;
  roomId?: string;
  receiverId?: string;
}

interface DeleteMessagePayload {
  messageId: string;
  roomId?: string;
  receiverId?: string;
}

interface ReadMessagePayload {
  messageId: string;
  roomId?: string;
  receiverId?: string;
}

import { config } from '../config/app.config';

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: config.cors.origins,
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);
  private connectedClients = new Map<string, ConnectedUser>();
  private userSocketMap = new Map<string, Set<string>>();
  private onlineUsers = new Map<string, boolean>();

  isUserOnline(userId: string): boolean {
    return this.onlineUsers.get(userId) ?? false;
  }

  @WebSocketServer()
  server: Server;

  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Chat connection denied: no token (${client.id})`);
        client.emit('error', { code: 'AUTH_REQUIRED', message: 'Authentication required' });
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub;

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, email: true, displayName: true, avatarUrl: true },
      });

      if (!user) {
        client.emit('error', { code: 'USER_NOT_FOUND', message: 'User not found' });
        client.disconnect();
        return;
      }

      client.data.userId = userId;
      client.data.user = user;

      const connectedUser: ConnectedUser = {
        socketId: client.id,
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl ?? undefined,
      };

      this.connectedClients.set(client.id, connectedUser);

      if (!this.userSocketMap.has(userId)) {
        this.userSocketMap.set(userId, new Set());
      }
      this.userSocketMap.get(userId)!.add(client.id);

      const wasOffline = !this.onlineUsers.get(userId);
      this.onlineUsers.set(userId, true);

      this.logger.log(`Chat client connected: ${client.id} (user: ${user.username})`);

      if (wasOffline) {
        const rooms = await this.prisma.chatParticipant.findMany({
          where: { userId },
          select: { roomId: true },
        });
        for (const p of rooms) {
          this.server.to(`room:${p.roomId}`).emit('user:online', {
            userId: user.id,
            username: user.username,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
          });
        }
      }
    } catch (error) {
      this.logger.error(`Chat connection error (${client.id}): ${(error as Error).message}`);
      client.emit('error', { code: 'AUTH_FAILED', message: 'Authentication failed' });
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const userId = client.data?.userId;
    const user = client.data?.user;
    this.connectedClients.delete(client.id);

    if (userId && this.userSocketMap.has(userId)) {
      const sockets = this.userSocketMap.get(userId)!;
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.userSocketMap.delete(userId);
        this.onlineUsers.set(userId, false);

        if (user) {
          const rooms = await this.prisma.chatParticipant.findMany({
            where: { userId },
            select: { roomId: true },
          });
          for (const p of rooms) {
            this.server.to(`room:${p.roomId}`).emit('user:offline', {
              userId: user.id,
              username: user.username,
              displayName: user.displayName,
            });
          }
        }
      }
    }

    this.logger.log(`Chat client disconnected: ${client.id} (user: ${userId || 'unknown'})`);
  }

  @SubscribeMessage('join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string },
  ): Promise<void> {
    try {
      const { roomId } = payload;
      if (!roomId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'roomId is required' });
        return;
      }

      const room = await this.prisma.chatRoom.findUnique({ where: { id: roomId } });
      if (!room) {
        client.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Chat room not found' });
        return;
      }

      const membership = await this.prisma.chatParticipant.findUnique({
        where: { roomId_userId: { roomId, userId: client.data.userId } },
      });
      if (!membership) {
        client.emit('error', { code: 'FORBIDDEN', message: 'You are not a participant of this room' });
        return;
      }

      await client.join(`room:${roomId}`);

      const user = client.data.user;
      this.server.to(`room:${roomId}`).emit('user_joined', {
        roomId,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        },
        joinedAt: new Date().toISOString(),
      });

      this.logger.log(`User ${user.username} joined room ${roomId}`);
    } catch (error) {
      this.logger.error(`join error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to join room' });
    }
  }

  @SubscribeMessage('leave')
  async handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string },
  ): Promise<void> {
    try {
      const { roomId } = payload;
      if (!roomId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'roomId is required' });
        return;
      }

      await client.leave(`room:${roomId}`);

      const user = client.data.user;
      this.server.to(`room:${roomId}`).emit('user_left', {
        roomId,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        },
        leftAt: new Date().toISOString(),
      });

      this.logger.log(`User ${user.username} left room ${roomId}`);
    } catch (error) {
      this.logger.error(`leave error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to leave room' });
    }
  }

  @SubscribeMessage('message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ChatMessagePayload,
  ): Promise<void> {
    try {
      const { roomId, receiverId, content, type, metadata } = payload;
      if (!content || (!roomId && !receiverId)) {
        client.emit('error', {
          code: 'INVALID_PAYLOAD',
          message: 'content and either roomId or receiverId are required',
        });
        return;
      }

      const userId = client.data.userId;
      const user = client.data.user;

      const message = await this.prisma.chatMessage.create({
        data: {
          senderId: userId,
          roomId: roomId ?? null,
          receiverId: receiverId ?? null,
          content,
          type: type ?? 'text',
          metadata: metadata ?? {},
        },
        include: {
          sender: {
            select: { id: true, username: true, displayName: true, avatarUrl: true },
          },
        },
      });

      const messagePayload = {
        id: message.id,
        senderId: message.senderId,
        sender: message.sender,
        roomId: message.roomId,
        receiverId: message.receiverId,
        content: message.content,
        type: message.type,
        metadata: message.metadata,
        isRead: message.isRead,
        isEdited: message.isEdited,
        createdAt: message.createdAt.toISOString(),
      };

      if (roomId) {
        this.server.to(`room:${roomId}`).emit('new_message', messagePayload);
      } else if (receiverId) {
        this.server.to(`user:${receiverId}`).emit('new_message', messagePayload);
        client.emit('new_message', messagePayload);
      }
    } catch (error) {
      this.logger.error(`message error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to send message' });
    }
  }

  @SubscribeMessage('typing')
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: TypingPayload,
  ): Promise<void> {
    try {
      const { roomId, receiverId, isTyping } = payload;
      const user = client.data.user;

      const indicatorPayload = {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        isTyping,
        timestamp: new Date().toISOString(),
      };

      if (roomId) {
        client.to(`room:${roomId}`).emit('typing_indicator', { roomId, ...indicatorPayload });
      } else if (receiverId) {
        this.server.to(`user:${receiverId}`).emit('typing_indicator', { receiverId, ...indicatorPayload });
      }
    } catch (error) {
      this.logger.error(`typing error: ${(error as Error).message}`);
    }
  }

  @SubscribeMessage('friend_request')
  async handleFriendRequest(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: FriendRequestPayload,
  ): Promise<void> {
    try {
      const { receiverId } = payload;
      const senderId = client.data.userId;

      if (senderId === receiverId) {
        client.emit('error', { code: 'INVALID_REQUEST', message: 'Cannot send friend request to yourself' });
        return;
      }

      const receiver = await this.prisma.user.findUnique({
        where: { id: receiverId },
        select: { id: true, username: true, displayName: true, avatarUrl: true },
      });
      if (!receiver) {
        client.emit('error', { code: 'USER_NOT_FOUND', message: 'Receiver not found' });
        return;
      }

      const existingFriend = await this.prisma.friend.findFirst({
        where: {
          OR: [
            { userId: senderId, friendId: receiverId, status: 'ACCEPTED' },
            { userId: receiverId, friendId: senderId, status: 'ACCEPTED' },
          ],
        },
      });
      if (existingFriend) {
        client.emit('error', { code: 'ALREADY_FRIENDS', message: 'You are already friends' });
        return;
      }

      const existingRequest = await this.prisma.friendRequest.findFirst({
        where: {
          OR: [
            { senderId, receiverId, status: 'PENDING' },
            { senderId: receiverId, receiverId: senderId, status: 'PENDING' },
          ],
        },
      });
      if (existingRequest) {
        client.emit('error', { code: 'REQUEST_EXISTS', message: 'A friend request already exists' });
        return;
      }

      const friendRequest = await this.prisma.friendRequest.create({
        data: { senderId, receiverId },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      });

      client.emit('friend_request_sent', {
        id: friendRequest.id,
        receiverId,
        status: friendRequest.status,
        createdAt: friendRequest.createdAt.toISOString(),
      });

      if (this.userSocketMap.has(receiverId)) {
        for (const socketId of this.userSocketMap.get(receiverId)!) {
          this.server.to(socketId).emit('new_friend_request', {
            id: friendRequest.id,
            requestId: friendRequest.id,
            sender: friendRequest.sender,
            status: friendRequest.status,
            createdAt: friendRequest.createdAt.toISOString(),
          });
        }
      }

      this.logger.log(`Friend request sent: ${client.data.user.username} -> ${receiver.username}`);
    } catch (error) {
      this.logger.error(`friend_request error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to send friend request' });
    }
  }

  @SubscribeMessage('message:edit')
  async handleMessageEdit(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: EditMessagePayload,
  ): Promise<void> {
    try {
      const { messageId, content, roomId, receiverId } = payload;
      if (!messageId || !content) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'messageId and content are required' });
        return;
      }

      const userId = client.data.userId;
      const user = client.data.user;

      const message = await this.prisma.chatMessage.findUnique({ where: { id: messageId } });
      if (!message) {
        client.emit('error', { code: 'MESSAGE_NOT_FOUND', message: 'Message not found' });
        return;
      }
      if (message.senderId !== userId) {
        client.emit('error', { code: 'FORBIDDEN', message: 'You can only edit your own messages' });
        return;
      }

      const updated = await this.prisma.chatMessage.update({
        where: { id: messageId },
        data: { content, editedFrom: message.content, editedAt: new Date(), isEdited: true },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      });

      const editPayload = {
        id: updated.id,
        senderId: updated.senderId,
        sender: updated.sender,
        content: updated.content,
        editedFrom: updated.editedFrom,
        editedAt: updated.editedAt?.toISOString(),
        isEdited: updated.isEdited,
        roomId: updated.roomId,
        receiverId: updated.receiverId,
      };

      if (roomId) {
        this.server.to(`room:${roomId}`).emit('message:edited', editPayload);
      } else if (receiverId) {
        this.server.to(`user:${receiverId}`).emit('message:edited', editPayload);
        client.emit('message:edited', editPayload);
      } else if (message.roomId) {
        this.server.to(`room:${message.roomId}`).emit('message:edited', editPayload);
      } else if (message.receiverId) {
        this.server.to(`user:${message.receiverId}`).emit('message:edited', editPayload);
        client.emit('message:edited', editPayload);
      }
    } catch (error) {
      this.logger.error(`message:edit error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to edit message' });
    }
  }

  @SubscribeMessage('message:delete')
  async handleMessageDelete(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: DeleteMessagePayload,
  ): Promise<void> {
    try {
      const { messageId, roomId, receiverId } = payload;
      if (!messageId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'messageId is required' });
        return;
      }

      const userId = client.data.userId;

      const message = await this.prisma.chatMessage.findUnique({ where: { id: messageId } });
      if (!message) {
        client.emit('error', { code: 'MESSAGE_NOT_FOUND', message: 'Message not found' });
        return;
      }

      if (message.senderId !== userId) {
        client.emit('error', { code: 'FORBIDDEN', message: 'You can only delete your own messages' });
        return;
      }

      await this.prisma.chatMessage.update({
        where: { id: messageId },
        data: { content: '[deleted]', deletedAt: new Date() },
      });

      const deletePayload = {
        id: messageId,
        deletedAt: new Date().toISOString(),
        roomId: message.roomId,
        receiverId: message.receiverId,
        content: '[deleted]',
      };

      if (roomId) {
        this.server.to(`room:${roomId}`).emit('message:deleted', deletePayload);
      } else if (receiverId) {
        this.server.to(`user:${receiverId}`).emit('message:deleted', deletePayload);
        client.emit('message:deleted', deletePayload);
      } else if (message.roomId) {
        this.server.to(`room:${message.roomId}`).emit('message:deleted', deletePayload);
      } else if (message.receiverId) {
        this.server.to(`user:${message.receiverId}`).emit('message:deleted', deletePayload);
        client.emit('message:deleted', deletePayload);
      }
    } catch (error) {
      this.logger.error(`message:delete error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to delete message' });
    }
  }

  @SubscribeMessage('message:read')
  async handleMessageRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ReadMessagePayload,
  ): Promise<void> {
    try {
      const { messageId, roomId, receiverId } = payload;
      if (!messageId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'messageId is required' });
        return;
      }

      const userId = client.data.userId;

      const msg = await this.prisma.chatMessage.findUnique({
        where: { id: messageId },
        select: { id: true, readBy: true, senderId: true },
      });
      if (!msg) {
        client.emit('error', { code: 'MESSAGE_NOT_FOUND', message: 'Message not found' });
        return;
      }

      const readBy = (msg.readBy as string[]) ?? [];
      if (!readBy.includes(userId)) {
        readBy.push(userId);
      }

      await this.prisma.chatMessage.update({
        where: { id: messageId },
        data: { readBy, isRead: true, readAt: new Date() },
      });

      const readPayload = {
        messageId,
        readBy,
        userId,
        readAt: new Date().toISOString(),
      };

      if (roomId) {
        this.server.to(`room:${roomId}`).emit('message:readReceipt', readPayload);
      } else if (receiverId) {
        this.server.to(`user:${receiverId}`).emit('message:readReceipt', readPayload);
      } else {
        this.server.to(`user:${msg.senderId}`).emit('message:readReceipt', readPayload);
        client.emit('message:readReceipt', readPayload);
      }
    } catch (error) {
      this.logger.error(`message:read error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to mark message as read' });
    }
  }

  @SubscribeMessage('user:status')
  async handleUserStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string },
  ): Promise<void> {
    try {
      const { userId } = payload;
      if (!userId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'userId is required' });
        return;
      }

      client.emit('user:status', {
        userId,
        isOnline: this.onlineUsers.get(userId) ?? false,
      });
    } catch (error) {
      this.logger.error(`user:status error: ${(error as Error).message}`);
    }
  }

  @SubscribeMessage('friend_accept')
  async handleFriendAccept(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: FriendAcceptPayload,
  ): Promise<void> {
    try {
      const { requestId } = payload;
      const userId = client.data.userId;

      const request = await this.prisma.friendRequest.findUnique({
        where: { id: requestId },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          receiver: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      });

      if (!request) {
        client.emit('error', { code: 'REQUEST_NOT_FOUND', message: 'Friend request not found' });
        return;
      }

      if (request.receiverId !== userId) {
        client.emit('error', { code: 'FORBIDDEN', message: 'You cannot accept this request' });
        return;
      }

      if (request.status !== 'PENDING') {
        client.emit('error', { code: 'REQUEST_CLOSED', message: 'This request has already been handled' });
        return;
      }

      const [updatedRequest] = await Promise.all([
        this.prisma.friendRequest.update({
          where: { id: requestId },
          data: { status: 'ACCEPTED' },
        }),
        this.prisma.friend.create({
          data: { userId: request.senderId, friendId: request.receiverId, status: 'ACCEPTED' },
        }),
      ]);

      const acceptPayload = {
        requestId: updatedRequest.id,
        status: updatedRequest.status,
        friend: request.sender,
        updatedAt: new Date().toISOString(),
      };

      client.emit('friend_request_accepted', acceptPayload);

      if (this.userSocketMap.has(request.senderId)) {
        for (const socketId of this.userSocketMap.get(request.senderId)!) {
          this.server.to(socketId).emit('friend_request_accepted', {
            ...acceptPayload,
            friend: request.receiver,
          });
        }
      }

      this.logger.log(`Friend request accepted: ${request.sender.username} -> ${request.receiver.username}`);
    } catch (error) {
      this.logger.error(`friend_accept error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to accept friend request' });
    }
  }

  private extractToken(client: Socket): string | null {
    if (client.handshake.auth?.token) {
      return client.handshake.auth.token;
    }
    if (client.handshake.query?.token) {
      return client.handshake.query.token as string;
    }
    const authHeader = client.handshake.headers?.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }
    return null;
  }
}
