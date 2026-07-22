'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { tradeApi } from '@/lib/api';
import { TradeOfferCard } from '@/components/game/TradeOfferCard';
import { TradeModal } from '@/components/game/TradeModal';
import { ArrowLeftRight, Send, Inbox, History, Plus, Gift, Package } from 'lucide-react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function TradesPage() {
  const [tradeModalOpen, setTradeModalOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeApi.getMyOffers(),
    refetchInterval: 15000,
  });

  const offers = data?.data?.data || { sent: [], received: [], history: [] };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold pixel-text tracking-wider flex items-center gap-3">
            <ArrowLeftRight className="h-6 w-6 text-cyan-400" />
            Item Trading
          </h1>
          <p className="text-muted-foreground text-sm">Trade items with your friends</p>
        </div>
        <Button
          className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-bold"
          onClick={() => setTradeModalOpen(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Trade
        </Button>
      </div>

      <Tabs defaultValue="received" className="space-y-4">
        <TabsList className="bg-white/5 border border-white/10">
          <TabsTrigger value="received" className="flex items-center gap-2 data-[state=active]:bg-cyan-500/20">
            <Inbox className="h-4 w-4" />
            Received
            {offers.received?.length > 0 && (
              <Badge variant="outline" className="ml-1 text-[10px] border-cyan-500/30 text-cyan-400">
                {offers.received.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sent" className="flex items-center gap-2 data-[state=active]:bg-cyan-500/20">
            <Send className="h-4 w-4" />
            Sent
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2 data-[state=active]:bg-cyan-500/20">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="received" className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl bg-white/5" />
            ))
          ) : offers.received?.length === 0 ? (
            <Card className="glass">
              <CardContent className="p-12 text-center">
                <Inbox className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No incoming trade offers</p>
              </CardContent>
            </Card>
          ) : (
            offers.received.map((offer: any) => (
              <TradeOfferCard key={offer.id} offer={offer} type="received" />
            ))
          )}
        </TabsContent>

        <TabsContent value="sent" className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl bg-white/5" />
            ))
          ) : offers.sent?.length === 0 ? (
            <Card className="glass">
              <CardContent className="p-12 text-center">
                <Send className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No outgoing trade offers</p>
              </CardContent>
            </Card>
          ) : (
            offers.sent.map((offer: any) => (
              <TradeOfferCard key={offer.id} offer={offer} type="sent" />
            ))
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl bg-white/5" />
            ))
          ) : offers.history?.length === 0 ? (
            <Card className="glass">
              <CardContent className="p-12 text-center">
                <History className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No trade history yet</p>
              </CardContent>
            </Card>
          ) : (
            offers.history.map((offer: any) => (
              <TradeOfferCard key={offer.id} offer={offer} type="history" />
            ))
          )}
        </TabsContent>
      </Tabs>

      <TradeModal open={tradeModalOpen} onClose={() => setTradeModalOpen(false)} />
    </div>
  );
}