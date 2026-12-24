export type QuranTranslationOption = {
  id: string
  lang: 'ru' | 'en'
  labelRu: string
  labelEn: string
}

export const QURAN_TRANSLATIONS: readonly QuranTranslationOption[] = [
  {
    id: 'eng-ummmuhammad',
    lang: 'en',
    labelRu: 'Sahih International (EN)',
    labelEn: 'Sahih International (EN)',
  },
  {
    id: 'eng-mustafakhattaba',
    lang: 'en',
    labelRu: 'The Clear Quran (EN)',
    labelEn: 'The Clear Quran (EN)',
  },
  {
    id: 'eng-abdelhaleem',
    lang: 'en',
    labelRu: 'Abdel Haleem (EN)',
    labelEn: 'Abdel Haleem (EN)',
  },
  {
    id: 'rus-elmirkuliev',
    lang: 'ru',
    labelRu: 'Эльмир Кулиев (RU)',
    labelEn: 'Elmir Kuliev (RU)',
  },
  {
    id: 'rus-abuadel',
    lang: 'ru',
    labelRu: 'Абу Адель (RU)',
    labelEn: 'Abu Adel (RU)',
  },
  {
    id: 'rus-ignatyyulianovi',
    lang: 'ru',
    labelRu: 'И. Ю. Крачковский (RU)',
    labelEn: 'I. Krachkovsky (RU)',
  },
] as const

export const DEFAULT_QURAN_TRANSLATION = 'eng-ummmuhammad'

export function isValidQuranTranslation(id: string): boolean {
  return QURAN_TRANSLATIONS.some((t) => t.id === id)
}
