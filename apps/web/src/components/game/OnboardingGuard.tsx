'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { OnboardingFlow } from './OnboardingFlow';
import { useOnboarding } from '@/hooks/useOnboarding';

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { isOnboarding, currentStep, totalSteps, loading, nextStep, complete, skip } = useOnboarding();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gd-background">
        <div className="w-8 h-8 border-2 border-gd-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {isOnboarding && (
          <OnboardingFlow
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onComplete={complete}
            onSkip={skip}
          />
        )}
      </AnimatePresence>
      <motion.div
        animate={isOnboarding ? { opacity: 0, scale: 0.98, filter: 'blur(4px)' } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        className="min-h-screen"
      >
        {children}
      </motion.div>
    </>
  );
}
