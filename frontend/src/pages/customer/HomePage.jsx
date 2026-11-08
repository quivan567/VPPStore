import { Link } from 'react-router-dom'
import { ArrowRight, Bot, Truck, ShieldCheck, Wallet } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import { ErrorState, Spinner } from '../../components/ui'
import { CATEGORY_EMOJI } from '../../utils/constants'

const BENEFITS = [
  { icon: Wallet, title: 'Thanh toán khi nhận hàng', desc: 'Kiểm tra hàng rồi mới thanh toán (COD)' },
  { icon: Truck, title: 'Giao hàng nhanh chóng', desc: 'Đặt hôm nay, nhận hàng trong vài ngày' },
  { icon: ShieldCheck, title: 'Sản phẩm chất lượng', desc: 'Thương hiệu uy tín, mô tả rõ ràng' },
  { icon: Bot, title: 'Trợ lý AI tư vấn', desc: 'Hỏi nhanh để chọn đúng sản phẩm' },
]

function Section({ title, to, children }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold text-slate-800">{title}</h2>
        {to && (
          <Link to={to} className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
            Xem tất cả <ArrowRight size={15} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export default function HomePage() {
  const cats = useAsync(() => catalogApi.categories(), [])
  // San pham noi bat: lay xen ke moi loai 1-2 san pham de trang chu da dang
  const newest = useAsync(async () => {
    const page = await catalogApi.products({ size: 60, sort: 'newest' })
    const groups = new Map()
    page.content.forEach((p) => groups.set(p.categoryId, [...(groups.get(p.categoryId) ?? []), p]))
    const mixed = []
    for (let i = 0; mixed.length < 8 && i < 8; i++) {
      groups.forEach((list) => list[i] && mixed.length < 8 && mixed.push(list[i]))
    }
    return { ...page, content: mixed }
  }, [])
  const cheap = useAsync(() => catalogApi.products({ size: 4, sort: 'price_asc' }), [])

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-24 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative max-w-xl">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">Văn phòng phẩm trực tuyến</span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Đủ đầy văn phòng phẩm cho học tập và công việc</h1>
          <p className="mt-3 text-blue-100">Bút, vở, giấy, dụng cụ học tập và văn phòng với giá hợp lý. Đặt hàng dễ dàng, thanh toán khi nhận hàng.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/products" className="btn bg-white text-blue-700 hover:bg-blue-50">
              Mua sắm ngay <ArrowRight size={16} />
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('chat:open'))}
              className="btn border border-white/50 text-white hover:bg-white/10"
            >
              <Bot size={16} /> Hỏi trợ lý AI
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card flex items-center gap-3 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Icon size={22} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">{title}</p>
              <p className="text-xs text-slate-500">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      <Section title="Danh mục sản phẩm">
        {cats.loading ? (
          <Spinner />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {(cats.data ?? []).map((c) => (
              <Link
                key={c.id}
                to={`/products?categoryId=${c.id}`}
                className="card flex flex-col items-center gap-2 p-5 text-center transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <span className="text-4xl" aria-hidden>
                  {CATEGORY_EMOJI[c.name] ?? '🛍️'}
                </span>
                <span className="text-sm font-semibold text-slate-700">{c.name}</span>
              </Link>
            ))}
          </div>
        )}
      </Section>

      <Section title="Sản phẩm nổi bật" to="/products">
        {newest.loading ? (
          <Spinner />
        ) : newest.error ? (
          <ErrorState message={newest.error} onRetry={newest.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {(newest.data?.content ?? []).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Giá tốt hôm nay" to="/products?sort=price_asc">
        {cheap.loading ? (
          <Spinner />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {(cheap.data?.content ?? []).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
