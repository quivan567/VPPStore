import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Plus, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { chatApi } from '../../api/chat'
import { localAnswer } from './localSearch'
import { useCart } from '../../context/CartContext'
import ProductImage from '../../components/ProductImage'
import { formatMoney } from '../../utils/format'
import { trackEvent } from '../../utils/tracking'

const STORAGE_KEY = 'vpp_chat_v1'
const MAX_LEN = 500
const SUGGESTIONS = [
  'Gợi ý bút cho học sinh',
  'Sổ tay dưới 50k',
  'Giấy in A4 loại nào tốt?',
  'Mình cần đồ cho văn phòng mới',
]
const WELCOME = {
  id: 'welcome',
  role: 'bot',
  text: 'Xin chào! 👋 Mình là trợ lý tư vấn của VPP Store. Bạn cần tìm sản phẩm gì hôm nay? Cứ nói nhu cầu, mình sẽ gợi ý giúp bạn.',
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

function loadSaved() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    if (saved?.messages?.length) return saved
  } catch {
    /* ignore */
  }
  return { conversationId: null, messages: [WELCOME] }
}

// Hien thi **dam**, danh sach "* " / "- " thanh dau cham, xuong dong
function RichText({ text }) {
  return (
    <>
      {text.split('\n').map((rawLine, i) => {
        const line = rawLine.replace(/^\s*[*-]\s+/, '• ')
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        return (
          <p key={i} className={i > 0 ? 'mt-1' : ''}>
            {parts.map((part, j) =>
              part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <span key={j}>{part}</span>,
            )}
          </p>
        )
      })}
    </>
  )
}

