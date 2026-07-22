'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { supportApi } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import {
  Ticket, Plus, MessageSquare, Send, X,
  ChevronDown, ChevronUp, Clock, CheckCircle2,
  AlertCircle, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface TicketMessage {
  id: string;
  userId: string;
  message: string;
  attachments: any[];
  isStaff: boolean;
  createdAt: string;
}

interface Ticket {
  id: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  _count?: { messages: number };
  messages?: TicketMessage[];
}

const statusColors: Record<string, string> = {
  OPEN: 'bg-blue-500/10 text-blue-500',
  IN_PROGRESS: 'bg-yellow-500/10 text-yellow-500',
  WAITING: 'bg-purple-500/10 text-purple-500',
  REOPENED: 'bg-orange-500/10 text-orange-500',
  CLOSED: 'bg-green-500/10 text-green-500',
};

const priorityColors: Record<string, string> = {
  LOW: 'bg-gray-500/10 text-gray-500',
  MEDIUM: 'bg-blue-500/10 text-blue-500',
  HIGH: 'bg-orange-500/10 text-orange-500',
  URGENT: 'bg-red-500/10 text-red-500',
};

function CreateTicketDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [description, setDescription] = useState('');

  const createMutation = useMutation({
    mutationFn: (data: { subject: string; description: string; category: string }) =>
      supportApi.createTicket(data),
    onSuccess: () => {
      toast.success('Ticket created');
      setSubject('');
      setCategory('general');
      setDescription('');
      onClose();
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create ticket');
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-lg rounded-xl border bg-card shadow-lg"
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h3 className="font-semibold">Create Ticket</h3>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-4 p-5">
          <div className="space-y-2">
            <label className="text-sm font-medium">Subject</label>
            <Input
              placeholder="Brief summary of your issue"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Category</label>
            <select
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="general">General</option>
              <option value="account">Account</option>
              <option value="billing">Billing</option>
              <option value="technical">Technical</option>
              <option value="feature">Feature Request</option>
              <option value="bug">Bug Report</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              className="flex min-h-[120px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              placeholder="Describe your issue in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-5 py-4">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            onClick={() => createMutation.mutate({ subject, description, category })}
            disabled={!subject.trim() || !description.trim() || createMutation.isPending}
          >
            {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

function TicketCard({
  ticket,
  expanded,
  onExpand,
}: {
  ticket: Ticket;
  expanded: boolean;
  onExpand: () => void;
}) {
  const queryClient = useQueryClient();
  const [newMessage, setNewMessage] = useState('');

  const closeMutation = useMutation({
    mutationFn: () => supportApi.closeTicket(ticket.id),
    onSuccess: () => {
      toast.success('Ticket closed');
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to close ticket'),
  });

  const messageMutation = useMutation({
    mutationFn: (message: string) => supportApi.addMessage(ticket.id, { message }),
    onSuccess: () => {
      setNewMessage('');
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to send message'),
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border bg-card transition-all"
    >
      <div
        className="flex cursor-pointer items-start justify-between gap-4 p-5"
        onClick={expanded ? undefined : onExpand}
      >
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <Badge className={cn('text-[10px]', statusColors[ticket.status] || '')}>{ticket.status}</Badge>
            <Badge className={cn('text-[10px]', priorityColors[ticket.priority] || '')}>{ticket.priority}</Badge>
            <Badge variant="secondary" className="text-[10px]">{ticket.category}</Badge>
          </div>
          <h3 className="font-semibold">{ticket.subject}</h3>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{ticket.description}</p>
          <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDate(ticket.createdAt)}
            </span>
            {ticket._count && (
              <span className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> {ticket._count.messages}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {ticket.status !== 'CLOSED' && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-xs"
              onClick={(e) => { e.stopPropagation(); closeMutation.mutate(); }}
            >
              <CheckCircle2 className="h-3 w-3" /> Close
            </Button>
          )}
          <Button variant="ghost" size="sm" className="h-7 p-1" onClick={expanded ? undefined : onExpand}>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t"
          >
            <div className="p-5">
              <div className="mb-4 space-y-3">
                {ticket.messages && ticket.messages.length > 0 ? (
                  ticket.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'rounded-lg p-3 text-sm',
                        msg.isStaff ? 'bg-primary/10 ml-6' : 'bg-muted/30 mr-6',
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          {msg.isStaff ? 'Staff' : 'You'}
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDate(msg.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="py-2 text-center text-sm text-muted-foreground">No messages yet</p>
                )}
              </div>

              {ticket.status !== 'CLOSED' && (
                <div className="flex gap-2">
                  <textarea
                    className="flex min-h-[60px] flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Type your reply..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                  />
                  <Button
                    size="sm"
                    className="h-full gap-1 self-end"
                    onClick={() => newMessage.trim() && messageMutation.mutate(newMessage.trim())}
                    disabled={!newMessage.trim() || messageMutation.isPending}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-5">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded" />
                <Skeleton className="h-5 w-14 rounded" />
              </div>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Ticket className="mb-4 h-16 w-16 text-muted-foreground/20" />
      <h3 className="mb-1 text-lg font-semibold">No Tickets</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        You haven't created any support tickets yet. Click the button above to get help.
      </p>
    </div>
  );
}

export default function SupportPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['support-tickets'],
    queryFn: () => supportApi.getTickets(),
  });

  const tickets: Ticket[] = data?.data?.data || data?.data || [];
  const openTickets = tickets.filter((t) => t.status !== 'CLOSED');
  const closedTickets = tickets.filter((t) => t.status === 'CLOSED');
  const hasClosed = closedTickets.length > 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Support</h1>
          <p className="text-sm text-muted-foreground">Get help with your account, billing, or technical issues</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Ticket
        </Button>
      </div>

      <CreateTicketDialog open={showCreate} onClose={() => setShowCreate(false)} />

      {isLoading ? (
        <LoadingSkeleton />
      ) : tickets.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section>
            <h2 className="mb-3 text-lg font-semibold">
              Open Tickets ({openTickets.length})
            </h2>
            {openTickets.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No open tickets</p>
            ) : (
              <div className="space-y-3">
                {openTickets.map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    expanded={expandedId === ticket.id}
                    onExpand={() => setExpandedId(expandedId === ticket.id ? null : ticket.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {hasClosed && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Closed Tickets ({closedTickets.length})</h2>
              <div className="space-y-3">
                {closedTickets.map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    expanded={expandedId === ticket.id}
                    onExpand={() => setExpandedId(expandedId === ticket.id ? null : ticket.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
