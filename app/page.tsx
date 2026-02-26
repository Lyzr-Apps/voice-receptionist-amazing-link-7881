'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { FiPhone, FiCalendar, FiClock, FiUser, FiSettings, FiSearch, FiMic, FiMicOff, FiPhoneOff, FiPhoneCall, FiDatabase, FiHome, FiChevronDown, FiChevronUp, FiCheck, FiX, FiExternalLink, FiAlertCircle, FiCheckCircle, FiLoader, FiBookOpen, FiActivity, FiMail } from 'react-icons/fi'

// ===================== CONSTANTS =====================

const VOICE_AGENT_ID = '69a00fe45b61f44b7feefc91'
const APPOINTMENT_AGENT_ID = '69a010095fed26b186572de6'
const RAG_ID = '69a00fd300c2d274880efd9d'

// ===================== TYPES =====================

interface CallEntry {
  id: string
  callerName: string
  phone: string
  dateTime: string
  duration: string
  reason: string
  status: 'answered' | 'missed' | 'appointment-requested'
  followedUp: boolean
  transcript?: string
  preferredDate?: string
  preferredTime?: string
  attendeeEmail?: string
}

interface AppointmentResponse {
  event_created?: boolean
  event_title?: string
  event_date?: string
  event_time?: string
  event_duration?: string
  calendar_link?: string
  confirmation_message?: string
  conflict_detected?: boolean
  alternative_times?: string
}

interface DashboardStats {
  totalCalls: number
  missedCalls: number
  appointmentsRequested: number
  avgDuration: string
}

interface BusinessSettings {
  name: string
  address: string
  phone: string
  hours: string
  greeting: string
  instructions: string
  calendarType: string
  notifyMissedCalls: boolean
  notificationEmail: string
}

// ===================== MOCK DATA =====================

const MOCK_CALLS: CallEntry[] = [
  { id: '1', callerName: 'Margaret Whitfield', phone: '(555) 234-8901', dateTime: '2026-02-26 09:15 AM', duration: '3:42', reason: 'Inquiring about business hours and weekend availability', status: 'answered', followedUp: true, transcript: 'Caller asked about weekend hours and holiday schedule. Provided current operating hours and confirmed weekend availability.', preferredDate: '', preferredTime: '' },
  { id: '2', callerName: 'James Thornton', phone: '(555) 345-6789', dateTime: '2026-02-26 09:45 AM', duration: '5:18', reason: 'Wants to schedule a consultation for next week', status: 'appointment-requested', followedUp: false, transcript: 'Caller requesting a consultation regarding new service offerings. Preferred Tuesday or Wednesday afternoon. Provided email for calendar invite.', preferredDate: '2026-03-03', preferredTime: '2:00 PM', attendeeEmail: 'james.thornton@email.com' },
  { id: '3', callerName: 'Unknown Caller', phone: '(555) 111-2233', dateTime: '2026-02-26 10:02 AM', duration: '0:00', reason: 'No voicemail left', status: 'missed', followedUp: false, transcript: '' },
  { id: '4', callerName: 'Patricia Hargrove', phone: '(555) 456-7890', dateTime: '2026-02-26 10:30 AM', duration: '2:15', reason: 'Asking about pricing for premium services', status: 'answered', followedUp: true, transcript: 'Caller inquired about pricing tiers and what is included in each package. Provided overview and offered to send detailed brochure.' },
  { id: '5', callerName: 'Robert Chen', phone: '(555) 567-8901', dateTime: '2026-02-26 11:00 AM', duration: '4:52', reason: 'Requesting appointment for annual review meeting', status: 'appointment-requested', followedUp: false, transcript: 'Caller wants to set up an annual review meeting. Preferred date is Friday next week, morning slot. Will bring partner to the meeting.', preferredDate: '2026-03-06', preferredTime: '10:00 AM', attendeeEmail: 'r.chen@email.com' },
  { id: '6', callerName: 'Unknown Caller', phone: '(555) 222-3344', dateTime: '2026-02-26 11:30 AM', duration: '0:00', reason: 'Missed call - no message', status: 'missed', followedUp: false, transcript: '' },
  { id: '7', callerName: 'Eleanor Vance', phone: '(555) 678-9012', dateTime: '2026-02-26 12:15 PM', duration: '1:48', reason: 'Following up on previous appointment confirmation', status: 'answered', followedUp: true, transcript: 'Caller wanted to confirm her appointment for this Thursday. Confirmed time and location.' },
  { id: '8', callerName: 'David Morales', phone: '(555) 789-0123', dateTime: '2026-02-26 01:00 PM', duration: '6:22', reason: 'New client inquiry and appointment scheduling request', status: 'appointment-requested', followedUp: false, transcript: 'New prospective client calling about services. Very interested in premium tier. Wants to schedule introductory meeting for next week.', preferredDate: '2026-03-04', preferredTime: '3:30 PM', attendeeEmail: 'david.morales@email.com' },
  { id: '9', callerName: 'Sarah Mitchell', phone: '(555) 890-1234', dateTime: '2026-02-26 01:45 PM', duration: '2:05', reason: 'Requesting directions to the office', status: 'answered', followedUp: false, transcript: 'Caller needed detailed directions to the office. Provided address and parking information.' },
  { id: '10', callerName: 'Unknown Caller', phone: '(555) 333-4455', dateTime: '2026-02-26 02:10 PM', duration: '0:00', reason: 'Missed call', status: 'missed', followedUp: false, transcript: '' },
]

