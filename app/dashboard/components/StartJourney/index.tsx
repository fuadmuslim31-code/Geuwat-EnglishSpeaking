'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { BarChart2, BookOpen, CalendarDays, Copy, ExternalLink, Loader, Play, Target, X, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useAudio } from '@/lib/audio/useAudio'
import { useHaptic } from '@/lib/haptic/useHaptic'
import PronunciationRoadmapModal from '@/app/dashboard/components/TutorialContent/PronunciationRoadmapModal'
import { saveDashboardView } from '@/app/dashboard/dashboardView'

interface JourneyPlan {
  title: string
  motivation: string
  steps: string[]
}

const STORAGE_KEY = 'dashboard-mission-goal'
const READY_PHASES_STORAGE_KEY = 'dashboard-ready-phases'
const DASHBOARD_VIEW_EVENT = 'geuwat:dashboard-view'
const DASHBOARD_CALENDAR_PROMPT_KEY = 'dashboard-calendar-prompt'
const DASHBOARD_CALENDAR_PROMPT_EVENT = 'geuwat:dashboard-calendar-prompt'
const DEPLOYED_APP_URL = 'https://learningenglishgeuwat-ten.vercel.app'
const DAY_OPTIONS = [
  { value: 1, label: 'Senin' },
  { value: 2, label: 'Selasa' },
  { value: 3, label: 'Rabu' },
  { value: 4, label: 'Kamis' },
  { value: 5, label: 'Jumat' },
  { value: 6, label: 'Sabtu' },
  { value: 0, label: 'Minggu' },
] as const

type PronunciationMeeting = {
  meeting: number
  title: string
  path: string
}

export const PRONUNCIATION_PHASE_TWO_MEETINGS: PronunciationMeeting[] = [
  { meeting: 1, title: 'Alphabet Symbols + Spelling Exercise', path: '/skill/pronunciation/alphabet' },
  { meeting: 2, title: '/i/ vs /\u026a/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 3, title: '/e/ vs /\u00e6/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 4, title: '/\u028c/ vs /\u0251/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 5, title: '/u/ vs /\u028a/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 6, title: '/\u0254/, /\u0259/, & /\u025a/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 7, title: 'Vowel Quiz', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 8, title: '/a\u026a, e\u026a, \u0254\u026a/ vs /o\u028a, a\u028a/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 9, title: '/\u026ar/, /er/, & /\u028ar/', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 10, title: 'Diphthong Quiz', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 11, title: '/p, b/, /t, d/, /k, g/ (The Plosives)', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 12, title: '/f, v/, /\u03b8, \u00f0/, /s, z/, /h/ (Fricatives 1)', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 13, title: '/\u0283, \u0292/, /\u02a7, \u02a4/ & /m, n, \u014b/ (Deep Friction & Nasals)', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 14, title: '/l, r/, /w, y/ (Glides & Liquids)', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 15, title: 'Consonant Quiz', path: '/skill/pronunciation/phoneticSymbols' },
  { meeting: 16, title: 'Final Sound -s/-es (/s/, /z/, /\u026az/)', path: '/skill/pronunciation/final-sound-new/s/es' },
  { meeting: 17, title: 'Final sound -s/es quiz & reading text', path: '/skill/pronunciation/final-sound-new/s/es' },
  { meeting: 18, title: 'Final Sound -d/-ed (/t/, /d/, /\u026ad/)', path: '/skill/pronunciation/final-sound-new/d/ed' },
  { meeting: 19, title: 'Final sound -d/-ed quiz & reading text', path: '/skill/pronunciation/final-sound-new/d/ed' },
  { meeting: 20, title: 'American t : beginning & ending', path: '/skill/pronunciation/american-t' },
  { meeting: 21, title: 'American t : middle', path: '/skill/pronunciation/american-t' },
  { meeting: 22, title: 'American t: reading text', path: '/skill/pronunciation/american-t' },
  { meeting: 23, title: 'Linking Word: LIAISON, GEMINATION, INTRUSION', path: '/skill/pronunciation/linking-word' },
  { meeting: 24, title: 'Linking Word: ASSIMILATION', path: '/skill/pronunciation/linking-word' },
  { meeting: 25, title: 'Contraction: To Be dan Aux Verbs', path: '/skill/pronunciation/contraction' },
  { meeting: 26, title: 'Contraction: Negatif dan Informal', path: '/skill/pronunciation/contraction' },
]

