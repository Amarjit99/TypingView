import { Injectable, NotFoundException, ForbiddenException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class SupportService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async createTicket(data: {
    userId: string;
    subject: string;
    description: string;
    category: string;
    priority?: string;
  }) {
    return this.prisma.supportTicket.create({
      data: {
        userId: data.userId,
        subject: data.subject,
        description: data.description,
        category: data.category,
        priority: data.priority ?? 'MEDIUM',
      },
    });
  }

  async getUserTickets(userId: string) {
    return this.prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { messages: true } } },
    });
  }

  async getTicketById(userId: string, ticketId: string, isStaff = false) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (!isStaff && ticket.userId !== userId) throw new ForbiddenException('Access denied');
    return ticket;
  }

  async addMessage(userId: string, ticketId: string, data: { message: string; attachments?: any[]; isStaff?: boolean }) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.userId !== userId && !data.isStaff) throw new ForbiddenException('Access denied');

    const message = await this.prisma.supportTicketMessage.create({
      data: {
        ticketId,
        userId,
        message: data.message,
        attachments: data.attachments ?? [],
        isStaff: data.isStaff ?? false,
      },
    });

    await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: ticket.status === 'CLOSED' ? 'REOPENED' : ticket.status, updatedAt: new Date() },
    });

    return message;
  }

  async closeTicket(userId: string, ticketId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.userId !== userId) throw new ForbiddenException('Access denied');
    if (ticket.status === 'CLOSED') throw new NotFoundException('Ticket is already closed');

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: 'CLOSED', closedAt: new Date() },
    });
  }

  async adminListTickets(params: { status?: string; priority?: string; page?: number; limit?: number }) {
    const { status, priority, page = 1, limit = 20 } = params;
    const where: any = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const [items, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { _count: { select: { messages: true } } },
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async assignTicket(ticketId: string, assignedTo: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { assignedTo },
    });
  }

  async updateStatus(ticketId: string, status: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status,
        ...(status === 'CLOSED' ? { closedAt: new Date() } : {}),
      },
    });
  }
}
