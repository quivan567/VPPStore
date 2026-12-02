// Phuong an du phong HOAN TOAN o frontend: dung khi khong goi duoc backend chatbot (backend tat / mat mang).
// Logic tuong tu KeywordSearch.java o backend: bo dau, bo tu dung, nhan dien gia ("duoi 50k"), cham diem tu khoa.
import { catalogApi } from '../../api'
import { formatMoney, normalizeText } from '../../utils/format'

const STOP = new Set(
  ('toi minh ban muon can tim mua cho co khong la gi nao cua hang nhung cac goi y san pham loai duoi tren gia re tot nhat ' +
    'voi va hay giup xin vui long dung de o tai k nghin ngan dong vnd trieu tu den khoang mot nhieu it').split(' '),
)
const GREETINGS = new Set(['xin chao', 'chao', 'hello', 'hi', 'alo', 'chao ban'])
const MAX_RE = /(?:duoi|<|toi da|khong qua|re hon|nho hon)\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|tr|trieu|d|dong)?/
const MIN_RE = /(?:tren|>|toi thieu|it nhat|lon hon)\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|tr|trieu|d|dong)?/

function parsePrice(re, text) {
  const m = text.match(re)
  if (!m) return null
  const v = parseFloat(m[1].replace(',', '.'))
  const unit = m[2]
  if (!unit) return v < 1000 ? v * 1000 : v
  if (['k', 'nghin', 'ngan'].includes(unit)) return v * 1000
  if (['tr', 'trieu'].includes(unit)) return v * 1_000_000
  return v
}

export async function localAnswer(message) {
  const norm = normalizeText(message)
  if (GREETINGS.has(norm)) {
    return {
      reply: 'Xin chào! Mình là trợ lý của cửa hàng văn phòng phẩm. Bạn đang cần tìm bút, vở, giấy hay dụng cụ văn phòng? Cứ mô tả nhu cầu, mình sẽ gợi ý sản phẩm phù hợp nhé.',
      products: [],
    }
  }
  const page = await catalogApi.products({ size: 60, inStock: true })
  const all = page.content ?? []
  const max = parsePrice(MAX_RE, norm)
  const min = parsePrice(MIN_RE, norm)
  const stripped = norm.replace(MAX_RE, ' ').replace(MIN_RE, ' ')
  const ordered = stripped.split(/[^a-z0-9]+/).filter((t) => t.length >= 2 && !STOP.has(t))
  const tokens = [...new Set(ordered)]
  const hasWord = (text, w) => new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`).test(text)

  const ranked = all
    .filter((p) => p.quantity > 0 && (max == null || p.price <= max) && (min == null || p.price >= min))
    .map((p) => {
      const name = normalizeText(p.name)
      const cat = normalizeText(p.categoryName)
      const desc = normalizeText(p.description)
      let score = 0
      tokens.forEach((t) => {
        if (hasWord(name, t)) score += 3
        if (hasWord(cat, t)) score += 2
        if (hasWord(desc, t)) score += 1
      })
      // thuong cho cum 2 tu lien tiep (vd "so tay")
      for (let i = 0; i + 1 < ordered.length; i++) {
        const phrase = `${ordered[i]} ${ordered[i + 1]}`
        if (name.includes(phrase) || cat.includes(phrase)) score += 5
      }
      return { p, score }
    })
    .filter((s) => tokens.length === 0 || s.score > 0)
    .sort((a, b) => b.score - a.score || a.p.price - b.p.price)
  const top = ranked[0]?.score ?? 0
  const scored = ranked
    .filter((s) => tokens.length === 0 || s.score * 2 >= top)
    .slice(0, 4)
    .map((s) => s.p)

  if (!scored.length) {
    return {
      reply: 'Mình chưa tìm thấy sản phẩm phù hợp với yêu cầu này. Bạn thử mô tả cụ thể hơn, ví dụ: "bút bi xanh", "vở 200 trang" hoặc "giấy A4" nhé.',
      products: [],
    }
  }
  return {
    reply: `Mình tìm được ${scored.length} sản phẩm có thể phù hợp với bạn:\n${scored.map((p) => `• ${p.name} - ${formatMoney(p.price)}`).join('\n')}`,
    products: scored.map((p) => ({ id: p.id, name: p.name, price: p.price, imageUrl: p.imageUrl, categoryName: p.categoryName })),
  }
}
