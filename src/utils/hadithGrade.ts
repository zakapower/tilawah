import type { HadithGradeBucket, HadithGradeEntry, Lang } from '../data/types'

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

const LABELS: Record<HadithGradeBucket, { ru: string; en: string }> = {
  sahih: { ru: 'Сахих', en: 'Sahih' },
  hasan: { ru: 'Хасан', en: 'Hasan' },
  daif: { ru: 'Даиф', en: 'Da‘if' },
  mawdu: { ru: 'Мауду', en: 'Mawdu‘' },
}

export function hadithGradeLabel(grade: HadithGradeBucket, lang: Lang): string {
  return LABELS[grade][lang]
}

const SCHOLAR_NAMES_RU: Array<[RegExp, string]> = [
  [/albani/i, 'Аль-Альбани'],
  [/muhyi|abdul\s*hamid/i, 'Мухаммад Мухйиддин Абдуль-Хамид'],
  [/arnaut|arna'ut/i, 'Шуайб аль-Арнаут'],
  [/zubair\s*ali\s*zai/i, 'Зубайр Али Заи'],
  [/bashar|maarouf|ma'ruf/i, 'Башар Аввад Мааруф'],
  [/abu\s*ghuddah/i, 'Абу Гудда'],
  [/shakir/i, 'Ахмад Мухаммад Шакир'],
  [/hilali/i, 'Салим аль-Хиляли'],
]

const AR_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g

function extractTirmidhiVerdict(
  arabicText: string | undefined,
  lang: Lang,
): HadithGradeEntry | undefined {
  if (!arabicText) return undefined
  const plain = arabicText.replace(AR_DIACRITICS_RE, '')
  const idx = plain.indexOf('قال أبو عيسى')
  if (idx === -1) return undefined

  // Look only at the clause right after "قال أبو عيسى" up to the next period/separator.
  const tail = plain.slice(idx + 'قال أبو عيسى'.length, idx + 220)
  const clause = tail.split(/[.؟!\n\u200f]/)[0] ?? ''
  if (!/حديث/.test(clause)) return undefined

  const patterns: Array<{
    re: RegExp
    ru: string
    en: string
    bucket?: HadithGradeBucket
  }> = [
    { re: /حديث\s+حسن\s+صحيح\s+غريب/, ru: 'Хасан Сахих Гариб', en: 'Hasan Sahih Gharib', bucket: 'sahih' },
    { re: /حديث\s+حسن\s+صحيح/, ru: 'Хасан Сахих', en: 'Hasan Sahih', bucket: 'sahih' },
    { re: /حديث\s+صحيح\s+غريب/, ru: 'Сахих Гариб', en: 'Sahih Gharib', bucket: 'sahih' },
    { re: /حديث\s+صحيح/, ru: 'Сахих', en: 'Sahih', bucket: 'sahih' },
    { re: /حديث\s+حسن\s+غريب/, ru: 'Хасан Гариб', en: 'Hasan Gharib', bucket: 'hasan' },
    { re: /حديث\s+حسن/, ru: 'Хасан', en: 'Hasan', bucket: 'hasan' },
    { re: /حديث\s+منكر/, ru: 'Мункар (Даиф)', en: 'Munkar (Da‘if)', bucket: 'daif' },
    { re: /حديث\s+ضعيف/, ru: 'Даиф', en: 'Da‘if', bucket: 'daif' },
    { re: /حديث\s+غريب/, ru: 'Гариб', en: 'Gharib' },
  ]

  for (const p of patterns) {
    if (p.re.test(clause)) {
      return {
        scholar: lang === 'ru' ? 'Имам ат-Тирмизи' : 'Imam at-Tirmidhi',
        gradeText: lang === 'ru' ? p.ru : p.en,
        bucket: p.bucket,
      }
    }
  }
  return undefined
}

function localizeScholarName(name: string, lang: Lang): string {
  const trimmed = name.trim()
  if (lang !== 'ru') return trimmed
  for (const [re, ru] of SCHOLAR_NAMES_RU) {
    if (re.test(trimmed)) return ru
  }
  return trimmed
}

const GRADE_PHRASES_RU: Array<[RegExp, string]> = [
  [/\bhasan\s+sahih\s+gharib\b/i, 'Хасан Сахих Гариб'],
  [/\bhasan\s+sahih\b/i, 'Хасан Сахих'],
  [/\bsahih\s+lighairihi\b/i, 'Сахих ли-гайрихи'],
  [/\bhasan\s+lighairihi\b/i, 'Хасан ли-гайрихи'],
  [/\bbukhari\s+and\s+muslim\b|\bagreed\s+upon\b/i, 'Сахих (Бухари и Муслим)'],
  [/\bsahih\s+bukhari\b/i, 'Сахих (Бухари)'],
  [/\bsahih\s+muslim\b/i, 'Сахих (Муслим)'],
  [/\bisnaad\s+sahih\b|\bsahih\s+isnaad\b/i, 'Достоверный иснад'],
  [/\bisnaad\s+hasan\b|\bhasan\s+isnaad\b/i, 'Хороший иснад'],
  [/\bisnaad\s+da['`’]?if\b|\bda['`’]?if\s+isnaad\b/i, 'Слабый иснад'],
  [/\bda['`’]?if\s+jiddan\b|\bvery\s+weak\b/i, 'Очень слабый (Даиф)'],
  [/\b(mawdu|maudu|mawdoo|fabricated|forged)\b/i, 'Мауду'],
  [/\bmunkar\b/i, 'Мункар (Даиф)'],
  [/\bshadh\b/i, 'Шазз (Даиф)'],
  [/\bhasan\s+gharib\b/i, 'Хасан Гариб'],
  [/\bsahih\s+gharib\b/i, 'Сахих Гариб'],
  [/\bgharib\b/i, 'Гариб'],
]

function localizeGradeValue(
  raw: string,
  bucket: HadithGradeBucket | undefined,
  lang: Lang,
): string {
  const trimmed = raw.trim()
  if (lang !== 'ru') return trimmed
  for (const [re, ru] of GRADE_PHRASES_RU) {
    if (re.test(trimmed)) return ru
  }
  return bucket ? LABELS[bucket].ru : trimmed
}

export type ResolvedHadithGrade = {
  grade: HadithGradeBucket
  entries?: HadithGradeEntry[]
  note?: string
}

export function resolveHadithGradeInfo(
  bookId: string,
  grades?: RawHadithGrade[],
  lang: Lang = 'en',
  arabicText?: string,
): ResolvedHadithGrade | undefined {
  if (bookId === 'bukhari') {
    return {
      grade: 'sahih',
      note:
        lang === 'ru'
          ? '«Сахих аль-Бухари» — один из двух наиболее достоверных сборников (Сахихайн). Все хадисы в нём приняты учёными как достоверные.'
          : 'Sahih al-Bukhari is one of the two most authentic collections (Sahihayn), accepted as authentic by scholarly consensus.',
    }
  }
  if (bookId === 'muslim') {
    return {
      grade: 'sahih',
      note:
        lang === 'ru'
          ? '«Сахих Муслим» — один из двух наиболее достоверных сборников (Сахихайн). Все хадисы в нём приняты учёными как достоверные.'
          : 'Sahih Muslim is one of the two most authentic collections (Sahihayn), accepted as authentic by scholarly consensus.',
    }
  }

  const tirmidhiOwn =
    bookId === 'tirmidhi' ? extractTirmidhiVerdict(arabicText, lang) : undefined

  const valid = (grades ?? []).filter((g) => g.grade && g.grade.trim())
  const albani = valid.find((g) => g.name && /albani/i.test(g.name))
  const chosen = albani ?? valid[0]
  const grade =
    (chosen?.grade ? classifyGradeText(chosen.grade) : undefined) ??
    tirmidhiOwn?.bucket
  if (!grade) return undefined

  const ordered = chosen ? [chosen, ...valid.filter((g) => g !== chosen)] : []
  const entries: HadithGradeEntry[] = ordered.map((g) => {
    const bucket = classifyGradeText(g.grade!)
    return {
      scholar: g.name?.trim()
        ? localizeScholarName(g.name, lang)
        : lang === 'ru'
          ? 'Учёный'
          : 'Scholar',
      gradeText: localizeGradeValue(g.grade!, bucket, lang),
      bucket,
    }
  })

  if (tirmidhiOwn) {
    entries.unshift(tirmidhiOwn)
  }

  return { grade, entries: entries.length > 0 ? entries : undefined }
}

export function resolveHadithGrade(
  bookId: string,
  grades?: RawHadithGrade[],
): HadithGradeBucket | undefined {
  return resolveHadithGradeInfo(bookId, grades)?.grade
}
