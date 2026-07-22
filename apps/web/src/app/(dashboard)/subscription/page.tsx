'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { subscriptionApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Sparkles, Check, X, Crown, Zap, Shield, Infinity,
  AlertCircle, RefreshCw, Loader2,
} from 'lucide-react';

interface Plan {
  id: string;
  _id?: string;
  name: string;
  description?: string;
  price: number;
  interval: 'month' | 'year';
  features: string[];
  highlighted?: boolean;
  badge?: string;
}

const FEATURE_NAMES = [
  'Typing tests',
  'Basic lessons',
  'Story mode',
  'Advanced courses',
  'AI Coach',
  'Multiplayer',
  'Detailed analytics',
  'Priority support',
  'Custom lessons',
  'API access',
  'Team management',
  'White-label',
];

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants: any = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
};

export default function SubscriptionPage() {
  const queryClient = useQueryClient();
  const [interval, setInterval] = useState<'month' | 'year'>('month');

  const { data: plansData, isLoading: plansLoading, error: plansError, refetch: refetchPlans } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => subscriptionApi.getPlans(),
  });

  const { data: currentData, isLoading: currentLoading, refetch: refetchCurrent } = useQuery({
    queryKey: ['subscription-current'],
    queryFn: () => subscriptionApi.getCurrent(),
  });

  const subscribeMutation = useMutation({
    mutationFn: (planId: string) => subscriptionApi.subscribe(planId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-current'] });
      toast.success('Subscription updated successfully!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to update subscription');
    },
  });

  const upgradeMutation = useMutation({
    mutationFn: (planId: string) => subscriptionApi.upgrade(planId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-current'] });
      toast.success('Plan upgraded successfully!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to upgrade plan');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => subscriptionApi.cancel(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-current'] });
      toast.success('Subscription cancelled.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error?.message || 'Failed to cancel subscription');
    },
  });

  const plans: Plan[] = plansData?.data?.data ?? [];
  const currentSubscription = currentData?.data?.data;
  const currentPlanName = currentSubscription?.plan?.name || currentSubscription?.planName || '';
  const currentPlanId = currentSubscription?.plan?.id || currentSubscription?.plan?._id || currentSubscription?.planId || '';

  const isSubscribed = !!currentSubscription && currentSubscription.status !== 'cancelled' && currentSubscription.status !== 'expired';

  const isLoading = plansLoading || currentLoading;

  const handlePlanAction = (plan: Plan) => {
    const planId = plan._id || plan.id;

    if (isSubscribed && currentPlanName === plan.name) return;

    if (isSubscribed) {
      upgradeMutation.mutate(planId);
    } else {
      subscribeMutation.mutate(planId);
    }
  };

  const plansToRender = plans.length > 0 ? plans : [
    { id: 'free', name: 'Free', description: 'Get started with basic typing practice', price: 0, interval: 'month' as const, features: ['Typing tests', 'Basic lessons', 'Story mode', 'Basic stats'] },
    { id: 'basic', name: 'Basic', description: 'Unlock more features and lessons', price: 9.99, interval: 'month' as const, features: ['Everything in Free', 'Advanced courses', 'AI Coach access', 'Detailed analytics', 'No ads'], badge: 'Popular' },
    { id: 'pro', name: 'Pro', description: 'For serious typists who want to master', price: 19.99, interval: 'month' as const, features: ['Everything in Basic', 'Multiplayer mode', 'Unlimited AI coaching', 'Priority support', 'Custom lessons', 'Progress reports'], highlighted: true, badge: 'Best Value' },
    { id: 'enterprise', name: 'Enterprise', description: 'For teams and organizations', price: 49.99, interval: 'month' as const, features: ['Everything in Pro', 'Team management', 'API access', 'White-label option', 'Dedicated support', 'Custom integrations'], badge: 'Team' },
  ].filter((p) => p.price === 0 || interval === 'month');

  const filteredPlans = plans.length > 0
    ? plans.filter((p) => p.price === 0 || p.interval === interval)
    : plansToRender;

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="text-center space-y-2">
          <Skeleton className="h-8 w-64 mx-auto" />
          <Skeleton className="h-4 w-96 mx-auto" />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (plansError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
          <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
        </motion.div>
        <h2 className="text-xl font-semibold mb-2">Failed to load plans</h2>
        <p className="text-muted-foreground mb-6">Could not load subscription plans. Please try again.</p>
        <Button variant="outline" onClick={() => { refetchPlans(); refetchCurrent(); }} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <h1 className="text-3xl font-bold">Choose Your Plan</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Unlock the full potential of TypingMaster AI. Pick the plan that fits your typing journey.
        </p>
      </motion.div>

      {isSubscribed && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <Badge variant="premium" className="text-sm px-4 py-1.5">
            <Crown className="h-3.5 w-3.5 mr-1.5" />
            Current Plan: {currentPlanName}
            {currentSubscription?.status && (
              <span className="ml-1.5 text-xs opacity-75">
                ({currentSubscription.status})
              </span>
            )}
          </Badge>
        </motion.div>
      )}

      {plans.length > 0 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant={interval === 'month' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInterval('month')}
          >
            Monthly
          </Button>
          <Button
            variant={interval === 'year' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInterval('year')}
          >
            Annual
            <Badge variant="success" className="ml-1.5 text-[10px] px-1">Save 20%</Badge>
          </Button>
        </div>
      )}

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid md:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {filteredPlans.map((plan: any) => {
          const planId = plan._id || plan.id;
          const isCurrentPlan = isSubscribed && currentPlanName === plan.name;
          const actionLoading = subscribeMutation.isPending || upgradeMutation.isPending;

          return (
            <motion.div key={planId} variants={cardVariants} className="flex">
              <Card className={cn(
                'flex flex-col w-full relative transition-shadow',
                plan.highlighted && 'ring-2 ring-primary shadow-lg scale-[1.02]',
              )}>
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge variant={plan.highlighted ? 'premium' : 'secondary'} className="text-xs px-3 py-1">
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                <CardHeader className={cn('pb-4', plan.badge && 'pt-6')}>
                  <div className="flex items-center gap-2 mb-2">
                    {plan.name === 'Free' && <Zap className="h-5 w-5 text-muted-foreground" />}
                    {plan.name === 'Basic' && <Shield className="h-5 w-5 text-blue-500" />}
                    {plan.name === 'Pro' && <Crown className="h-5 w-5 text-yellow-500" />}
                    {plan.name === 'Enterprise' && <Infinity className="h-5 w-5 text-purple-500" />}
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="mt-3">
                    <span className="text-3xl font-bold">
                      {plan.price === 0 ? 'Free' : `$${plan.price}`}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-muted-foreground text-sm ml-1">
                        /{plan.interval === 'year' ? 'yr' : 'mo'}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-2">
                    {plan.features.map((feature: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="pt-2">
                  {isCurrentPlan ? (
                    <div className="w-full space-y-2">
                      <Button variant="outline" className="w-full" disabled>
                        <Crown className="h-4 w-4 mr-2" />
                        Current Plan
                      </Button>
                      {currentSubscription?.cancelAtPeriodEnd === false && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-destructive hover:text-destructive"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate()}
                        >
                          {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Subscription'}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Button
                      variant={plan.highlighted ? 'default' : 'outline'}
                      className="w-full gap-2"
                      disabled={actionLoading}
                      onClick={() => handlePlanAction(plan)}
                    >
                      {actionLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          {isSubscribed ? 'Upgrade' : plan.price === 0 ? 'Get Started' : 'Subscribe'}
                          {plan.price > 0 && !isSubscribed && <Sparkles className="h-4 w-4" />}
                        </>
                      )}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Feature Comparison</CardTitle>
            <CardDescription>Compare what each plan offers</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 pr-4 font-medium">Feature</th>
                  {filteredPlans.map((plan: any) => (
                    <th key={plan.id || plan._id} className="text-center py-3 px-3 font-medium">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_NAMES.map((feature) => (
                  <tr key={feature} className="border-b last:border-0">
                    <td className="py-2.5 pr-4 text-muted-foreground">{feature}</td>
                    {filteredPlans.map((plan: any) => {
                      const hasFeature = plan.features.some(
                        (f: string) => f.toLowerCase().includes(feature.toLowerCase()) || feature.toLowerCase().includes(f.toLowerCase()),
                      );
                      return (
                        <td key={plan.id || plan._id} className="text-center py-2.5 px-3">
                          {hasFeature ? (
                            <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
