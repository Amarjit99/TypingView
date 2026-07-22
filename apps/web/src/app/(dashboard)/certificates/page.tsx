'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { api, subscriptionApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { formatDate } from '@/lib/utils';
const CertificateLevel = {
  BRONZE: 'BRONZE',
  SILVER: 'SILVER',
  GOLD: 'GOLD',
  PLATINUM: 'PLATINUM',
  DIAMOND: 'DIAMOND',
};
interface Certificate {
  id: string;
  level: string;
  wpm: number;
  accuracy: number;
  issuedAt: string;
  verificationCode: string;
  pdfUrl?: string;
  imageUrl?: string;
  isRevoked?: boolean;
  title?: string;
  description?: string;
  metadata?: any;
}
import {
  Award, Download, Eye, Shield, ChevronRight,
  Medal, Lock, Unlock, BookOpen, Target, Zap, Clock,
  Sparkles,
} from 'lucide-react';

const LEVEL_CONFIG: Record<string, {
  label: string;
  icon: any;
  color: string;
  gradient: string;
  bgLight: string;
  borderColor: string;
  requirements: { wpm: number; accuracy: number; lessons: number };
}> = {
  [CertificateLevel.BRONZE]: {
    label: 'Bronze',
    icon: Shield,
    color: 'text-amber-700',
    gradient: 'from-amber-600 to-amber-800',
    bgLight: 'bg-amber-500/10',
    borderColor: 'border-amber-600/30',
    requirements: { wpm: 30, accuracy: 80, lessons: 10 },
  },
  [CertificateLevel.SILVER]: {
    label: 'Silver',
    icon: Shield,
    color: 'text-slate-400',
    gradient: 'from-slate-300 to-slate-500',
    bgLight: 'bg-slate-400/10',
    borderColor: 'border-slate-400/30',
    requirements: { wpm: 50, accuracy: 85, lessons: 25 },
  },
  [CertificateLevel.GOLD]: {
    label: 'Gold',
    icon: Award,
    color: 'text-yellow-500',
    gradient: 'from-yellow-400 to-yellow-600',
    bgLight: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/30',
    requirements: { wpm: 70, accuracy: 90, lessons: 50 },
  },
  [CertificateLevel.PLATINUM]: {
    label: 'Platinum',
    icon: Medal,
    color: 'text-cyan-400',
    gradient: 'from-cyan-400 to-blue-600',
    bgLight: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    requirements: { wpm: 90, accuracy: 93, lessons: 100 },
  },
  [CertificateLevel.DIAMOND]: {
    label: 'Diamond',
    icon: Sparkles,
    color: 'text-purple-400',
    gradient: 'from-purple-400 via-pink-500 to-rose-500',
    bgLight: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    requirements: { wpm: 110, accuracy: 96, lessons: 200 },
  },
};

const CERTIFICATE_LEVEL_ORDER: string[] = [
  CertificateLevel.BRONZE,
  CertificateLevel.SILVER,
  CertificateLevel.GOLD,
  CertificateLevel.PLATINUM,
  CertificateLevel.DIAMOND,
];

function CertificateSkeleton() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Skeleton className="h-8 w-64 mb-1" />
      <Skeleton className="h-4 w-96 mb-6" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

