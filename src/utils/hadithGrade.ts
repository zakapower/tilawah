import type { HadithGradeBucket, Lang } from '../data/types'

export type RawHadithGrade = {
  name?: string
  grade?: string
}

const MAWDU_RE = /\b(mawdu|maudu|mawdoo|fabricated|forged|batil)\b|موضوع/i
const SAHIH_RE = /\bsahih\b|صحيح/i
const HASAN_RE = /\bhasan\b|حسن/i
const DAIF_RE = /\b(da['`’]?if|daeef|weak|munkar|shadh|matruk)\b|ضعيف/i

export function classifyGradeText(raw: string): HadithGradeBucket | undefined {
  const s = raw.trim()
  if (!s) return undefined
  if (MAWDU_RE.test(s)) return 'mawdu'
  if (SAHIH_RE.test(s)) return 'sahih'
  if (HASAN_RE.test(s)) return 'hasan'
  if (DAIF_RE.test(s)) return 'daif'
  return undefined
}

const SCHOLAR_NAMES_RU: Array<[RegExp, string]> = [
  [/albani/i, 'Аль-Альбани'],
  [/muhyi|abdul\s*hamid/i, 'Мухаммад Мухйиддин Абдуль-Хамид'],
  [/arnaut|arna'ut/i, 'Шуайб аль-Арнаут'],
  [/zubair\s*ali\s*zai/i, 'Зубайр Али Заи'],
  [/abu\s*ghuddah/i, 'Абу Гудда'],
  [/shakir/i, 'Ахмад Мухаммад Шакир'],
  [/hilali/i, 'Салим аль-Хиляли'],
]

function localizeScholarName(name: string, lang: Lang): string {
  const trimmed = name.trim()
  if (lang !== 'ru') return trimmed
  for (const [re, ru] of SCHOLAR_NAMES_RU) {
    if (re.test(trimmed)) return ru
  }
  return trimmed
}

function localizeGradeValue(raw: string, lang: Lang): string {
  const trimmed = raw.trim()
  if (lang !== 'ru') return trimmed
  const bucket = classifyGradeText(trimmed)
  if (!bucket) return trimmed
  const ru = LABELS[bucket].ru
  return `${ru} (${trimmed})`
}

export type ResolvedHadithGrade = {
  grade: HadithGradeBucket
  detail?: string
}

export function resolveHadithGradeInfo(
  bookId: string,
  grades?: RawHadithGrade[],
  lang: Lang = 'en',
): ResolvedHadithGrade | undefined {
  if (bookId === 'bukhari' || bookId === 'muslim') return { grade: 'sahih' }
  if (!grades || grades.length === 0) return undefined

  const valid = grades.filter((g) => g.grade && g.grade.trim())
  if (valid.length === 0) return undefined

  const albani = valid.find((g) => g.name && /albani/i.test(g.name))
  const chosen = albani ?? valid[0]
  const grade = classifyGradeText(chosen.grade!)
  if (!grade) return undefined

  const ordered = [chosen, ...valid.filter((g) => g !== chosen)]
  const detail = ordered
    .map((g) => {
      const val = localizeGradeValue(g.grade!, lang)
      return g.name?.trim()
        ? `${localizeScholarName(g.name, lang)}: ${val}`
        : val
    })
    .join('\n')

  return { grade, detail: detail || undefined }
}

export function resolveHadithGrade(
  bookId: string,
  grades?: RawHadithGrade[],
): HadithGradeBucket | undefined {
  return resolveHadithGradeInfo(bookId, grades)?.grade
}

const LABELS: Record<HadithGradeBucket, { ru: string; en: string }> = {
  sahih: { ru: 'Сахих', en: 'Sahih' },
  hasan: { ru: 'Хасан', en: 'Hasan' },
  daif: { ru: 'Даиф', en: 'Da‘if' },
  mawdu: { ru: 'Мауду', en: 'Mawdu‘' },
}

export function hadithGradeLabel(grade: HadithGradeBucket, lang: Lang): string {
  return LABELS[grade][lang]
}
