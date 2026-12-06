import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { en } from './en'
import { bn } from './bn'
import type { Language, TranslationDictionary, TranslationKey } from './types'
import { isAdminRoute, useApp } from '../../store'

const STORAGE_KEY = 'tmh_lang'
const COOKIE_NAME = 'tmh_lang'

const dictionaries: Record<Language, TranslationDictionary> = { en, bn }

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const prefix = `${name}=`
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length))
    }
  }
  return null
}

function getInitialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'bn') return stored
    const fromCookie = readCookie(COOKIE_NAME)
    if (fromCookie === 'en' || fromCookie === 'bn') return fromCookie
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return 'en'
}

function persistLanguage(lang: Language) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Ignore storage write errors
  }
  try {
    document.cookie = `${COOKIE_NAME}=${lang}; path=/; max-age=31536000; SameSite=Lax`
  } catch {
    // Ignore cookie errors
  }
}

function resolveKey(dict: TranslationDictionary, key: TranslationKey): string {
  const parts = key.split('.') as [keyof TranslationDictionary, string]
  const section = dict[parts[0]] as Record<string, string> | undefined
  return section?.[parts[1]] ?? key
}

function formatMessage(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    vars[token] !== undefined ? String(vars[token]) : `{${token}}`,
  )
}

export interface LanguageContextValue {
  lang: Language
  setLang: (next: Language) => void
  toggleLang: () => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { route } = useApp()
  const [lang, setLangState] = useState<Language>(getInitialLanguage)

  const setLang = useCallback((next: Language) => {
    setLangState(next)
    persistLanguage(next)
  }, [])

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'en' ? 'bn' : 'en'
      persistLanguage(next)
      return next
    })
  }, [])

  useEffect(() => {
    const adminView = isAdminRoute(route)
    const applyBanglaFont = lang === 'bn' && !adminView
    document.documentElement.lang = applyBanglaFont ? 'bn' : 'en'
    document.body.classList.toggle('font-bangla', applyBanglaFont)
  }, [lang, route])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const template = resolveKey(dictionaries[lang], key) || resolveKey(en, key)
      return formatMessage(template, vars)
    },
    [lang],
  )

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useTranslation must be used within LanguageProvider')
  return ctx
}
