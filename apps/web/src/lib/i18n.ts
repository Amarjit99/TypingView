'use client';

import { useState, useCallback, useEffect } from 'react';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { ja } from './locales/ja';
import { zh } from './locales/zh';
import { hi } from './locales/hi';

export type Locale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'zh' | 'hi';

type TranslationValue = string | Record<string, unknown>;

interface TranslationMap {
  common: Record<string, string>;
  auth: Record<string, string>;
  training: Record<string, string>;
  adventures: Record<string, string>;
  stories: Record<string, string>;
  arena: Record<string, string>;
  ai: Record<string, string>;
  trophies: Record<string, string>;
  settings: Record<string, string>;
  admin: Record<string, string>;
  rewards: Record<string, string>;
  shop: Record<string, string>;
  guild: Record<string, string>;
  errors: Record<string, string>;
  [key: string]: Record<string, string>;
}

type DeepTranslation = Record<string, TranslationValue>;

const translations: Record<Locale, DeepTranslation> = { en, es, fr, de, ja, zh, hi };

const STORAGE_KEY = 'typequest-locale';

export function getSavedLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const saved = localStorage.getItem(STORAGE_KEY);
  const validLocales: Locale[] = ['en', 'es', 'fr', 'de', 'ja', 'zh', 'hi'];
  if (validLocales.includes(saved as Locale)) return saved as Locale;
  const browser = navigator.language?.split('-')[0];
  if (validLocales.includes(browser as Locale)) return browser as Locale;
  return 'en';
}

export function setLocale(locale: Locale): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, locale);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('locale-changed', { detail: locale }));
  }
}

export function getCurrentLocale(): Locale {
  return getSavedLocale();
}

function resolveKey(obj: DeepTranslation, key: string): string {
  const parts = key.split('.');
  let current: TranslationValue = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return key;
    }
    current = (current as Record<string, TranslationValue>)[part];
  }
  if (typeof current === 'string') return current;
  return key;
}

export function createTranslator(locale: Locale) {
  const dict = translations[locale] || translations.en;
  return (key: string, params?: Record<string, string | number>): string => {
    let value = resolveKey(dict, key);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(`{${k}}`, String(v));
      }
    }
    return value;
  };
}

let currentLocale = getSavedLocale();
let currentT = createTranslator(currentLocale);

export function t(key: string, params?: Record<string, string | number>): string {
  return currentT(key, params);
}

export function useTranslation() {
  const [locale, setLocaleState] = useState<Locale>(getSavedLocale);

  useEffect(() => {
    const handler = (e: Event) => {
      const newLocale = (e as CustomEvent<Locale>).detail;
      setLocaleState(newLocale);
    };
    window.addEventListener('locale-changed', handler);
    return () => window.removeEventListener('locale-changed', handler);
  }, []);

  const changeLocale = useCallback((newLocale: Locale) => {
    currentLocale = newLocale;
    currentT = createTranslator(newLocale);
    setLocale(newLocale);
  }, []);

  const translate = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return createTranslator(locale)(key, params);
    },
    [locale],
  );

  return { t: translate, locale, setLocale: changeLocale };
}