function CertificateCard({ certificate }: { certificate: Certificate }) {
  const level = LEVEL_CONFIG[certificate.level];
  const LevelIcon = level.icon;
  const isRevoked = certificate.isRevoked;

  return (
    <motion.div variants={itemVariants}>
      <Card className={`relative overflow-hidden h-full ${isRevoked ? 'opacity-60' : ''}`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${level.gradient} opacity-5`} />
        <div className={`absolute top-0 right-0 w-32 h-32 -translate-y-1/2 translate-x-1/2 rounded-full ${level.bgLight}`} />
        <CardContent className="relative p-5 flex flex-col h-full">
          <div className="flex items-start justify-between mb-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${level.bgLight} ${level.borderColor} border`}>
              <LevelIcon className={`h-6 w-6 ${level.color}`} />
            </div>
            <Badge variant="outline" className={`${level.color} ${level.borderColor} text-[10px]`}>
              {level.label}
            </Badge>
          </div>

          <div className="flex-1">
            <h3 className="font-semibold text-base mb-1">{certificate.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-3 mb-3">{certificate.description}</p>

            {certificate.metadata && (
              <div className="space-y-1.5 mb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Avg WPM</span>
                  <span className="font-medium">{Math.round(certificate.metadata.averageWpm)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Accuracy</span>
                  <span className="font-medium">{certificate.metadata.averageAccuracy.toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Lessons</span>
                  <span className="font-medium">{certificate.metadata.totalLessons}</span>
                </div>
              </div>
            )}

            {certificate.metadata?.milestones && certificate.metadata.milestones.length > 0 && (
              <div className="space-y-1 mb-3">
                {certificate.metadata.milestones.slice(0, 2).map((m: any, i: number) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <ChevronRight className="h-3 w-3 shrink-0" />
                    <span className="truncate">{m}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/50 mt-auto">
            <span className="text-[10px] text-muted-foreground">
              Issued {formatDate(certificate.issuedAt)}
            </span>
            <div className="flex gap-1">
              {certificate.pdfUrl && (
                <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" asChild>
                  <a href={certificate.pdfUrl} target="_blank" rel="noopener noreferrer">
                    <Download className="h-3 w-3" />
                    PDF
                  </a>
                </Button>
              )}
              {certificate.imageUrl && (
                <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" asChild>
                  <a href={certificate.imageUrl} target="_blank" rel="noopener noreferrer">
                    <Eye className="h-3 w-3" />
                    View
                  </a>
                </Button>
              )}
            </div>
          </div>

          {isRevoked && (
            <div className="absolute top-2 left-2">
              <Badge variant="destructive" className="text-[10px]">Revoked</Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function EligibilityCard({ level }: { level: string }) {
  const config = LEVEL_CONFIG[level];
  const LevelIcon = config.icon;

  return (
    <div className={`rounded-lg border ${config.borderColor} ${config.bgLight} p-4`}>
      <div className="flex items-center gap-3 mb-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${config.bgLight}`}>
          <LevelIcon className={`h-5 w-5 ${config.color}`} />
        </div>
        <div>
          <p className={`text-sm font-semibold ${config.color}`}>{config.label}</p>
          <p className="text-[10px] text-muted-foreground">
            {config.requirements.wpm}+ WPM &middot; {config.requirements.accuracy}%+ Acc &middot; {config.requirements.lessons} Lessons
          </p>
        </div>
      </div>
      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">WPM ({config.requirements.wpm})</span>
            <span className="font-medium">{config.requirements.wpm}</span>
          </div>
          <Progress value={100} className="h-1.5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Accuracy ({config.requirements.accuracy}%)</span>
            <span className="font-medium">{config.requirements.accuracy}%</span>
          </div>
          <Progress value={100} className="h-1.5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Lessons ({config.requirements.lessons})</span>
            <span className="font-medium">{config.requirements.lessons}</span>
          </div>
          <Progress value={100} className="h-1.5" />
        </div>
      </div>
    </div>
  );
}

export default function CertificatesPage() {
  const { user } = useAppSelector((state) => state.auth);

  const { data: certificatesData, isLoading: certsLoading } = useQuery({
    queryKey: ['my-certificates'],
    queryFn: () => api.get('/certificates'),
  });

  const { data: subscriptionData } = useQuery({
    queryKey: ['current-subscription'],
    queryFn: () => subscriptionApi.getCurrent(),
  });

  const certificates: Certificate[] = certificatesData?.data?.data || [];
  const subscription = subscriptionData?.data?.data;

  const earnedLevels = new Set(certificates.map((c) => c.level));

  if (certsLoading) return <CertificateSkeleton />;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 max-w-6xl mx-auto"
    >
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Certificates</h1>
          <p className="text-muted-foreground">
            Earn certificates by reaching typing milestones. Each level unlocks new recognition and rewards.
          </p>
        </div>
        <Badge variant="premium" className="text-sm px-4 py-1.5 shrink-0">
          <Award className="h-3.5 w-3.5 mr-1.5" />
          {certificates.length} / {CERTIFICATE_LEVEL_ORDER.length} earned
        </Badge>
      </motion.div>

      <motion.div variants={itemVariants}>
        {certificates.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Award className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold mb-1">No Certificates Yet</h3>
              <p className="text-sm text-muted-foreground max-w-md mb-6">
                Complete typing lessons and improve your speed & accuracy to earn certificates.
                Start with the Bronze level by reaching 30 WPM with 80% accuracy.
              </p>
              <Button asChild size="sm" className="gap-1.5">
                <a href="/practice">
                  <Target className="h-3.5 w-3.5" />
                  Start Practicing
                </a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificates.map((cert) => (
              <CertificateCard key={cert.id} certificate={cert} />
            ))}
          </div>
        )}
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-sm">Certificate Eligibility</CardTitle>
                <CardDescription className="text-xs">
                  Requirements for each certificate level
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {CERTIFICATE_LEVEL_ORDER.map((level) => {
                const config = LEVEL_CONFIG[level];
                const isEarned = earnedLevels.has(level);
                const LevelIcon = config.icon;

                return (
                  <div
                    key={level}
                    className={`relative rounded-lg border p-4 transition-colors ${
                      isEarned
                        ? `${config.borderColor} ${config.bgLight}`
                        : 'border-border/50'
                    }`}
                  >
                    {isEarned && (
                      <div className="absolute top-2 right-2">
                        <Badge variant="success" className="text-[10px]">Earned</Badge>
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        isEarned ? config.bgLight : 'bg-muted'
                      }`}>
                        {isEarned ? (
                          <LevelIcon className={`h-4 w-4 ${config.color}`} />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className={`text-sm font-semibold ${isEarned ? config.color : 'text-muted-foreground'}`}>
                          {config.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {config.requirements.wpm} WPM &middot; {config.requirements.accuracy}% Acc
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground">WPM</span>
                        <span className="font-medium">{config.requirements.wpm}</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground">Accuracy</span>
                        <span className="font-medium">{config.requirements.accuracy}%</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted-foreground">Lessons</span>
                        <span className="font-medium">{config.requirements.lessons}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