const MOCK_STATS: DashboardStats = {
  totalCalls: 10,
  missedCalls: 3,
  appointmentsRequested: 3,
  avgDuration: '3:14',
}

const MOCK_APPOINTMENTS = [
  { name: 'James Thornton', time: '2:00 PM', date: 'Mar 3', reason: 'Consultation' },
  { name: 'Robert Chen', time: '10:00 AM', date: 'Mar 6', reason: 'Annual Review' },
  { name: 'David Morales', time: '3:30 PM', date: 'Mar 4', reason: 'Introductory Meeting' },
]

const DEFAULT_SETTINGS: BusinessSettings = {
  name: 'Heritage & Associates',
  address: '142 Elm Street, Suite 300',
  phone: '(555) 100-2000',
  hours: 'Mon-Fri: 9:00 AM - 6:00 PM',
  greeting: 'Thank you for calling Heritage & Associates. How may I direct your call today?',
  instructions: 'Always greet callers warmly. If the caller requests an appointment, collect their name, phone number, preferred date/time, and reason for the visit. For general inquiries, consult the knowledge base.',
  calendarType: 'primary',
  notifyMissedCalls: true,
  notificationEmail: 'admin@heritage.com',
}

// ===================== HELPERS =====================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'answered':
      return <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">Answered</Badge>
    case 'missed':
      return <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">Missed</Badge>
    case 'appointment-requested':
      return <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100">Appointment Requested</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

// ===================== ERROR BOUNDARY =====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ===================== STAT CARD =====================