const DICTIONARY_LINKS = [
  { name: 'LONGMAN', href: 'https://www.ldoceonline.com/dictionary/' },
  { name: 'CAMBRIDGE', href: 'https://dictionary.cambridge.org/' },
  { name: 'OXFORD', href: 'https://www.oxfordlearnersdictionaries.com/' },
]

const formatDateInput = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatIndonesianDate = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)

const resolveBaseUrl = () => {
  return DEPLOYED_APP_URL
}

const addDays = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function buildPronunciationCalendarPrompt(options: {
  startDate: string
  selectedDays: number[]
  startTime: string
  endTime: string
  notificationMinutes: string
  baseUrl?: string
}) {
  const {
    startDate,
    selectedDays,
    startTime,
    endTime,
    notificationMinutes,
    baseUrl = resolveBaseUrl(),
  } = options
  const start = new Date(`${startDate}T00:00:00`)
  const activeDays = selectedDays.length > 0 ? selectedDays : [start.getDay()]
  let cursor = new Date(start)

  const events = PRONUNCIATION_PHASE_TWO_MEETINGS.map((item) => {
    while (!activeDays.includes(cursor.getDay())) {
      cursor = addDays(cursor, 1)
    }

    const eventDate = new Date(cursor)
    cursor = addDays(cursor, 1)
    const link = `${baseUrl}${item.path}`

    return [
      `Meeting ${item.meeting}: ${item.title}`,
      `Judul: GEUWAT PRONUNCIATION`,
      `Waktu: ${formatIndonesianDate(eventDate)} jam ${startTime} - ${endTime}`,
      `Deskripsi: ${item.title} GEUWAT. Buka link ini untuk belajar: ${link}`,
      `Notifikasi: ${notificationMinutes} menit sebelum acara`,
    ].join('\n')
  })

  return `Tolong buatkan event Google Calendar berikut:\n\n${events.join('\n\n')}`
}

