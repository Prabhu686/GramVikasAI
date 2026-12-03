import { useEffect, useRef, useState } from 'react'
import { Bot, X, Send, Sparkles, Loader2, Database } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const SUGGESTIONS = {
  super_admin: [
    'What is our total revenue?',
    'How many active orders do we have?',
    'How many artisans are registered?',
    'Which payments are pending?',
  ],
  cluster_manager: [
    'Which materials are low on stock?',
    'What is the production progress?',
    'Any delayed production tasks?',
    'When is the next delivery due?',
  ],
  supervisor: [
    'What is the production progress?',
    'How was attendance today?',
    'Any delayed production tasks?',
    'Who are the top artisans?',
  ],
  artisan: [
    'What is the production progress?',
    'How was attendance today?',
  ],
  customer: [
    'Show my orders',
    'When is the next delivery due?',
    'What products are available?',
  ],
}

function Message({ msg }) {
  const isUser = msg.from === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3 animate-fade-in-up`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
        isUser
          ? 'bg-primary-700 text-white rounded-br-sm'
          : 'bg-white text-gray-700 border border-gray-100 shadow-sm rounded-bl-sm'
      }`}>
        {!isUser && (
          <span className="flex items-center gap-1.5 text-[10px] font-semibold text-primary-600 mb-1">
            <Database size={10} /> Answered from live data
          </span>
        )}
        {msg.text}
      </div>
    </div>
  )
}

export default function AssistantWidget() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Hello, I am your GramVikas AI business assistant. I answer using your live ERP data - orders, inventory, production, artisans, payments and quality. Tap a suggestion below or type a question.' },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const ask = async (question) => {
    if (!question.trim() || busy) return
    setMessages((m) => [...m, { from: 'user', text: question }])
    setInput('')
    setBusy(true)
    try {
      const { data } = await api.post('/ai/assistant/ask', { question })
      setMessages((m) => [...m, { from: 'bot', text: data.answer || 'I could not process that question.' }])
    } catch (err) {
      const reason = err.response?.status === 503
        ? 'The AI engine is not reachable. Start it with: cd ai-engine; python -m uvicorn main:app --port 8000'
        : (err.response?.data?.message || 'Something went wrong reaching the assistant.')
      setMessages((m) => [...m, { from: 'bot', text: reason }])
    } finally {
      setBusy(false)
    }
  }

  const suggestions = SUGGESTIONS[user?.role] || SUGGESTIONS.cluster_manager

  return (
    <>
      {/* Floating launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={`fixed bottom-5 right-5 z-50 w-14 h-14 rounded-2xl bg-primary-700 text-white shadow-lg hover:bg-primary-800 transition-all duration-200 flex items-center justify-center live-dot ${
          open ? 'scale-90 opacity-0 pointer-events-none' : 'hover:scale-105'
        }`}
        title="AI Business Assistant"
      >
        <Bot size={24} />
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-96 h-[70vh] max-h-[560px] bg-cream rounded-2xl shadow-2xl border border-gray-100 flex flex-col animate-scale-in origin-bottom-right">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-primary-900 rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gold-400 rounded-lg flex items-center justify-center">
                <Sparkles size={16} className="text-primary-900" />
              </div>
              <div>
                <p className="text-white text-sm font-semibold leading-tight">AI Business Assistant</p>
                <p className="text-primary-300 text-[10px] flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-green-400 animate-pulse" />
                  Data-grounded · no invented numbers
                </p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-primary-800 transition-colors">
              <X size={18} className="text-primary-200" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <Message key={i} msg={m} />
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-sm text-gray-400 mb-3 animate-fade-in">
                <Loader2 size={14} className="animate-spin" /> Checking the database...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Suggestions */}
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                disabled={busy}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-primary-200 text-primary-700 hover:bg-primary-50 transition-colors disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => { e.preventDefault(); ask(input) }}
            className="flex items-center gap-2 p-3 border-t border-gray-100 bg-white rounded-b-2xl"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about orders, stock, artisans..."
              className="input !rounded-xl"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="btn-primary !px-3.5 !py-2.5 !rounded-xl shrink-0 disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
