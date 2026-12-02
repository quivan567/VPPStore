import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Bot, Loader2, Plus, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { chatApi } from '../../api/chat'
import { catalogApi } from '../../api'
import { localAnswer } from './localSearch'
import { useCart } from '../../context/CartContext'
import ProductImage from '../../components/ProductImage'
import { formatMoney, normalizeText } from '../../utils/format'
import { trackEvent } from '../../utils/tracking'

const STORAGE_KEY = 'vpp_chat_v1'
const MAX_LEN = 500
const SUGGESTIONS = [
  {
    title: 'Bút cho học sinh',
    detail: 'Dưới 20.000 ₫',
    category: 'Bút viết',
    filters: { q: 'bút bi', maxPrice: 19999 },
    matches: /\bbut bi\b/,
    question: (name) => `Gợi ý bút bi cho học sinh dưới 20 nghìn đồng mỗi cây. Mẫu ${name} có phù hợp không?`,
  },
  {
    title: 'Sổ tay',
    detail: 'Dưới 50.000 ₫',
    category: 'Vở - Sổ tay',
    filters: { maxPrice: 49999 },
    matches: /\bso (tay|lo xo|ghi chu|bia da)\b/,
    question: (name) => `Gợi ý sổ tay dưới 50 nghìn đồng. Mẫu ${name} có phù hợp không?`,
  },
  {
    title: 'Giấy A4',
    detail: 'Dùng để in hai mặt',
    category: 'Giấy',
    filters: { q: 'A4' },
    matches: /\bgiay (in )?a4\b/,
    suitableForTwoSided: /\b80\s*(gsm|g)|\bin hai mat\b/,
    question: (name) => `Giấy A4 nào phù hợp để in hai mặt? Cho mình biết mẫu ${name} có phù hợp không.`,
  },
  {
    title: 'Đồ văn phòng',
    detail: 'Gợi ý theo ngân sách',
    category: 'Dụng cụ văn phòng',
    question: (name) => `Mình cần mua đồ cho văn phòng mới, ví dụ như ${name}. Hãy hỏi ngân sách của mình trước khi tư vấn.`,
  },
]
const WELCOME = {
  id: 'welcome',
  role: 'bot',
  text: 'Xin chào! 👋 Mình là trợ lý tư vấn của VPP Store. Bạn cần tìm sản phẩm gì hôm nay? Cứ nói nhu cầu, mình sẽ gợi ý giúp bạn.',
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

async function loadSuggestions() {
  const categories = await catalogApi.categories()
  const results = await Promise.allSettled(SUGGESTIONS.map(async (topic) => {
    const category = categories.find(({ name }) => name === topic.category)
    if (!category) return null
    const page = await catalogApi.products({ categoryId: category.id, inStock: true, size: 60, ...topic.filters })
    const choices = (page.content ?? []).filter((product) =>
      product.quantity > 0
      && product.imageUrl
      && (!topic.matches || topic.matches.test(normalizeText(`${product.name} ${product.productType ?? ''}`)))
      && (!topic.suitableForTwoSided || topic.suitableForTwoSided.test(normalizeText(`${product.name} ${product.description ?? ''}`))),
    )
    if (!choices.length) return null
    const start = Math.floor(Math.random() * choices.length)
    return { ...topic, choices: [...choices.slice(start), ...choices.slice(0, start)] }
  }))
  return results.flatMap((result) => result.status === 'fulfilled' && result.value ? [result.value] : [])
}

function ChatSuggestions({ onSend }) {
  const [suggestions, setSuggestions] = useState([])
  useEffect(() => {
    let current = true
    loadSuggestions()
      .then((items) => { if (current) setSuggestions(items) })
      .catch(() => {})
    return () => { current = false }
  }, [])

  function skipBrokenImage(title, productId) {
    setSuggestions((items) => items
      .map((item) => item.title === title && item.choices[0].id === productId
        ? { ...item, choices: item.choices.slice(1) }
        : item)
      .filter((item) => item.choices.length > 0))
  }

  if (!suggestions.length) return null
  return (
    <div className="grid grid-cols-1 gap-2.5 pt-1 min-[380px]:grid-cols-2">
      {suggestions.map(({ title, detail, question, choices: [product] }) => (
        <button
          key={title}
          type="button"
          onClick={() => onSend(question(product.name))}
          className="flex min-h-16 items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-left text-ink hover:border-ink/30 hover:bg-blue-50 focus-visible:border-ink/30 focus-visible:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-safe:transition-colors sm:gap-3 sm:px-3"
        >
          <ProductImage
            key={product.id}
            product={product}
            fit="contain"
            decorative
            className="size-9 shrink-0 rounded-md ring-1 ring-slate-200/80 sm:size-11"
            onImageError={() => skipBrokenImage(title, product.id)}
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-tight">{title}</span>
            <span className="mt-1 block text-xs leading-tight text-slate-600">{detail}</span>
          </span>
          <ArrowUpRight size={14} className="hidden shrink-0 sm:block" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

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
  const { addItem, addingProductIds } = useCart()
  const adding = addingProductIds.has(product.id)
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
        aria-disabled={adding}
        aria-busy={adding}
        onClick={() => !adding && addItem(product, 1)}
        className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-ink px-2.5 text-xs font-semibold text-white hover:bg-ink-soft aria-busy:cursor-wait"
        aria-label={`${adding ? 'Đang thêm' : 'Thêm'} ${product.name} vào giỏ hàng`}
      >
        {adding ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />} Giỏ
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

export default function ChatWidget({ footerRef }) {
  const [open, setOpen] = useState(false)
  const [overFooter, setOverFooter] = useState(false)
  const [{ conversationId, messages }, setChat] = useState(loadSaved)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState(null) // ai | fallback | offline | null
  const messagesRef = useRef(null)
  const inputRef = useRef(null)
  const launcherRef = useRef(null)

  useEffect(() => {
    const footer = footerRef?.current
    const launcher = launcherRef.current
    if (!footer || !launcher) return

    const updateLauncherTheme = () => {
      const button = launcher.getBoundingClientRect()
      const { top, bottom } = footer.getBoundingClientRect()
      const midpoint = button.top + button.height / 2
      setOverFooter(button.height > 0 && midpoint >= top && midpoint < bottom)
    }

    updateLauncherTheme()
    window.addEventListener('scroll', updateLauncherTheme, { passive: true })
    window.addEventListener('resize', updateLauncherTheme)
    const layoutObserver = new ResizeObserver(updateLauncherTheme)
    layoutObserver.observe(footer.parentElement)
    layoutObserver.observe(launcher)

    return () => {
      window.removeEventListener('scroll', updateLauncherTheme)
      window.removeEventListener('resize', updateLauncherTheme)
      layoutObserver.disconnect()
    }
  }, [footerRef])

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
    if (!window.matchMedia('(pointer: fine)').matches) return
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 150)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    const thread = messagesRef.current
    if (!thread) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    thread.scrollTo({ top: thread.scrollHeight, behavior })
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
        if (window.matchMedia('(pointer: fine)').matches) {
          inputRef.current?.focus({ preventScroll: true })
        }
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
          className="chat-pop fixed inset-x-3 bottom-3 top-3 z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[700px] sm:max-h-[calc(100dvh-7.5rem)] sm:w-[520px]"
          aria-label="Trợ lý tư vấn AI"
        >
          <header className="flex shrink-0 items-center gap-3 bg-ink px-4 py-3 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <Bot size={22} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-semibold">Trợ lý AI · VPP Store</p>
              <ModeBadge status={status} />
            </div>
            <button type="button" onClick={reset} disabled={sending} className="rounded-lg p-2 hover:bg-white/15 disabled:opacity-50" title="Cuộc trò chuyện mới" aria-label="Cuộc trò chuyện mới">
              <RotateCcw size={17} />
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-white/15" aria-label="Đóng khung chat">
              <X size={19} />
            </button>
          </header>

          <div ref={messagesRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50 px-3 py-4 [scrollbar-gutter:stable] sm:px-5" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] ${m.role === 'user' ? '' : 'w-full'}`}>
                  <div
                    className={`inline-block max-w-full wrap-anywhere rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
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

            {onlyWelcome && !sending && <ChatSuggestions onSend={send} />}

            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                  <span className="mr-1">Trợ lý đang trả lời…</span>
                  {[0, 1, 2].map((i) => (
                    <span key={i} aria-hidden="true" className="typing-dot size-1.5 rounded-full bg-slate-400" style={{ animationDelay: `${i * 0.16}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="shrink-0 border-t border-slate-200 bg-white p-3 sm:px-5"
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
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${open ? 'hidden sm:flex' : 'flex'} fixed bottom-5 right-4 z-40 items-center gap-2 rounded-full px-4 py-3 shadow-[0_16px_40px_-12px_rgba(27,42,74,0.65)] motion-safe:transition-colors motion-safe:duration-200 sm:bottom-6 sm:right-6 sm:py-3.5 ${overFooter ? 'bg-white text-ink hover:bg-blue-50' : 'bg-ink text-white hover:bg-ink-soft'}`}
        aria-label={open ? 'Đóng trợ lý AI' : 'Mở chat AI'}
      >
        {open ? (
          <X size={22} />
        ) : (
          <>
            <span className={`relative flex h-8 w-8 items-center justify-center rounded-full motion-safe:transition-colors motion-safe:duration-200 ${overFooter ? 'bg-ink/10' : 'bg-white/15'}`}>
              <Sparkles size={16} />
            </span>
            <span className="pr-1 text-sm font-semibold tracking-wide">Chat AI</span>
          </>
        )}
      </button>
    </>
  )
}