const StartJourney: React.FC = () => {
  const router = useRouter()
  const [goal, setGoal] = useState(() => {
    if (typeof window === 'undefined') return ''
    return localStorage.getItem(STORAGE_KEY) ?? ''
  })
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState<JourneyPlan | null>(null)
  const [initiating, setInitiating] = useState(false)
  const [activePhases, setActivePhases] = useState<Set<number>>(() => {
    // Load saved ready phases from localStorage
    if (typeof window === 'undefined') return new Set()
    try {
      const saved = localStorage.getItem(READY_PHASES_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return new Set(Array.isArray(parsed) ? parsed : [])
      }
    } catch {
      // Ignore parse errors
    }
    return new Set()
  })
  const [showEmptyWarning, setShowEmptyWarning] = useState(false)
  const [isPronunciationRoadmapOpen, setIsPronunciationRoadmapOpen] = useState(false)
  const [isPhaseTwoPopupOpen, setIsPhaseTwoPopupOpen] = useState(false)
  const [isReferencePopupOpen, setIsReferencePopupOpen] = useState(false)
  const [isCalendarPromptOpen, setIsCalendarPromptOpen] = useState(false)
  const [hasGeneratedCalendarPrompt, setHasGeneratedCalendarPrompt] = useState(false)
  const [calendarStartDate, setCalendarStartDate] = useState(() => formatDateInput(new Date()))
  const [selectedCalendarDays, setSelectedCalendarDays] = useState<number[]>(() => [1, 2, 3, 4, 5])
  const [calendarStartTime, setCalendarStartTime] = useState('19:30')
  const [calendarEndTime, setCalendarEndTime] = useState('20:00')
  const [calendarNotificationMinutes, setCalendarNotificationMinutes] = useState('5')
  const [hasCopiedCalendarPrompt, setHasCopiedCalendarPrompt] = useState(false)
  const { triggerHaptic } = useHaptic()
  const { triggerLoading, triggerLoadingStop } = useAudio()

  const calendarPrompt = useMemo(
    () =>
      buildPronunciationCalendarPrompt({
        startDate: calendarStartDate,
        selectedDays: selectedCalendarDays,
        startTime: calendarStartTime,
        endTime: calendarEndTime,
        notificationMinutes: calendarNotificationMinutes,
      }),
    [
      calendarEndTime,
      calendarNotificationMinutes,
      calendarStartDate,
      calendarStartTime,
      selectedCalendarDays,
    ],
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, goal)
  }, [goal])

  // Save ready phases to localStorage whenever they change
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(READY_PHASES_STORAGE_KEY, JSON.stringify(Array.from(activePhases)))
    } catch {
      // Ignore storage errors
    }
  }, [activePhases])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goal.trim()) {
      triggerHaptic('error')
      setShowEmptyWarning(true)
      return
    }

    setShowEmptyWarning(false)
    setLoading(true)
    setPlan(null)
    
    // Mock data for different goals
    const mockPlans: Record<string, JourneyPlan> = {
      'english': {
        title: "Mission: English Mastery Protocol",
        motivation: "Every word learned is a step toward global connection.",
        steps: [
          "Master 100 essential vocabulary words with daily practice",
          "Complete 20 grammar lessons focusing on sentence structure",
          "Practice speaking with 30 conversation exercises"
        ]
      },
      'react': {
        title: "Mission: React Dominance Initiative",
        motivation: "Code is the language of the future - speak it fluently.",
        steps: [
          "Build 5 interactive components from scratch",
          "Master state management with hooks and context",
          "Create a full-stack application with deployment"
        ]
      },
      'default': {
        title: "Mission: Personal Growth Protocol",
        motivation: "Excellence is not a destination, but a continuous journey.",
        steps: [
          "Define clear, measurable objectives for success",
          "Create a structured daily action plan",
          "Track progress and adjust strategy weekly"
        ]
      }
    }

    // Simple keyword matching to determine the best mock plan
    const lowerGoal = goal.toLowerCase()
    let selectedPlan = mockPlans.default

    if (lowerGoal.includes('english') || lowerGoal.includes('language') || lowerGoal.includes('speaking')) {
      selectedPlan = mockPlans.english
    } else if (lowerGoal.includes('react') || lowerGoal.includes('code') || lowerGoal.includes('programming')) {
      selectedPlan = mockPlans.react
    }

    selectedPlan = {
      ...selectedPlan,
      title: goal.trim(),
      motivation: 'Klik READY pada setiap phase untuk mengunci misi dan memulai perjalananmu.',
    }

    setPlan(selectedPlan)
    setLoading(false)
    triggerHaptic('tap')
  }

  const handleInitiate = async () => {
    setInitiating(true)
    triggerHaptic('tap')
    // Navigate to skills page
    localStorage.removeItem('lastSkillPath')
    router.push('/skill')
  }

  const handlePhaseClick = (phaseIndex: number) => {
    setActivePhases(prev => {
      const newSet = new Set(prev)
      if (newSet.has(phaseIndex)) {
        newSet.delete(phaseIndex)
      } else {
        newSet.add(phaseIndex)
      }
      return newSet
    })
  }

  const closePhaseTwoPopups = () => {
    setIsPhaseTwoPopupOpen(false)
    setIsReferencePopupOpen(false)
    setIsCalendarPromptOpen(false)
  }

  const handleOpenFoundationRoadmap = () => {
    closePhaseTwoPopups()
    setIsPronunciationRoadmapOpen(true)
  }

  const handleOpenViewProgress = () => {
    saveDashboardView('progress')
    closePhaseTwoPopups()
    window.dispatchEvent(
      new CustomEvent(DASHBOARD_VIEW_EVENT, {
        detail: { viewId: 'progress' },
      }),
    )
  }

  const openCalendarPromptPopup = () => {
    closePhaseTwoPopups()
    setIsCalendarPromptOpen(true)
  }

  const saveCalendarPromptPayload = (payload: {
    startDate: string
    selectedDays: number[]
    startTime: string
    endTime: string
    notificationMinutes: string
  }) => {
    try {
      window.localStorage.setItem(DASHBOARD_CALENDAR_PROMPT_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage errors.
    }
  }

  const dispatchCalendarPromptToProgress = () => {
    const payload = {
      startDate: calendarStartDate,
      selectedDays: selectedCalendarDays,
      startTime: calendarStartTime,
      endTime: calendarEndTime,
      notificationMinutes: calendarNotificationMinutes,
    }

    saveCalendarPromptPayload(payload)
    setHasGeneratedCalendarPrompt(true)

    window.dispatchEvent(
      new CustomEvent(DASHBOARD_CALENDAR_PROMPT_EVENT, {
        detail: payload,
      }),
    )
  }

  const toggleCalendarDay = (day: number) => {
    setSelectedCalendarDays((prev) => {
      if (prev.includes(day)) return prev.filter((item) => item !== day)
      return [...prev, day].sort((a, b) => a - b)
    })
  }

  const handleCopyCalendarPrompt = async () => {
    try {
      await navigator.clipboard.writeText(calendarPrompt)
      setHasCopiedCalendarPrompt(true)
      triggerHaptic('success')
      window.setTimeout(() => setHasCopiedCalendarPrompt(false), 1400)
    } catch {
      triggerHaptic('error')
    }
  }

  return (
    <div className="start-journey max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-wider">
          INITIATE <span className="text-cyan-300">PROTOCOL</span>
        </h2>
        <p className="text-white font-mono text-xs sm:text-sm">Jangan biarkan bahasa membatasi langkahmu. Tuliskan mimpi besar yang sedang kamu perjuangkan di sini.</p>
      </header>

      <form
        onSubmit={handleGenerate}
        className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-white p-4 shadow-[0_16px_40px_rgba(15,23,42,0.06)] sm:p-6 md:p-8 group"
        data-tour="dashboard-mission-form"
        style={{ backgroundColor: '#ffffff', backgroundImage: 'none' }}
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-300 to-transparent opacity-50 group-hover:opacity-100 transition-opacity" />
        
        <div className="space-y-4">
          <label
            htmlFor="mission-objective"
            className="block text-[11px] sm:text-sm font-medium text-cyan-200 uppercase tracking-widest font-display"
          >
            Mission Objective
          </label>
          <div className={`flex gap-4 flex-col sm:flex-row relative ${showEmptyWarning ? 'animate-shake' : ''}`}>
            <input
              id="mission-objective"
              name="missionObjective"
              type="text"
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value)
                if (showEmptyWarning && e.target.value.trim()) {
                  setShowEmptyWarning(false)
                }
              }}
              placeholder="Aku ingin lolos beasiswa luar negeri, Bekerja di perusahaan global..."
              data-tour="dashboard-mission-input"
              className="flex-1 bg-white border border-cyan-500/20 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-300 focus:shadow-[0_0_15px_rgba(34,211,238,0.22)] transition-all text-sm sm:text-base"
            />
            <button
              type="submit"
              disabled={loading}
              data-tour="dashboard-mission-enter"
              className="bg-white hover:bg-slate-100 disabled:bg-white disabled:cursor-not-allowed text-cyan-600 disabled:text-cyan-600 px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg font-display font-bold flex items-center justify-center gap-2 transition-all hover:shadow-[0_0_20px_rgba(255,255,255,0.28)] text-sm sm:text-base border border-cyan-500/20"
            >
              {loading ? <Loader className="animate-spin w-4 h-4 sm:w-5 sm:h-5" /> : <span>ENTER</span>}
            </button>
            {showEmptyWarning && (
              <div className="absolute right-0 top-full mt-2 max-w-[160px] rounded-md border border-rose-200 bg-rose-50 px-1.5 py-1 text-[9px] text-rose-600 font-mono shadow-[0_0_10px_rgba(74,14,23,0.2)] animate-fade-in" aria-live="assertive">
                <span className="block animate-pulse tracking-wide">Tuliskan dulu mimpimu!</span>
              </div>
            )}
          </div>
        </div>
      </form>

      <PronunciationRoadmapModal
        isOpen={isPronunciationRoadmapOpen}
        onClose={() => setIsPronunciationRoadmapOpen(false)}
      />

      {isPhaseTwoPopupOpen && (
        <div
          className="fixed inset-0 z-[190] flex items-start sm:items-center justify-center bg-white/70 p-3 pt-12 sm:pt-3 backdrop-blur-sm overflow-y-auto"
          onClick={closePhaseTwoPopups}
          role="dialog"
          aria-modal="true"
          aria-label="Latihan Terarah"
        >
          <div
            className="w-full max-w-3xl max-h-[calc(100vh-6rem)] sm:max-h-none rounded-2xl border border-cyan-500/20 bg-white p-4 shadow-[0_0_34px_rgba(34,211,238,0.24)] sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300">
                  Phase 2
                </p>
                <h3 className="mt-1 text-xl font-display font-bold text-white sm:text-2xl">
                  Latihan Terarah
                </h3>
                <p className="mt-1 text-xs text-white sm:text-sm">
                  Pilih alat bantu untuk menyusun sesi pronunciation berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={closePhaseTwoPopups}
                data-tour="dashboard-phase-2-close-popup"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10 hover:text-white"
                aria-label="Close Latihan Terarah"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleOpenFoundationRoadmap}
                data-tour="dashboard-phase-2-roadmap-strategis"
                className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-4 text-left transition hover:border-cyan-300/60 hover:bg-cyan-500/15"
              >
                <Target className="mb-3 h-5 w-5 text-cyan-200" />
                <div className="font-display text-[10px] font-bold text-white leading-tight">Roadmap Strategis</div>
                <div className="mt-1 text-[9px] text-white leading-snug">Pahami Fondasi yang perlu dipelajari</div>
              </button>

              <button
                type="button"
                onClick={handleOpenViewProgress}
                data-tour="dashboard-phase-2-status-pencapaian"
                className="rounded-xl border border-purple-500/25 bg-purple-500/10 p-4 text-left transition hover:border-purple-300/60 hover:bg-purple-500/15"
              >
                <BarChart2 className="mb-3 h-5 w-5 text-purple-200" />
                <div className="font-display text-[10px] font-bold text-white leading-tight">Status &amp; Pencapaian</div>
                <div className="mt-1 text-[9px] text-white leading-snug">Pahami View Progress</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsReferencePopupOpen(true)
                  setIsCalendarPromptOpen(false)
                }}
                data-tour="dashboard-phase-2-referensi"
                className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-left transition hover:border-emerald-300/60 hover:bg-emerald-500/15"
              >
                <BookOpen className="mb-3 h-5 w-5 text-emerald-200" />
                <div className="font-display text-[10px] font-bold text-white leading-tight">Referensi</div>
                <div className="mt-1 text-[9px] text-white leading-snug">Pahami Alat Tempur</div>
              </button>

              <button
                type="button"
                onClick={openCalendarPromptPopup}
                data-tour="dashboard-phase-2-sinkronisasi-jadwal"
                className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-left transition hover:border-amber-300/60 hover:bg-amber-500/15"
              >
                <CalendarDays className="mb-3 h-5 w-5 text-amber-200" />
                <div className="font-display text-[10px] font-bold text-white leading-tight">Sinkronisasi Jadwal</div>
                <div className="mt-1 text-[9px] text-white leading-snug">Atur pengingat ke Gemini pada Google Calendar</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {isReferencePopupOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-start sm:items-center justify-center bg-white/70 p-3 pt-12 sm:pt-3 backdrop-blur-sm overflow-y-auto"
          onClick={() => setIsReferencePopupOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Referensi Kamus"
        >
          <div
            className="w-full max-w-md max-h-[calc(100vh-6rem)] sm:max-h-none rounded-2xl border border-cyan-500/20 bg-white p-5 shadow-[0_0_34px_rgba(16,185,129,0.22)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-white">Alat Tempur</h3>
                <p className="mt-1 text-xs text-white">Kamus rujukan untuk cek bunyi, arti, dan contoh kalimat.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsReferencePopupOpen(false)}
                data-tour="dashboard-phase-2-close-referensi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10 hover:text-white"
                aria-label="Close Referensi"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {DICTIONARY_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-white px-4 py-3 text-sm font-semibold text-white transition hover:border-cyan-500/50 hover:bg-cyan-50"
                >
                  {item.name}
                  <ExternalLink className="h-4 w-4 text-emerald-200" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {isCalendarPromptOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-start sm:items-center justify-center bg-white/75 p-3 pt-12 sm:pt-3 backdrop-blur-sm overflow-y-auto"
          onClick={() => setIsCalendarPromptOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Prompt Gemini Google Calendar"
        >
          <div
            className="max-h-[calc(100vh-6rem)] sm:max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-cyan-500/20 bg-white p-4 shadow-[0_0_34px_rgba(245,158,11,0.22)] sm:p-6 text-[11px] sm:text-[12px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                  Prompt Gemini untuk Google Calendar
                </h3>
                <p className="mt-1 text-[10px] text-white">
                  Atur jadwal pronunciation, lalu salin prompt ke Gemini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCalendarPromptOpen(false)}
                data-tour="dashboard-phase-2-close-sinkronisasi-jadwal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white hover:bg-white/10 hover:text-white"
                aria-label="Close Prompt Calendar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="space-y-3 rounded-xl border border-cyan-500/20 bg-white p-3">
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                  Tanggal mulai
                  <input
                    type="date"
                    value={calendarStartDate}
                    onChange={(event) => setCalendarStartDate(event.target.value)}
                    className="mt-2 w-full rounded-lg border border-white/10 bg-white px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-300"
                  />
                </label>

                <div>
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    Pilih hari
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {DAY_OPTIONS.map((day) => (
                      <label
                        key={day.value}
                        className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-white px-2.5 py-2 text-[10px] text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCalendarDays.includes(day.value)}
                          onChange={() => toggleCalendarDay(day.value)}
                          className="h-4 w-4 accent-amber-300"
                        />
                        {day.label}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    Mulai
                    <input
                      type="time"
                      value={calendarStartTime}
                      onChange={(event) => setCalendarStartTime(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-white/10 bg-white px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-300"
                    />
                  </label>
                  <label className="block text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    Selesai
                    <input
                      type="time"
                      value={calendarEndTime}
                      onChange={(event) => setCalendarEndTime(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-white/10 bg-white px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-300"
                    />
                  </label>
                </div>

                <label className="block text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                  Notif sebelum waktu
                  <input
                    type="number"
                    min="0"
                    value={calendarNotificationMinutes}
                    onChange={(event) => setCalendarNotificationMinutes(event.target.value)}
                    className="mt-2 w-full rounded-lg border border-white/10 bg-white px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-300"
                  />
                </label>
              </div>

              <div className="space-y-3">
                <textarea
                  readOnly
                  value={hasGeneratedCalendarPrompt ? calendarPrompt : ''}
                  placeholder="Tekan tombol 'Buat Prompt' untuk menghasilkan prompt Google Calendar."
                  className="min-h-[360px] w-full resize-y rounded-xl border border-white/10 bg-white p-3 font-mono text-[10px] leading-snug text-white outline-none placeholder:text-white"
                  aria-label="Prompt Google Calendar"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={dispatchCalendarPromptToProgress}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-white hover:bg-white"
                  >
                    <Zap className="h-4 w-4" />
                    Buat Prompt
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCalendarPrompt}
                    disabled={!hasGeneratedCalendarPrompt}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-3 py-2 text-[10px] font-bold text-white hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Copy className="h-4 w-4" />
                    {hasCopiedCalendarPrompt ? 'Tersalin' : 'Salin Prompt'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {plan && (
        <div className="animate-fade-in space-y-6">
          <div className="dashboard-widget-card p-4 sm:p-5 md:p-6">
            <div className="mb-2">
              <div className="text-[11px] sm:text-xs font-mono text-white uppercase tracking-widest">Mission:</div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-sky-400">
                {plan.title.replace(/^Mission:\s*/i, '')}
              </h3>
            </div>
            <p className="text-white italic border-l-2 border-cyan-300/80 pl-3 sm:pl-4 py-1 font-mono text-xs sm:text-sm">
              &ldquo;{plan.motivation}&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {plan.steps.map((_: string, index: number) => (
              <div 
                key={index} 
                className="dashboard-widget-card dashboard-widget-card--interactive p-4 sm:p-5 md:p-6 relative overflow-hidden text-center"
              >
                <div className={`flex justify-center mb-2 sm:mb-3 transition-opacity duration-300 ${
                  activePhases.has(index) ? 'opacity-100' : 'opacity-20'
                }`}>
                  <Zap 
                    className={`w-10 h-10 sm:w-12 sm:h-12 transition-all duration-300 ${
                      activePhases.has(index) 
                        ? 'text-cyan-200 drop-shadow-[0_0_16px_rgba(34,211,238,0.82)]' 
                        : 'text-cyan-500'
                    }`} 
                  />
                </div>
                <div className="flex items-center justify-center gap-3 mb-3 sm:mb-4">
                  <h4 className="font-semibold text-cyan-100 font-display text-sm sm:text-base">Phase {index + 1}</h4>
                </div>
                <p className="text-white leading-relaxed text-xs sm:text-sm">
                  {index === 0 ? (
                    <button
                      type="button"
                      onClick={() => setIsPronunciationRoadmapOpen(true)}
                      data-tour="dashboard-phase-1-bangun-fondasi"
                      className="font-semibold text-cyan-200 underline underline-offset-4 decoration-cyan-400/80 hover:text-cyan-100 transition-colors"
                    >
                      Bangun Fondasi
                    </button>
                  ) : index === 1 ? (
                    <button
                      type="button"
                      onClick={() => setIsPhaseTwoPopupOpen(true)}
                      data-tour="dashboard-phase-2-focused-practice"
                      className="font-semibold text-cyan-200 underline underline-offset-4 decoration-cyan-400/80 hover:text-cyan-100 transition-colors"
                    >
                      Latihan Terarah
                    </button>
                  ) : index === 2 ? "Optimalkan Hasil" : "Capai kefasihan bahasa Inggris"}
                </p>
                <button
                  type="button"
                  className={`mt-4 inline-flex w-full items-center justify-center rounded-full border px-3 py-1.5 text-[11px] sm:text-xs font-display transition-all ${
                    activePhases.has(index)
                      ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                      : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:border-cyan-300/60 hover:bg-cyan-500/20 hover:text-cyan-100'
                  }`}
                  onClick={() => handlePhaseClick(index)}
                  data-tour={`dashboard-ready-phase-${index + 1}`}
                  data-ready-active={activePhases.has(index) ? 'true' : 'false'}
                  aria-pressed={activePhases.has(index)}
                >
                  <span className="uppercase tracking-wide">Ready?</span>
                </button>
              </div>
            ))}
          </div>

          {/* Initiate Button */}
          <div className="flex justify-center">
            <button
              onClick={handleInitiate}
              disabled={initiating || activePhases.size < 3}
              data-tour="dashboard-initiate-training"
              className="bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 disabled:from-white disabled:to-white disabled:cursor-not-allowed text-white disabled:text-white px-8 sm:px-10 md:px-12 py-3 sm:py-3.5 md:py-4 rounded-xl font-display font-bold flex items-center justify-center gap-3 transition-all hover:shadow-[0_0_30px_rgba(6,182,212,0.4)] transform hover:scale-105 disabled:scale-100 disabled:shadow-none text-sm sm:text-base"
            >
              {initiating ? <Loader className="animate-spin w-5 h-5 sm:w-6 sm:h-6" /> : <Play className="w-5 h-5 sm:w-6 sm:h-6" />}
              <span>{initiating ? 'INITIATING...' : 'INITIATE TRAINING'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default StartJourney
