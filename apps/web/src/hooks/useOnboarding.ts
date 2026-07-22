'use client';

import { useState, useEffect, useCallback } from 'react';
import { onboardingApi } from '@/lib/api';
import { useAppSelector } from './useAppSelector';

const TOTAL_STEPS = 5;

export function useOnboarding() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setLoading(false);
      return;
    }

    onboardingApi
      .getStatus()
      .then((res) => {
        const data = res.data.data || res.data;
        if (!data.complete) {
          setIsOnboarding(true);
          setCurrentStep(data.step ?? 0);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated, user]);

  const nextStep = useCallback(async () => {
    const next = Math.min(currentStep + 1, TOTAL_STEPS - 1);
    setCurrentStep(next);
    try {
      await onboardingApi.updateStep(next);
    } catch {}
  }, [currentStep]);

  const prevStep = useCallback(async () => {
    const prev = Math.max(currentStep - 1, 0);
    setCurrentStep(prev);
    try {
      await onboardingApi.updateStep(prev);
    } catch {}
  }, [currentStep]);

  const complete = useCallback(async () => {
    try {
      await onboardingApi.complete();
    } catch {}
    setIsOnboarding(false);
  }, []);

  const skip = useCallback(async () => {
    try {
      await onboardingApi.skip();
    } catch {}
    setIsOnboarding(false);
  }, []);

  return {
    isOnboarding,
    currentStep,
    totalSteps: TOTAL_STEPS,
    loading,
    nextStep,
    prevStep,
    complete,
    skip,
  };
}
