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

interface ConnectedClient {
  socketId: string;
  userId: string;
}

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationGateway.name);
  private connectedClients = new Map<string, ConnectedClient>();
  private userSocketMap = new Map<string, Set<string>>();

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
        this.logger.warn(`Notification connection denied: no token (${client.id})`);
        client.emit('error', { code: 'AUTH_REQUIRED', message: 'Authentication required' });
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub;

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true },
      });

      if (!user) {
        client.emit('error', { code: 'USER_NOT_FOUND', message: 'User not found' });
        client.disconnect();
        return;
      }

      client.data.userId = userId;

      const connectedClient: ConnectedClient = {
        socketId: client.id,
        userId: user.id,
      };

      this.connectedClients.set(client.id, connectedClient);

      if (!this.userSocketMap.has(userId)) {
        this.userSocketMap.set(userId, new Set());
      }
      this.userSocketMap.get(userId)!.add(client.id);

      this.logger.log(`Notification client connected: ${client.id} (user: ${user.username})`);

      const unreadCount = await this.prisma.notification.count({
        where: { userId, isRead: false, isArchived: false },
      });
      client.emit('notification:badge', { count: unreadCount });
    } catch (error) {
      this.logger.error(`Notification connection error (${client.id}): ${(error as Error).message}`);
      client.emit('error', { code: 'AUTH_FAILED', message: 'Authentication failed' });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = client.data?.userId;
    this.connectedClients.delete(client.id);

    if (userId && this.userSocketMap.has(userId)) {
      const sockets = this.userSocketMap.get(userId)!;
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.userSocketMap.delete(userId);
      }
    }

    this.logger.log(`Notification client disconnected: ${client.id} (user: ${userId || 'unknown'})`);
  }

  @SubscribeMessage('notification:markRead')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { notificationId: string },
  ): Promise<void> {
    try {
      const { notificationId } = payload;
      const userId = client.data.userId;

      if (!notificationId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'notificationId is required' });
        return;
      }

      const notification = await this.prisma.notification.findFirst({
        where: { id: notificationId, userId },
      });

      if (!notification) {
        client.emit('error', { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found' });
        return;
      }

      const updated = await this.prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true, readAt: new Date() },
      });

      client.emit('notification:updated', updated);

      const unreadCount = await this.prisma.notification.count({
        where: { userId, isRead: false, isArchived: false },
      });

      for (const socketId of this.userSocketMap.get(userId) ?? []) {
        this.server.to(socketId).emit('notification:badge', { count: unreadCount });
      }

      this.logger.log(`Notification ${notificationId} marked as read by user ${userId}`);
    } catch (error) {
      this.logger.error(`notification:markRead error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to mark notification as read' });
    }
  }

  notifyUser(userId: string, notification: any): void {
    if (this.userSocketMap.has(userId)) {
      for (const socketId of this.userSocketMap.get(userId)!) {
        this.server.to(socketId).emit('notification:new', notification);
      }
    }
  }

  sendBadgeUpdate(userId: string, count: number): void {
    if (this.userSocketMap.has(userId)) {
      for (const socketId of this.userSocketMap.get(userId)!) {
        this.server.to(socketId).emit('notification:badge', { count });
      }
    }
  }

  sendNotificationUpdate(userId: string, notification: any): void {
    if (this.userSocketMap.has(userId)) {
      for (const socketId of this.userSocketMap.get(userId)!) {
        this.server.to(socketId).emit('notification:updated', notification);
      }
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
