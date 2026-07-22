'use client';
import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tradeApi, gameApi, chatApi } from '@/lib/api';
import { ArrowLeftRight, Coins, Gem, Swords, Shield, Search, Package, MessageSquare, AlertTriangle } from 'lucide-react';

interface TradeModalProps {
  open: boolean;
  onClose: () => void;
}

export function TradeModal({ open, onClose }: TradeModalProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<'select' | 'create'>('select');
  const [selectedFriend, setSelectedFriend] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  const [offer, setOffer] = useState<{ gold: number; gems: number; powerUpId: string; powerUpQty: number; skinId: string }>({
    gold: 0, gems: 0, powerUpId: '', powerUpQty: 1, skinId: '',
  });
  const [request, setRequest] = useState<{ gold: number; gems: number; powerUpId: string; powerUpQty: number; skinId: string }>({
    gold: 0, gems: 0, powerUpId: '', powerUpQty: 1, skinId: '',
  });
  const [activeTab, setActiveTab] = useState<'offer' | 'request'>('offer');
  const [activeItemTab, setActiveItemTab] = useState<'gold' | 'powerups' | 'skins'>('gold');

  const { data: friendsData } = useQuery({
    queryKey: ['chat-friends'],
    queryFn: () => chatApi.getFriends().then(r => r.data?.data || []),
    enabled: open,
  });

  const { data: inventoryData } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => gameApi.getInventory(),
    enabled: open,
  });

  const createTradeMutation = useMutation({
    mutationFn: () => tradeApi.createOffer({
      toUserId: selectedFriend?.id,
      offer: {
        gold: offer.gold || undefined,
        gems: offer.gems || undefined,
        powerUpId: offer.powerUpId || undefined,
        powerUpQty: offer.powerUpQty,
        skinId: offer.skinId || undefined,
      },
      request: {
        gold: request.gold || undefined,
        gems: request.gems || undefined,
        powerUpId: request.powerUpId || undefined,
        powerUpQty: request.powerUpQty,
        skinId: request.skinId || undefined,
      },
      message: message || undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      resetAndClose();
    },
  });

  function resetAndClose() {
    setStep('select');
    setSelectedFriend(null);
    setSearchQuery('');
    setMessage('');
    setOffer({ gold: 0, gems: 0, powerUpId: '', powerUpQty: 1, skinId: '' });
    setRequest({ gold: 0, gems: 0, powerUpId: '', powerUpQty: 1, skinId: '' });
    onClose();
  }

  const userData = inventoryData?.data?.data?.user;
  const powerUps = inventoryData?.data?.data?.powerUps || [];
  const skins = inventoryData?.data?.data?.skins || [];

  const friends = Array.isArray(friendsData) ? friendsData : [];
  const filteredFriends = friends.filter((f: any) =>
    f.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hasOffer = offer.gold > 0 || offer.gems > 0 || offer.powerUpId || offer.skinId;
  const hasRequest = request.gold > 0 || request.gems > 0 || request.powerUpId || request.skinId;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetAndClose(); }}>
      <DialogContent className="max-w-2xl bg-[#0a0a1a] border border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pixel-text tracking-wider">
            <ArrowLeftRight className="h-5 w-5 text-cyan-400" />
            Create Trade Offer
          </DialogTitle>
          <DialogDescription>Trade items with other players</DialogDescription>
        </DialogHeader>

        {step === 'select' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search friends..."
                className="pl-9 bg-white/5 border-white/10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {filteredFriends.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No friends found</p>
              ) : (
                filteredFriends.map((friend: any) => (
                  <button
                    key={friend.id}
                    onClick={() => { setSelectedFriend(friend); setStep('create'); }}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-left"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-sm font-bold shrink-0">
                      {(friend.displayName || friend.username || '?')[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{friend.displayName || friend.username}</p>
                      <p className="text-xs text-muted-foreground">@{friend.username}</p>
                    </div>
                    <Badge variant="outline" className="border-cyan-500/30 text-cyan-400">Trade</Badge>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {step === 'create' && selectedFriend && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-sm font-bold shrink-0">
                {(selectedFriend.displayName || selectedFriend.username || '?')[0].toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium">Trading with {selectedFriend.displayName || selectedFriend.username}</p>
                <p className="text-xs text-muted-foreground">@{selectedFriend.username}</p>
              </div>
              <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setStep('select')}>Change</Button>
            </div>

            <div className="flex gap-2">
              <Button
                variant={activeTab === 'offer' ? 'default' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={() => setActiveTab('offer')}
              >
                You Give
              </Button>
              <Button
                variant={activeTab === 'request' ? 'default' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={() => setActiveTab('request')}
              >
                You Want
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant={activeItemTab === 'gold' ? 'default' : 'outline'} size="sm" onClick={() => setActiveItemTab('gold')}>Gold/Gems</Button>
              <Button variant={activeItemTab === 'powerups' ? 'default' : 'outline'} size="sm" onClick={() => setActiveItemTab('powerups')}>Power-ups</Button>
              <Button variant={activeItemTab === 'skins' ? 'default' : 'outline'} size="sm" onClick={() => setActiveItemTab('skins')}>Skins</Button>
            </div>

            {activeItemTab === 'gold' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2 p-3 rounded-lg bg-white/5">
                  <label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Coins className="h-3 w-3 text-yellow-400" /> Gold
                  </label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="bg-white/5 border-white/10"
                    value={activeTab === 'offer' ? offer.gold : request.gold}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      if (activeTab === 'offer') setOffer({ ...offer, gold: val });
                      else setRequest({ ...request, gold: val });
                    }}
                  />
                  {activeTab === 'offer' && (
                    <p className="text-[10px] text-muted-foreground">You have: {userData?.gold || 0}</p>
                  )}
                </div>
                <div className="space-y-2 p-3 rounded-lg bg-white/5">
                  <label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Gem className="h-3 w-3 text-cyan-400" /> Gems
                  </label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="bg-white/5 border-white/10"
                    value={activeTab === 'offer' ? offer.gems : request.gems}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      if (activeTab === 'offer') setOffer({ ...offer, gems: val });
                      else setRequest({ ...request, gems: val });
                    }}
                  />
                  {activeTab === 'offer' && (
                    <p className="text-[10px] text-muted-foreground">You have: {userData?.gems || 0}</p>
                  )}
                </div>
              </div>
            )}

            {activeItemTab === 'powerups' && (
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {powerUps.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No power-ups available</p>
                ) : (
                  powerUps.map((pu: any) => {
                    const isSelected = (activeTab === 'offer' ? offer.powerUpId : request.powerUpId) === pu.id;
                    return (
                      <button
                        key={pu.id}
                        onClick={() => {
                          if (isSelected) {
                            if (activeTab === 'offer') setOffer({ ...offer, powerUpId: '', powerUpQty: 1 });
                            else setRequest({ ...request, powerUpId: '', powerUpQty: 1 });
                          } else {
                            if (activeTab === 'offer') setOffer({ ...offer, powerUpId: pu.id, powerUpQty: 1 });
                            else setRequest({ ...request, powerUpId: pu.id, powerUpQty: 1 });
                          }
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors ${
                          isSelected ? 'bg-cyan-500/20 border border-cyan-500/30' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-purple-400" />
                          <span className="text-sm">{pu.name}</span>
                          <span className="text-xs text-muted-foreground">x{pu.quantity}</span>
                        </div>
                        {isSelected && (
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-muted-foreground">Qty:</span>
                            <Input
                              type="number"
                              min={1}
                              max={pu.quantity}
                              className="w-16 h-7 text-xs bg-white/5 border-white/10"
                              value={activeTab === 'offer' ? offer.powerUpQty : request.powerUpQty}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 1;
                                if (activeTab === 'offer') setOffer({ ...offer, powerUpQty: val });
                                else setRequest({ ...request, powerUpQty: val });
                              }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {activeItemTab === 'skins' && (
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {skins.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No skins available</p>
                ) : (
                  skins.map((skin: any) => {
                    const isSelected = (activeTab === 'offer' ? offer.skinId : request.skinId) === skin.id;
                    return (
                      <button
                        key={skin.id}
                        onClick={() => {
                          if (activeTab === 'offer') setOffer({ ...offer, skinId: isSelected ? '' : skin.id });
                          else setRequest({ ...request, skinId: isSelected ? '' : skin.id });
                        }}
                        className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${
                          isSelected ? 'bg-cyan-500/20 border border-cyan-500/30' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="w-8 h-8 rounded bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-xs font-bold">
                          {skin.name[0]}
                        </div>
                        <div className="flex-1 text-left">
                          <p className="text-sm">{skin.name}</p>
                          <p className="text-[10px] text-muted-foreground">{skin.rarity}</p>
                        </div>
                        {isSelected && <Badge variant="outline" className="border-cyan-500/30 text-cyan-400">Selected</Badge>}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs text-muted-foreground flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> Message (optional)
              </label>
              <Input
                placeholder="Add a message..."
                className="bg-white/5 border-white/10"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="rounded-lg bg-white/5 p-3 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trade Summary</p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">You give:</span>
                <span className="font-medium">
                  {offer.gold > 0 && `${offer.gold} Gold `}
                  {offer.gems > 0 && `${offer.gems} Gems `}
                  {offer.powerUpId && `Power-up x${offer.powerUpQty} `}
                  {offer.skinId && 'Skin '}
                  {!hasOffer && <span className="text-muted-foreground">Nothing</span>}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">You want:</span>
                <span className="font-medium">
                  {request.gold > 0 && `${request.gold} Gold `}
                  {request.gems > 0 && `${request.gems} Gems `}
                  {request.powerUpId && `Power-up x${request.powerUpQty} `}
                  {request.skinId && 'Skin '}
                  {!hasRequest && <span className="text-muted-foreground">Nothing</span>}
                </span>
              </div>
            </div>

            {offer.gold > (userData?.gold || 0) && (
              <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 p-2 rounded-lg">
                <AlertTriangle className="h-3 w-3" />
                Not enough gold! You have {userData?.gold || 0}
              </div>
            )}

            <Button
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-bold"
              onClick={() => createTradeMutation.mutate()}
              disabled={!hasOffer && !hasRequest || createTradeMutation.isPending}
            >
              <ArrowLeftRight className="h-4 w-4 mr-2" />
              {createTradeMutation.isPending ? 'Sending...' : 'Send Trade Offer'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}