function ProductMiniCard({ product, onNavigate }) {
  const { addItem, busy } = useCart()
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2">
      <Link to={`/products/${product.id}`} onClick={onNavigate} className="shrink-0">
        <ProductImage product={product} className="h-12 w-12 rounded-lg" emojiSize="text-xl" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/products/${product.id}`} onClick={onNavigate} className="line-clamp-2 text-xs font-medium text-slate-800 hover:text-ink hover:underline">
          {product.name}
        </Link>
        <p className="text-xs font-bold text-red-600">{formatMoney(product.price)}</p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => addItem(product, 1)}
        className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-ink px-2.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
        aria-label={`Thêm ${product.name} vào giỏ hàng`}
      >
        <Plus size={14} /> Giỏ
      </button>
    </div>
  )
}

function ModeBadge({ status }) {
  const map = {
    ai: { dot: 'bg-emerald-400', text: 'Gemini AI • RAG' },
    fallback: { dot: 'bg-amber-400', text: 'Chế độ tìm kiếm nhanh' },
    offline: { dot: 'bg-slate-300', text: 'Ngoại tuyến • tìm kiếm nội bộ' },
  }
  const m = map[status] ?? { dot: 'bg-slate-300', text: 'Đang kết nối...' }
  return (
    <span className="flex items-center gap-1.5 text-xs text-white/70">
      <span className={`h-2 w-2 rounded-full ${m.dot}`} /> {m.text}
    </span>
  )
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [{ conversationId, messages }, setChat] = useState(loadSaved)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState(null) // ai | fallback | offline | null
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ conversationId, messages }))
  }, [conversationId, messages])

  // Cho phep mo khung chat tu noi khac: window.dispatchEvent(new Event('chat:open'))
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('chat:open', onOpen)
    return () => window.removeEventListener('chat:open', onOpen)
  }, [])

  // Kiem tra backend chatbot moi khi mo khung chat
  useEffect(() => {
    if (!open) return
    trackEvent('chat_open')
    chatApi
      .status()
      .then((s) => setStatus(s.aiConfigured && s.ready ? 'ai' : 'fallback'))
      .catch(() => setStatus('offline'))
    setTimeout(() => inputRef.current?.focus(), 150)
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending, open])

  const push = useCallback((msg) => setChat((c) => ({ ...c, messages: [...c.messages, { id: newId(), ...msg }] })), [])

  const send = useCallback(
    async (raw) => {
      const text = raw.trim().slice(0, MAX_LEN)
      if (!text || sending) return
      setInput('')
      push({ role: 'user', text })
      setSending(true)
      trackEvent('chat_message', { length: text.length })
      try {
        const res = await chatApi.send(text, conversationId ?? undefined)
        setChat((c) => ({ ...c, conversationId: res.conversationId ?? c.conversationId }))
        setStatus(res.mode === 'ai' ? 'ai' : 'fallback')
        push({ role: 'bot', text: res.reply, products: res.products ?? [], mode: res.mode })
      } catch (e) {
        if (e.response?.status === 400) {
          push({ role: 'bot', text: e.response.data?.message ?? 'Câu hỏi không hợp lệ, bạn thử lại nhé.' })
        } else {
          // Backend tat / loi mang / loi he thong -> tim kiem noi bo de khong bi dung giua buoi demo
          setStatus('offline')
          try {
            const local = await localAnswer(text)
            push({ role: 'bot', text: local.reply, products: local.products, mode: 'offline' })
          } catch {
            push({ role: 'bot', text: 'Xin lỗi, hệ thống đang bận. Bạn vui lòng thử lại sau ít phút nhé.' })
          }
        }
      } finally {
        setSending(false)
        setTimeout(() => inputRef.current?.focus(), 50)
      }
    },
    [conversationId, push, sending],
  )

  const reset = () => {
    if (conversationId) chatApi.reset(conversationId)
    setChat({ conversationId: null, messages: [WELCOME] })
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const onlyWelcome = messages.length === 1

  return (
    <>
      {open && (
        <section
          className="chat-pop fixed inset-x-3 bottom-3 top-36 z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[600px] sm:max-h-[calc(100vh-7rem)] sm:w-[390px]"
          aria-label="Trợ lý tư vấn AI"
        >
          <header className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <Bot size={22} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-semibold">Trợ lý AI · VPP Store</p>
              <ModeBadge status={status} />
            </div>
            <button type="button" onClick={reset} className="rounded-lg p-2 hover:bg-white/15" title="Cuộc trò chuyện mới" aria-label="Cuộc trò chuyện mới">
              <RotateCcw size={17} />
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-white/15" aria-label="Đóng khung chat">
              <X size={19} />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-3 py-4" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] ${m.role === 'user' ? '' : 'w-full'}`}>
                  <div
                    className={`inline-block rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user' ? 'rounded-br-md bg-ink text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <RichText text={m.text} />
                  </div>
                  {m.products?.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {m.products.map((p) => (
                        <ProductMiniCard key={p.id} product={p} onNavigate={() => setOpen(false)} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {onlyWelcome && !sending && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="flex items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Sparkles size={12} /> {s}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3" aria-label="Trợ lý đang trả lời">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="typing-dot h-2 w-2 rounded-full bg-slate-400" style={{ animationDelay: `${i * 0.16}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="border-t border-slate-200 bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_LEN))}
                onKeyDown={onKeyDown}
                rows={1}
                placeholder="Nhập câu hỏi của bạn..."
                className="input max-h-28 min-h-[40px] flex-1 resize-none"
                aria-label="Nhập câu hỏi"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink text-white hover:bg-ink-soft disabled:cursor-not-allowed disabled:bg-slate-300"
                aria-label="Gửi"
              >
                <Send size={17} />
              </button>
            </div>
            <p className="mt-1.5 text-right text-[11px] text-slate-400">
              {input.length}/{MAX_LEN} • Enter để gửi, Shift+Enter xuống dòng
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${open ? 'hidden sm:flex' : 'flex'} fixed bottom-5 right-4 z-40 items-center gap-2 rounded-full bg-ink px-4 py-3 text-white shadow-[0_16px_40px_-12px_rgba(27,42,74,0.65)] transition hover:bg-ink-soft sm:bottom-6 sm:right-6 sm:py-3.5`}
        aria-label={open ? 'Đóng trợ lý AI' : 'Mở chat AI'}
      >
        {open ? (
          <X size={22} />
        ) : (
          <>
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
              <Sparkles size={16} />
              <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-white/25" />
            </span>
            <span className="pr-1 text-sm font-semibold tracking-wide">Chat AI</span>
          </>
        )}
      </button>
    </>
  )
}
