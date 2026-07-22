import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';

class SocketClient {
  private chatSocket: Socket | null = null;
  private typingSocket: Socket | null = null;

  connectChat(token: string): Socket {
    if (this.chatSocket?.connected) return this.chatSocket;
    this.chatSocket = io(`${WS_URL}/chat`, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    return this.chatSocket;
  }

  connectTyping(token: string): Socket {
    if (this.typingSocket?.connected) return this.typingSocket;
    this.typingSocket = io(`${WS_URL}/typing`, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    return this.typingSocket;
  }

  getChat(): Socket | null {
    return this.chatSocket;
  }

  getTyping(): Socket | null {
    return this.typingSocket;
  }

  disconnectAll(): void {
    this.chatSocket?.disconnect();
    this.typingSocket?.disconnect();
    this.chatSocket = null;
    this.typingSocket = null;
  }
}

export const socketClient = new SocketClient();
