'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tradeApi } from '@/lib/api';
import { ArrowLeftRight, Coins, Gem, Shield, Palette, Check, X, RotateCcw, Clock, CheckCircle, XCircle } from 'lucide-react';

interface TradeOfferCardProps {
  offer: any;
  type: 'sent' | 'received' | 'history';
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  PENDING: { label: 'Pending', color: 'text-yellow-400 border-yellow-500/30', icon: Clock },
  ACCEPTED: { label: 'Accepted', color: 'text-emerald-400 border-emerald-500/30', icon: CheckCircle },
  DECLINED: { label: 'Declined', color: 'text-red-400 border-red-500/30', icon: XCircle },
  CANCELLED: { label: 'Cancelled', color: 'text-gray-400 border-gray-500/30', icon: XCircle },
};

function ItemDisplay({ label, icon: Icon, value }: { label: string; icon: React.ElementType; value: string | number }) {
  return (
    <div className="flex items-center gap-1.5 text-sm">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="font-medium">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function TradeOfferCard({ offer, type }: TradeOfferCardProps) {
  const queryClient = useQueryClient();

  const acceptMutation = useMutation({
    mutationFn: () => tradeApi.acceptOffer(offer.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trades'] }),
  });

  const declineMutation = useMutation({
    mutationFn: () => tradeApi.declineOffer(offer.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trades'] }),
  });

  const status = statusConfig[offer.status] || statusConfig.PENDING;
  const StatusIcon = status.icon;

  const hasOfferItems = offer.offerGold > 0 || offer.offerGems > 0 || offer.offerPowerUpId || offer.offerSkinId;
  const hasRequestItems = offer.requestGold > 0 || offer.requestGems > 0 || offer.requestPowerUpId || offer.requestSkinId;

  return (
    <Card className="glass border border-white/5 hover:border-white/10 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
              type === 'sent' ? 'from-cyan-500 to-blue-500' : 'from-purple-500 to-pink-500'
            } flex items-center justify-center shrink-0`}>
              <ArrowLeftRight className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {type === 'sent' ? `To: ${offer.toUserId?.slice(0, 8)}...` : `From: ${offer.fromUserId?.slice(0, 8)}...`}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(offer.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <Badge variant="outline" className={`${status.color} text-xs`}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {status.label}
          </Badge>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] gap-3 items-start">
          <div className="space-y-1 p-2 rounded-lg bg-white/5">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              {type === 'sent' ? 'You Give' : 'They Offer'}
            </p>
            {offer.offerGold > 0 && <ItemDisplay label="Gold" icon={Coins} value={offer.offerGold} />}
            {offer.offerGems > 0 && <ItemDisplay label="Gems" icon={Gem} value={offer.offerGems} />}
            {offer.offerPowerUpId && (
              <ItemDisplay label={`Power-up x${offer.offerPowerUpQty}`} icon={Shield} value="Item" />
            )}
            {offer.offerSkinId && <ItemDisplay label="Skin" icon={Palette} value="Item" />}
            {!hasOfferItems && <span className="text-xs text-muted-foreground">Nothing</span>}
          </div>

          <div className="flex items-center justify-center pt-4">
            <ArrowLeftRight className="h-5 w-5 text-cyan-400" />
          </div>

          <div className="space-y-1 p-2 rounded-lg bg-white/5">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              {type === 'sent' ? 'You Want' : 'They Want'}
            </p>
            {offer.requestGold > 0 && <ItemDisplay label="Gold" icon={Coins} value={offer.requestGold} />}
            {offer.requestGems > 0 && <ItemDisplay label="Gems" icon={Gem} value={offer.requestGems} />}
            {offer.requestPowerUpId && (
              <ItemDisplay label={`Power-up x${offer.requestPowerUpQty}`} icon={Shield} value="Item" />
            )}
            {offer.requestSkinId && <ItemDisplay label="Skin" icon={Palette} value="Item" />}
            {!hasRequestItems && <span className="text-xs text-muted-foreground">Nothing</span>}
          </div>
        </div>

        {offer.message && (
          <div className="mt-2 p-2 rounded-lg bg-white/5 text-xs text-muted-foreground italic">
            &ldquo;{offer.message}&rdquo;
          </div>
        )}

        {type === 'received' && offer.status === 'PENDING' && (
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              className="flex-1 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-white"
              onClick={() => acceptMutation.mutate()}
              disabled={acceptMutation.isPending}
            >
              <Check className="h-4 w-4 mr-1" />
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10"
              onClick={() => declineMutation.mutate()}
              disabled={declineMutation.isPending}
            >
              <X className="h-4 w-4 mr-1" />
              Decline
            </Button>
          </div>
        )}

        {type === 'sent' && offer.status === 'PENDING' && (
          <Badge variant="outline" className="mt-2 border-yellow-500/30 text-yellow-400">
            <Clock className="h-3 w-3 mr-1" />
            Awaiting response
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}