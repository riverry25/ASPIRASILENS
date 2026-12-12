import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  MessageCircle,
  Paperclip,
  PanelRightOpen,
  Search,
  Plus,
  RefreshCw,
  Square,
  Waves,
  X,
} from 'lucide-react'
import { storedValue } from '../state'
import { seedAspirations, type Aspiration } from '../community/data'
import type { SimulationProps } from './simulation'
import SimulationReference from './SimulationReference'
import AssistantContext, { AnswerChart, replyData, type ReplyData } from './AssistantContext'
import './research-v2.css'
import { answer, prompts, type Reply } from './assistant-service'

type Message = Reply & { id: string; speaker: 'warga' | 'asisten'; attachment?: boolean; chart?: ReplyData }
type Conversation = { id: string; title: string; messages: Message[] }
const first: Conversation = { id: 'percakapan-awal', title: 'Percakapan baru', messages: [] }
export default function Assistant({ store, items: previewItems, embedded = false }: SimulationProps & { items?: Aspiration[] }) {
  const [items] = useState(() => previewItems ?? seedAspirations())
  const [threads, setThreads] = storedValue<Conversation[]>(store, 'research.chat.threads', [first])
  const [selected, setSelected] = storedValue(store, 'research.chat.selected', first.id)
  const current = threads.find((t) => t.id === selected) ?? threads[0]
  const [input, setInput] = useState('')
  const [threadQuery, setThreadQuery] = useState('')
  const [historyOpen, setHistoryOpen] = useState(() => window.matchMedia('(min-width: 900px)').matches)
  const [contextOpen, setContextOpen] = useState(() => window.matchMedia('(min-width:1250px)').matches)
  const [attached, setAttached] = useState(false)
  const [stream, setStream] = useState<{ thread: string; message: string; reply: Reply; chart?: ReplyData } | null>(
    null,
  )
  const [clipboard, setClipboard] = useState('')
  const [feedback, setFeedback] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const contextToggle = useRef<HTMLButtonElement>(null)
  const writer = useRef(setThreads)
  useEffect(() => {
    writer.current = setThreads
  }, [setThreads])
  useEffect(() => {
    if (!stream) return
    let cursor = 0
    const timer = window.setInterval(() => {
      cursor = Math.min(stream.reply.text.length, cursor + 14)
      const chunk = stream.reply.text.slice(0, cursor),
        done = cursor === stream.reply.text.length
      writer.current((prev) =>
        prev.map((t) =>
          t.id !== stream.thread
            ? t
            : {
                ...t,
                messages: t.messages.map((m) =>
                  m.id !== stream.message
                    ? m
                    : {
                        ...m,
                        text: chunk,
                        ref: done ? stream.reply.ref : undefined,
                        chart: done ? stream.chart : undefined,
                      },
                ),
              },
        ),
      )
      if (done) {
        window.clearInterval(timer)
        setStream(null)
      }
    }, 30)
    return () => window.clearInterval(timer)
  }, [stream])
  useEffect(() => {
    if (current.messages.length && follow.current && stream) {
      const pane = bottom.current?.parentElement
      if (pane) pane.scrollTop = pane.scrollHeight
    }
  }, [current.messages, stream])
  const send = (question: string, regenerate = false) => {
    if (stream || !question.trim()) return
    follow.current = true
    const text = question.trim(),
      id = crypto.randomUUID(),
      reply = answer(text, items, embedded)
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== current.id) return t
        const history = regenerate
          ? t.messages.slice(0, -1)
          : [...t.messages, { speaker: 'warga' as const, id: crypto.randomUUID(), text, attachment: attached }]
        return {
          ...t,
          title: t.messages.length ? t.title : text.slice(0, 60),
          messages: [...history, { id, speaker: 'asisten', text: '' }],
        }
      }),
    )
    setStream({ thread: current.id, message: id, reply, chart: replyData(reply, items) })
    setInput('')
    setAttached(false)
    setFeedback('')
  }
  const newThread = () => {
    setStream(null)
    setThreadQuery('')
    if (current.messages.length === 0) {
      setInput('')
      setAttached(false)
      return
    }
    const fresh = { ...first, id: crypto.randomUUID() }
    setThreads((p) => [fresh, ...p])
    setSelected(fresh.id)
    setInput('')
    setAttached(false)
  }
  const copy = async (m: Message) => {
    try {
      await navigator.clipboard.writeText(m.text)
      setClipboard(m.id)
      setFeedback('Jawaban disalin.')
    } catch {
      setFeedback('Penyalinan otomatis belum tersedia. Pilih teks jawaban untuk menyalin.')
    }
  }
  const lastAnswer = [...current.messages].reverse().find((m) => m.speaker === 'asisten')
  const lastRef = lastAnswer?.ref
  const threadResults = threads.filter((t) => t.title.toLowerCase().includes(threadQuery.trim().toLowerCase()))
  return (
    <section className={'research r-chat panel v4-assistant ' + (contextOpen ? 'r-with-context' : '') + (historyOpen ? ' v4-history-open' : '')}>
      <aside className="r-chat-aside" id="assistant-history" hidden={!historyOpen}>
        <div className="r-kicker">
          <MessageCircle /> Percakapan
        </div>
        <button className="btn" onClick={newThread}>
          <Plus />
          Percakapan baru
        </button>
        <label className="r-search r-thread-search">
          <Search />
          <input
            aria-label="Cari percakapan"
            placeholder="Cari percakapan"
            value={threadQuery}
            onChange={(e) => setThreadQuery(e.target.value)}
          />
        </label>
        <nav aria-label="Riwayat percakapan">
          {!threadResults.length && <p className="muted">Percakapan belum ditemukan.</p>}
          {threadResults.map((t) => (
            <button
              key={t.id}
              aria-current={t.id === current.id ? 'page' : undefined}
              onClick={() => {
                setStream(null)
                setSelected(t.id)
                setInput('')
                setAttached(false)
                setFeedback('')
              }}
            >
              <MessageCircle />
              {t.title}
            </button>
          ))}
        </nav>
      </aside>
      <div className="r-chat-main">
        <header className="r-chat-title">
          <Waves />
          <div>
            <strong>Asisten AspirasiLens</strong>
            <small>Demo · jawaban dari koleksi lokal</small>
          </div>
          <button
            type="button"
            className="btn v4-history-toggle"
            aria-expanded={historyOpen}
            aria-controls="assistant-history"
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <MessageCircle size={16} aria-hidden="true" /> Riwayat
          </button>
          <button
            ref={contextToggle}
            className="btn r-context-toggle"
            aria-expanded={contextOpen}
            aria-controls="research-context"
            onClick={() => {
              setContextOpen(!contextOpen)
              if (!contextOpen) requestAnimationFrame(() => document.getElementById('research-context')?.focus())
            }}
          >
            <PanelRightOpen size={17} />
            Konteks
          </button>
        </header>
        <div
          className="r-messages"
          onScroll={(e) => {
            const el = e.currentTarget
            follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
          }}
          role="log"
          aria-label="Pesan percakapan"
          aria-live="off"
        >
          {!current.messages.length && (
            <div className="r-chat-intro">
              <div className="r-emblem">
                <Waves />
              </div>
              <h2>Apa yang ingin Anda telusuri?</h2>
              <p className="muted">Mulai dari pertanyaan tentang aspirasi, data, atau perkembangan program.</p>
            </div>
          )}
          {current.messages.map((m, i) => (
            <div key={m.id} className={'r-balloon ' + (m.speaker === 'warga' ? 'is-user' : '')}>
              <small>{m.speaker === 'warga' ? 'Anda' : 'Asisten · simulasi'}</small>
              {m.attachment && (
                <div className="r-legend">
                  <FileText />
                  Contoh lampiran sintetis
                </div>
              )}
              <p>{m.text || (stream?.message === m.id ? 'Sedang mengetik…' : 'Respons dihentikan.')}</p>
              {m.chart && <AnswerChart data={m.chart} />}
              {m.ref && (
                <SimulationReference reference={m.ref} embedded={embedded} className="r-textlink">
                  <BookOpen />
                  {m.ref.title}
                </SimulationReference>
              )}
              {m.speaker === 'asisten' && m.text && (!stream || stream.message !== m.id) && (
                <div className="r-actions">
                  <button aria-label="Salin jawaban" onClick={() => void copy(m)}>
                    {clipboard === m.id ? <Check /> : <Copy />}
                  </button>
                  {i === current.messages.length - 1 && (
                    <button onClick={() => send(current.messages[i - 1].text, true)} disabled={!!stream}>
                      <RefreshCw />
                      Ulangi
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={bottom} />
        </div>
        {current.messages.length > 2 && (
          <button
            className="r-back"
            onClick={() => {
              follow.current = true
              bottom.current?.scrollIntoView({ block: 'nearest' })
            }}
          >
            <ArrowDown size={16} />
            Pesan terbaru
          </button>
        )}
        <details className="r-prompts" open={!current.messages.length}>
          <summary>Pertanyaan contoh</summary>
          <div>
            {prompts.map((q) => (
              <button key={q} disabled={!!stream} onClick={() => send(q)}>
                {q}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </details>
        <form
          className="r-composer"
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <label htmlFor="chat-input">Pesan Anda</label>
          <textarea
            id="chat-input"
            rows={2}
            maxLength={1200}
            placeholder="Tulis pertanyaan contoh…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(input)
              }
            }}
          />
          <div className="r-toolbar">
            <button type="button" onClick={() => setAttached(!attached)} disabled={!!stream} aria-pressed={attached}>
              {attached ? <X /> : <Paperclip />}
              {attached ? 'Contoh catatan.txt' : 'Lampiran contoh'}
            </button>
            {stream ? (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setStream(null)
                  setFeedback('Respons dihentikan.')
                }}
              >
                <Square />
                Hentikan
              </button>
            ) : (
              <button className="btn primary" disabled={!input.trim()}>
                <ArrowUp />
                Kirim
              </button>
            )}
          </div>
        </form>
        <div className="r-reference">
          <BookOpen />
          {lastRef ? (
            <SimulationReference reference={lastRef} embedded={embedded}>Sumber jawaban · {lastRef.title}</SimulationReference>
          ) : (
            <span>Sumber muncul bersama jawaban yang memiliki rujukan.</span>
          )}
        </div>
        <span role="status">{feedback}</span>
      </div>
      {contextOpen && (
        <AssistantContext
          embedded={embedded}
          items={items}
          reply={lastAnswer}
          onClose={() => {
            setContextOpen(false)
            contextToggle.current?.focus()
          }}
        />
      )}
    </section>
  )
}