function StatCard({ icon, label, value, subtitle }: { icon: React.ReactNode; label: string; value: string | number; subtitle?: string }) {
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-sans uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
            <p className="text-3xl font-serif font-bold tracking-wide">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1 font-sans">{subtitle}</p>}
          </div>
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ===================== VOICE CALL PANEL =====================

function VoiceCallPanel({ onCallEnd }: { onCallEnd: (entry: CallEntry) => void }) {
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'connected' | 'active' | 'ended' | 'error'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<Array<{ role: string; text: string }>>([])
  const [thinkingVisible, setThinkingVisible] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [callDuration, setCallDuration] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const callStartRef = useRef<number>(0)
  const sampleRateRef = useRef(24000)
  const transcriptRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [transcript])

  useEffect(() => {
    return () => {
      endCall()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startCall = useCallback(async () => {
    setCallState('connecting')
    setTranscript([])
    setErrorMsg('')
    setCallDuration(0)

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = sampleRate

      if (!wsUrl) throw new Error('No WebSocket URL received')

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = async () => {
        setCallState('connected')
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          mediaStreamRef.current = stream

          const audioContext = new AudioContext({ sampleRate })
          audioContextRef.current = audioContext

          const source = audioContext.createMediaStreamSource(stream)
          const processor = audioContext.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          const silentGain = audioContext.createGain()
          silentGain.gain.value = 0
          silentGain.connect(audioContext.destination)

          source.connect(processor)
          processor.connect(silentGain)

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return
            if (ws.readyState !== WebSocket.OPEN) return

            const inputData = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(inputData.length)
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]))
              pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
            }

            const uint8 = new Uint8Array(pcm16.buffer)
            let binary = ''
            for (let i = 0; i < uint8.length; i++) {
              binary += String.fromCharCode(uint8[i])
            }
            const base64 = btoa(binary)

            ws.send(JSON.stringify({
              type: 'audio',
              audio: base64,
              sampleRate: sampleRateRef.current,
            }))
          }

          setCallState('active')
          callStartRef.current = Date.now()
          nextPlayTimeRef.current = 0

          callTimerRef.current = setInterval(() => {
            setCallDuration(Math.floor((Date.now() - callStartRef.current) / 1000))
          }, 1000)

        } catch (micErr: unknown) {
          const msg = micErr instanceof Error ? micErr.message : 'Microphone access denied'
          setErrorMsg(msg)
          setCallState('error')
          ws.close()
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            playAudioChunk(msg.audio)
          } else if (msg.type === 'transcript') {
            setThinkingVisible(false)
            if (msg.text) {
              setTranscript(prev => {
                const role = msg.role === 'user' ? 'You' : 'Receptionist'
                return [...prev, { role, text: msg.text }]
              })
            }
          } else if (msg.type === 'thinking') {
            setThinkingVisible(true)
          } else if (msg.type === 'clear') {
            setThinkingVisible(false)
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || 'Voice agent error')
          }
        } catch {
          // ignore non-JSON messages
        }
      }

      ws.onerror = () => {
        setErrorMsg('WebSocket connection error')
        setCallState('error')
      }

      ws.onclose = () => {
        if (callState !== 'ended' && callState !== 'error') {
          setCallState('ended')
        }
        cleanupAudio()
      }

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start voice session'
      setErrorMsg(msg)
      setCallState('error')
    }
  }, [callState])

  const playAudioChunk = useCallback((base64Audio: string) => {
    if (!audioContextRef.current) return

    try {
      const binary = atob(base64Audio)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }

      const int16 = new Int16Array(bytes.buffer)
      const float32 = new Float32Array(int16.length)
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768
      }

      const ctx = audioContextRef.current
      const audioBuffer = ctx.createBuffer(1, float32.length, sampleRateRef.current)
      audioBuffer.getChannelData(0).set(float32)

      const sourceNode = ctx.createBufferSource()
      sourceNode.buffer = audioBuffer

      sourceNode.connect(ctx.destination)

      const now = ctx.currentTime
      const startTime = Math.max(now, nextPlayTimeRef.current)
      sourceNode.start(startTime)
      nextPlayTimeRef.current = startTime + audioBuffer.duration
    } catch {
      // ignore audio decode errors
    }
  }, [])

  const cleanupAudio = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current)
      callTimerRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop())
      mediaStreamRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
  }, [])

  const endCall = useCallback(() => {
    setCallState('ended')
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    cleanupAudio()

    const dur = callStartRef.current > 0 ? Math.floor((Date.now() - callStartRef.current) / 1000) : 0
    const mins = Math.floor(dur / 60)
    const secs = dur % 60
    const durationStr = `${mins}:${secs.toString().padStart(2, '0')}`

    const transcriptLines = transcript.map(t => `${t.role}: ${t.text}`).join('\n')
    const hasAppointment = transcriptLines.toLowerCase().includes('appointment') || transcriptLines.toLowerCase().includes('schedule')

    const newEntry: CallEntry = {
      id: `live-${Date.now()}`,
      callerName: 'Live Call',
      phone: 'Direct Line',
      dateTime: new Date().toLocaleString(),
      duration: durationStr,
      reason: transcript.length > 0 ? (transcript[transcript.length - 1]?.text ?? 'Voice call').slice(0, 80) : 'Voice call completed',
      status: hasAppointment ? 'appointment-requested' : 'answered',
      followedUp: false,
      transcript: transcriptLines,
    }
    onCallEnd(newEntry)
  }, [transcript, cleanupAudio, onCallEnd])

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <Card className="shadow-lg border-2 border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
            <FiPhoneCall className="text-primary" />
            Voice Receptionist
          </CardTitle>
          {callState === 'active' && (
            <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100 animate-pulse">
              <FiActivity className="mr-1 h-3 w-3" /> Live
            </Badge>
          )}
        </div>
        <CardDescription className="font-sans text-xs">Test your AI receptionist with a live voice call</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {callState === 'idle' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4 hover:bg-primary/20 transition-colors cursor-pointer" onClick={startCall}>
              <FiMic className="h-8 w-8 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground font-sans mb-3">Click to start a test call with the AI receptionist</p>
            <Button onClick={startCall} className="gap-2">
              <FiPhone className="h-4 w-4" /> Start Call
            </Button>
          </div>
        )}

        {callState === 'connecting' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 flex items-center justify-center mb-4 animate-pulse">
              <FiLoader className="h-8 w-8 text-amber-600 animate-spin" />
            </div>
            <p className="text-sm font-sans text-muted-foreground">Connecting to voice receptionist...</p>
          </div>
        )}

        {callState === 'connected' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-blue-100 flex items-center justify-center mb-4 animate-pulse">
              <FiMic className="h-8 w-8 text-blue-600" />
            </div>
            <p className="text-sm font-sans text-muted-foreground">Setting up microphone...</p>
          </div>
        )}

        {callState === 'active' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                  <div className="absolute inset-0 w-3 h-3 rounded-full bg-green-500 animate-ping opacity-30" />
                </div>
                <span className="text-sm font-sans font-medium">Call Active</span>
              </div>
              <span className="text-sm font-mono text-muted-foreground">{formatDuration(callDuration)}</span>
            </div>

            <div className="flex justify-center gap-4">
              <div className="flex flex-col items-center gap-1">
                <Button variant={isMuted ? 'destructive' : 'outline'} size="sm" className="h-12 w-12 rounded-full p-0" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted ? <FiMicOff className="h-5 w-5" /> : <FiMic className="h-5 w-5" />}
                </Button>
                <span className="text-xs font-sans text-muted-foreground">{isMuted ? 'Unmute' : 'Mute'}</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Button variant="destructive" size="sm" className="h-12 w-12 rounded-full p-0" onClick={endCall}>
                  <FiPhoneOff className="h-5 w-5" />
                </Button>
                <span className="text-xs font-sans text-muted-foreground">End</span>
              </div>
            </div>

            <Separator />

            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-sans mb-2">Live Transcript</p>
              <div ref={transcriptRef} className="bg-background rounded-lg p-3 max-h-48 overflow-y-auto space-y-2 border">
                {transcript.length === 0 && !thinkingVisible && (
                  <p className="text-xs text-muted-foreground font-sans italic">Waiting for conversation...</p>
                )}
                {transcript.map((t, i) => (
                  <div key={i} className={cn('text-xs font-sans', t.role === 'You' ? 'text-right' : 'text-left')}>
                    <span className="font-medium text-primary">{t.role}:</span>{' '}
                    <span className="text-foreground">{t.text}</span>
                  </div>
                ))}
                {thinkingVisible && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground font-sans">
                    <span className="animate-pulse">Receptionist is thinking</span>
                    <span className="animate-bounce">...</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {callState === 'ended' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <FiCheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <p className="text-sm font-sans font-medium mb-1">Call Ended</p>
            <p className="text-xs text-muted-foreground font-sans mb-3">Duration: {formatDuration(callDuration)}</p>
            <Button variant="outline" size="sm" onClick={() => { setCallState('idle'); setTranscript([]); setCallDuration(0) }} className="gap-2">
              <FiPhone className="h-3 w-3" /> New Call
            </Button>
          </div>
        )}

        {callState === 'error' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-4">
              <FiAlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <p className="text-sm font-sans font-medium text-red-600 mb-1">Connection Error</p>
            <p className="text-xs text-muted-foreground font-sans mb-3">{errorMsg}</p>
            <Button variant="outline" size="sm" onClick={() => { setCallState('idle'); setErrorMsg('') }} className="gap-2">
              <FiPhone className="h-3 w-3" /> Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ===================== DASHBOARD SCREEN =====================

function DashboardScreen({ calls, stats, sampleMode, onNavigateCallLog }: { calls: CallEntry[]; stats: DashboardStats; sampleMode: boolean; onNavigateCallLog: () => void }) {
  const recentCalls = calls.slice(0, 5)
  const appointments = sampleMode ? MOCK_APPOINTMENTS : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold tracking-wide">Dashboard</h2>
        <p className="text-sm text-muted-foreground font-sans">At-a-glance overview of your receptionist performance</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<FiPhone className="h-5 w-5" />} label="Total Calls Today" value={sampleMode ? stats.totalCalls : 0} subtitle={sampleMode ? '+2 from yesterday' : 'No calls yet'} />
        <StatCard icon={<FiPhoneOff className="h-5 w-5" />} label="Missed Calls" value={sampleMode ? stats.missedCalls : 0} subtitle={sampleMode ? '30% miss rate' : '--'} />
        <StatCard icon={<FiCalendar className="h-5 w-5" />} label="Appointments Req." value={sampleMode ? stats.appointmentsRequested : 0} subtitle={sampleMode ? '3 pending booking' : '--'} />
        <StatCard icon={<FiClock className="h-5 w-5" />} label="Avg. Duration" value={sampleMode ? stats.avgDuration : '--'} subtitle={sampleMode ? 'minutes' : 'No data'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="font-serif text-lg tracking-wide">Recent Calls</CardTitle>
                <Button variant="link" size="sm" className="text-xs font-sans gap-1" onClick={onNavigateCallLog}>
                  View All Calls <FiExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentCalls.length === 0 ? (
                <div className="text-center py-8">
                  <FiPhone className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground font-sans">No recent calls. Enable sample data to see examples.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentCalls.map((call) => (
                    <div key={call.id} className="flex items-center justify-between p-3 rounded-lg bg-background hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <FiUser className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-sans font-medium truncate">{call.callerName}</p>
                          <p className="text-xs text-muted-foreground font-sans truncate">{call.reason}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs text-muted-foreground font-mono hidden sm:block">{call.dateTime?.split(' ').slice(1).join(' ') ?? ''}</span>
                        {getStatusBadge(call.status)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-lg tracking-wide">Upcoming Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <div className="text-center py-8">
                  <FiCalendar className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground font-sans">No upcoming appointments.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map((apt, i) => (
                    <div key={i} className="p-3 rounded-lg bg-background border border-border/50">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-sans font-medium">{apt.name}</p>
                        <Badge variant="secondary" className="text-xs">{apt.date}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-sans">
                        <FiClock className="h-3 w-3" /> {apt.time}
                        <span className="mx-1">|</span>
                        {apt.reason}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ===================== CALL LOG SCREEN =====================

function CallLogScreen({ calls, setCalls }: { calls: CallEntry[]; setCalls: React.Dispatch<React.SetStateAction<CallEntry[]>> }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [bookingModal, setBookingModal] = useState<CallEntry | null>(null)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingResult, setBookingResult] = useState<{ success: boolean; message: string; link?: string } | null>(null)
  const [bookingForm, setBookingForm] = useState({ name: '', phone: '', date: '', time: '', reason: '', email: '' })

  const filteredCalls = calls.filter(call => {
    const matchesSearch = searchTerm === '' || call.callerName.toLowerCase().includes(searchTerm.toLowerCase()) || call.phone.includes(searchTerm) || call.reason.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || call.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const openBookingModal = (call: CallEntry) => {
    setBookingForm({
      name: call.callerName,
      phone: call.phone,
      date: call.preferredDate ?? '',
      time: call.preferredTime ?? '',
      reason: call.reason,
      email: call.attendeeEmail ?? '',
    })
    setBookingResult(null)
    setBookingModal(call)
  }

  const handleBookAppointment = async () => {
    setBookingLoading(true)
    setBookingResult(null)

    const message = `Book an appointment for ${bookingForm.name}. Phone: ${bookingForm.phone}. Date: ${bookingForm.date}. Time: ${bookingForm.time}. Reason: ${bookingForm.reason}. Attendee email: ${bookingForm.email || 'none provided'}. Calendar: primary.`

    try {
      const result = await callAIAgent(message, APPOINTMENT_AGENT_ID)

      if (result?.success) {
        const agentData: AppointmentResponse = result?.response?.result ?? {}
        const eventCreated = agentData?.event_created ?? false
        const confirmationMsg = agentData?.confirmation_message ?? ''
        const calendarLink = agentData?.calendar_link ?? ''
        const conflictDetected = agentData?.conflict_detected ?? false
        const alternativeTimes = agentData?.alternative_times ?? ''

        if (eventCreated) {
          setBookingResult({
            success: true,
            message: confirmationMsg || 'Appointment booked successfully!',
            link: calendarLink || undefined,
          })
        } else if (conflictDetected) {
          setBookingResult({
            success: false,
            message: `Conflict detected. ${alternativeTimes ? `Alternative times: ${alternativeTimes}` : 'Please try a different time.'}`,
          })
        } else {
          setBookingResult({
            success: false,
            message: confirmationMsg || 'Unable to create the event. Please try again.',
          })
        }
      } else {
        setBookingResult({
          success: false,
          message: 'Failed to reach the scheduling agent. Please try again.',
        })
      }
    } catch {
      setBookingResult({
        success: false,
        message: 'An unexpected error occurred while booking.',
      })
    } finally {
      setBookingLoading(false)
    }
  }

  const toggleFollowUp = (callId: string) => {
    setCalls(prev => prev.map(c => c.id === callId ? { ...c, followedUp: !c.followedUp } : c))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold tracking-wide">Call Log</h2>
        <p className="text-sm text-muted-foreground font-sans">Complete history of all incoming calls</p>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, phone, or reason..." className="pl-9 font-sans text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48 font-sans text-sm">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="answered">Answered</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
                <SelectItem value="appointment-requested">Appointment Requested</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {filteredCalls.length === 0 ? (
            <div className="text-center py-12">
              <FiSearch className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground font-sans">No calls match your filters.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filteredCalls.map((call) => (
                <div key={call.id}>
                  <div className="flex items-center gap-3 p-4 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => setExpandedRow(expandedRow === call.id ? null : call.id)}>
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FiUser className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-5 gap-1 sm:gap-4 items-center">
                      <div className="sm:col-span-1">
                        <p className="text-sm font-sans font-medium truncate">{call.callerName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{call.phone}</p>
                      </div>
                      <div className="sm:col-span-1 hidden sm:block">
                        <p className="text-xs text-muted-foreground font-sans">{call.dateTime}</p>
                      </div>
                      <div className="sm:col-span-1 hidden sm:block">
                        <p className="text-xs font-mono text-muted-foreground">{call.duration}</p>
                      </div>
                      <div className="sm:col-span-1 hidden sm:block">
                        <p className="text-xs text-muted-foreground font-sans truncate">{call.reason}</p>
                      </div>
                      <div className="sm:col-span-1 flex items-center gap-2">
                        {getStatusBadge(call.status)}
                        {call.followedUp && <Badge className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100 text-xs">Followed Up</Badge>}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      {expandedRow === call.id ? <FiChevronUp className="h-4 w-4 text-muted-foreground" /> : <FiChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  </div>

                  {expandedRow === call.id && (
                    <div className="px-4 pb-4 pt-1 bg-muted/20">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-12">
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-muted-foreground font-sans mb-1">Call Details</p>
                            <div className="space-y-1 text-sm font-sans">
                              <p><span className="text-muted-foreground">Caller:</span> {call.callerName}</p>
                              <p><span className="text-muted-foreground">Phone:</span> {call.phone}</p>
                              <p><span className="text-muted-foreground">Date/Time:</span> {call.dateTime}</p>
                              <p><span className="text-muted-foreground">Duration:</span> {call.duration}</p>
                              <p><span className="text-muted-foreground">Reason:</span> {call.reason}</p>
                            </div>
                          </div>
                          {call.transcript && (
                            <div>
                              <p className="text-xs uppercase tracking-wider text-muted-foreground font-sans mb-1">Transcript</p>
                              <div className="text-sm font-sans text-muted-foreground bg-background rounded-lg p-3 border">
                                {renderMarkdown(call.transcript)}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-2">
                            {call.status === 'appointment-requested' && (
                              <Button size="sm" className="gap-1 font-sans text-xs" onClick={() => openBookingModal(call)}>
                                <FiCalendar className="h-3 w-3" /> Book Appointment
                              </Button>
                            )}
                            <Button variant={call.followedUp ? 'secondary' : 'outline'} size="sm" className="gap-1 font-sans text-xs" onClick={() => toggleFollowUp(call.id)}>
                              {call.followedUp ? <FiCheck className="h-3 w-3" /> : <FiCheckCircle className="h-3 w-3" />}
                              {call.followedUp ? 'Followed Up' : 'Mark as Followed Up'}
                            </Button>
                          </div>
                          {call.preferredDate && (
                            <div className="text-sm font-sans">
                              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Preferred Schedule</p>
                              <p><span className="text-muted-foreground">Date:</span> {call.preferredDate}</p>
                              <p><span className="text-muted-foreground">Time:</span> {call.preferredTime}</p>
                              {call.attendeeEmail && <p><span className="text-muted-foreground">Email:</span> {call.attendeeEmail}</p>}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={bookingModal !== null} onOpenChange={(open) => { if (!open) { setBookingModal(null); setBookingResult(null) } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif tracking-wide">Book Appointment</DialogTitle>
            <DialogDescription className="font-sans text-sm">Confirm and schedule appointment via Google Calendar</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-sans">Caller Name</Label>
                <Input className="font-sans text-sm" value={bookingForm.name} onChange={(e) => setBookingForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs font-sans">Phone</Label>
                <Input className="font-sans text-sm" value={bookingForm.phone} onChange={(e) => setBookingForm(prev => ({ ...prev, phone: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-sans">Preferred Date</Label>
                <Input type="date" className="font-sans text-sm" value={bookingForm.date} onChange={(e) => setBookingForm(prev => ({ ...prev, date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs font-sans">Preferred Time</Label>
                <Input className="font-sans text-sm" placeholder="e.g. 2:00 PM" value={bookingForm.time} onChange={(e) => setBookingForm(prev => ({ ...prev, time: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs font-sans">Reason</Label>
              <Input className="font-sans text-sm" value={bookingForm.reason} onChange={(e) => setBookingForm(prev => ({ ...prev, reason: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-sans">Attendee Email (optional)</Label>
              <Input type="email" className="font-sans text-sm" placeholder="attendee@email.com" value={bookingForm.email} onChange={(e) => setBookingForm(prev => ({ ...prev, email: e.target.value }))} />
            </div>

            {bookingResult && (
              <div className={cn('p-3 rounded-lg text-sm font-sans flex items-start gap-2', bookingResult.success ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200')}>
                {bookingResult.success ? <FiCheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" /> : <FiAlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                <div>
                  <p>{bookingResult.message}</p>
                  {bookingResult.link && (
                    <a href={bookingResult.link} target="_blank" rel="noopener noreferrer" className="text-primary underline flex items-center gap-1 mt-1">
                      Open in Calendar <FiExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBookingModal(null); setBookingResult(null) }} className="font-sans text-sm">Cancel</Button>
            <Button onClick={handleBookAppointment} disabled={bookingLoading || !bookingForm.name || !bookingForm.date || !bookingForm.time} className="gap-2 font-sans text-sm">
              {bookingLoading ? <><FiLoader className="h-4 w-4 animate-spin" /> Scheduling...</> : <><FiCalendar className="h-4 w-4" /> Confirm Booking</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ===================== KNOWLEDGE BASE SCREEN =====================

function KnowledgeBaseScreen() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold tracking-wide">Knowledge Base</h2>
        <p className="text-sm text-muted-foreground font-sans">Upload and manage documents that your AI receptionist uses to answer caller questions</p>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <FiBookOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-sans font-medium">Business Information Documents</h3>
              <p className="text-xs text-muted-foreground font-sans mt-1">Upload FAQs, service descriptions, pricing guides, business policies, and any other documents your receptionist should reference when answering caller inquiries.</p>
            </div>
          </div>
          <Separator className="mb-4" />
          <KnowledgeBaseUpload ragId={RAG_ID} />
        </CardContent>
      </Card>
    </div>
  )
}

// ===================== SETTINGS SCREEN =====================

function SettingsScreen({ startTestCall }: { startTestCall: () => void }) {
  const [settings, setSettings] = useState<BusinessSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('voicefirst-settings')
      if (saved) {
        try {
          return JSON.parse(saved) as BusinessSettings
        } catch {
          return DEFAULT_SETTINGS
        }
      }
    }
    return DEFAULT_SETTINGS
  })
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle')

  const handleSave = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('voicefirst-settings', JSON.stringify(settings))
    }
    setSaveStatus('saved')
    setTimeout(() => setSaveStatus('idle'), 3000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold tracking-wide">Settings</h2>
        <p className="text-sm text-muted-foreground font-sans">Configure your AI receptionist and business details</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
              <FiUser className="h-4 w-4 text-primary" /> Business Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs font-sans">Business Name</Label>
              <Input className="font-sans text-sm" value={settings.name} onChange={(e) => setSettings(prev => ({ ...prev, name: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-sans">Address</Label>
              <Input className="font-sans text-sm" value={settings.address} onChange={(e) => setSettings(prev => ({ ...prev, address: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-sans">Phone Number</Label>
              <Input className="font-sans text-sm" value={settings.phone} onChange={(e) => setSettings(prev => ({ ...prev, phone: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-sans">Hours of Operation</Label>
              <Input className="font-sans text-sm" value={settings.hours} onChange={(e) => setSettings(prev => ({ ...prev, hours: e.target.value }))} />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
              <FiMic className="h-4 w-4 text-primary" /> Voice Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs font-sans">Greeting Message</Label>
              <Textarea className="font-sans text-sm" rows={3} value={settings.greeting} onChange={(e) => setSettings(prev => ({ ...prev, greeting: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs font-sans">Call Handling Instructions</Label>
              <Textarea className="font-sans text-sm" rows={4} value={settings.instructions} onChange={(e) => setSettings(prev => ({ ...prev, instructions: e.target.value }))} />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
              <FiCalendar className="h-4 w-4 text-primary" /> Google Calendar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-sans font-medium">Connection Status</p>
                <p className="text-xs text-muted-foreground font-sans">Google Calendar integration</p>
              </div>
              <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100 gap-1">
                <FiCheckCircle className="h-3 w-3" /> Connected
              </Badge>
            </div>
            <Separator />
            <div>
              <Label className="text-xs font-sans">Calendar Selection</Label>
              <Select value={settings.calendarType} onValueChange={(val) => setSettings(prev => ({ ...prev, calendarType: val }))}>
                <SelectTrigger className="font-sans text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="primary">Primary Calendar</SelectItem>
                  <SelectItem value="work">Work Calendar</SelectItem>
                  <SelectItem value="personal">Personal Calendar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
              <FiMail className="h-4 w-4 text-primary" /> Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-sans font-medium">Missed Call Alerts</p>
                <p className="text-xs text-muted-foreground font-sans">Email notification for missed calls</p>
              </div>
              <Switch checked={settings.notifyMissedCalls} onCheckedChange={(checked) => setSettings(prev => ({ ...prev, notifyMissedCalls: checked }))} />
            </div>
            {settings.notifyMissedCalls && (
              <div>
                <Label className="text-xs font-sans">Notification Email</Label>
                <Input type="email" className="font-sans text-sm" value={settings.notificationEmail} onChange={(e) => setSettings(prev => ({ ...prev, notificationEmail: e.target.value }))} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-lg tracking-wide flex items-center gap-2">
            <FiPhoneCall className="h-4 w-4 text-primary" /> Voice Agent Test
          </CardTitle>
          <CardDescription className="font-sans text-xs">Start a test call to hear how your AI receptionist sounds</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={startTestCall} className="gap-2 font-sans text-sm">
            <FiMic className="h-4 w-4" /> Test Voice Agent
          </Button>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          {saveStatus === 'saved' && (
            <span className="text-sm font-sans text-green-700 flex items-center gap-1">
              <FiCheckCircle className="h-4 w-4" /> Settings saved successfully
            </span>
          )}
        </div>
        <Button onClick={handleSave} size="lg" className="gap-2 font-sans">
          <FiCheck className="h-4 w-4" /> Save Settings
        </Button>
      </div>
    </div>
  )
}

// ===================== MAIN PAGE =====================

export default function Page() {
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'call-log' | 'knowledge-base' | 'settings'>('dashboard')
  const [sampleMode, setSampleMode] = useState(false)
  const [calls, setCalls] = useState<CallEntry[]>([])
  const [showVoicePanel, setShowVoicePanel] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  useEffect(() => {
    if (sampleMode) {
      setCalls(MOCK_CALLS)
    } else {
      setCalls(prev => prev.filter(c => c.id.startsWith('live-')))
    }
  }, [sampleMode])

  const handleCallEnd = useCallback((entry: CallEntry) => {
    setCalls(prev => [entry, ...prev])
  }, [])

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: <FiHome className="h-5 w-5" /> },
    { id: 'call-log' as const, label: 'Call Log', icon: <FiPhone className="h-5 w-5" /> },
    { id: 'knowledge-base' as const, label: 'Knowledge Base', icon: <FiDatabase className="h-5 w-5" /> },
    { id: 'settings' as const, label: 'Settings', icon: <FiSettings className="h-5 w-5" /> },
  ]

  const stats: DashboardStats = sampleMode ? MOCK_STATS : { totalCalls: calls.length, missedCalls: calls.filter(c => c.status === 'missed').length, appointmentsRequested: calls.filter(c => c.status === 'appointment-requested').length, avgDuration: '--' }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className="w-64 bg-card border-r border-border/50 flex flex-col flex-shrink-0 hidden md:flex">
          <div className="p-6 border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <FiPhoneCall className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-serif font-bold tracking-wide">VoiceFirst</h1>
                <p className="text-xs text-muted-foreground font-sans">AI Receptionist</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => (
              <button key={item.id} onClick={() => setActiveScreen(item.id)} className={cn('w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-sans transition-all duration-200', activeScreen === item.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-border/50">
            <Card className="shadow-none border-border/50">
              <CardContent className="p-3">
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-sans mb-2">Active Agents</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', activeAgentId === VOICE_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
                    <span className="text-xs font-sans truncate">Voice Receptionist</span>
                    <Badge variant="secondary" className="text-[10px] ml-auto px-1.5">Voice</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', activeAgentId === APPOINTMENT_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
                    <span className="text-xs font-sans truncate">Appointment Scheduler</span>
                    <Badge variant="secondary" className="text-[10px] ml-auto px-1.5">JSON</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-16 border-b border-border/50 bg-card flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-3 md:hidden">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <FiPhoneCall className="h-4 w-4 text-primary-foreground" />
              </div>
              <h1 className="text-base font-serif font-bold tracking-wide">VoiceFirst</h1>
            </div>

            {/* Mobile nav */}
            <div className="flex items-center gap-1 md:hidden">
              {navItems.map((item) => (
                <button key={item.id} onClick={() => setActiveScreen(item.id)} className={cn('p-2 rounded-lg transition-colors', activeScreen === item.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}>
                  {item.icon}
                </button>
              ))}
            </div>

            <div className="hidden md:block">
              <h2 className="text-sm font-sans font-medium text-muted-foreground">
                {navItems.find(n => n.id === activeScreen)?.label ?? 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs font-sans text-muted-foreground">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
              <button onClick={() => setActiveScreen('settings')} className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors hidden md:block">
                <FiSettings className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 overflow-y-auto">
            <div className="p-6 max-w-7xl mx-auto">
              {activeScreen === 'dashboard' && (
                <DashboardScreen calls={calls} stats={stats} sampleMode={sampleMode} onNavigateCallLog={() => setActiveScreen('call-log')} />
              )}
              {activeScreen === 'call-log' && (
                <CallLogScreen calls={calls} setCalls={setCalls} />
              )}
              {activeScreen === 'knowledge-base' && (
                <KnowledgeBaseScreen />
              )}
              {activeScreen === 'settings' && (
                <SettingsScreen startTestCall={() => setShowVoicePanel(true)} />
              )}
            </div>
          </main>
        </div>

        {/* Floating Voice Panel */}
        {showVoicePanel && (
          <div className="fixed bottom-6 right-6 w-96 z-50 animate-in slide-in-from-bottom-4">
            <div className="relative">
              <button onClick={() => setShowVoicePanel(false)} className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full bg-foreground text-background flex items-center justify-center text-xs hover:opacity-80 transition-opacity">
                <FiX className="h-3 w-3" />
              </button>
              <VoiceCallPanel onCallEnd={(entry) => { handleCallEnd(entry); setShowVoicePanel(false) }} />
            </div>
          </div>
        )}

        {/* Floating Action Button for Voice */}
        {!showVoicePanel && (
          <button onClick={() => setShowVoicePanel(true)} className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 flex items-center justify-center z-40" title="Start Voice Call">
            <FiMic className="h-6 w-6" />
          </button>
        )}
      </div>
    </ErrorBoundary>
  )
}
