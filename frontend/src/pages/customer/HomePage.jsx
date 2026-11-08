import { Link } from 'react-router-dom'
import { ArrowRight, Gift, Globe2, PackageCheck, Sparkles, Star, Truck } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import { ErrorState, Spinner } from '../../components/ui'
import { SHOP_NAME } from '../../utils/constants'

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1400&q=80'
const ABOUT_IMAGE =
  'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1200&q=80'
const PROMO_BLUE =
  'https://images.unsplash.com/photo-1513542789411-8a053ce2ac63?auto=format&fit=crop&w=1200&q=80'
const PROMO_GIFT =
  'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80'

const CATEGORY_IMAGES = {
  'Bút viết': 'https://images.unsplash.com/photo-1583485088034-697b5bc36b63?auto=format&fit=crop&w=600&q=80',
  'Vở - Sổ tay': 'https://images.unsplash.com/photo-1531346680769-a1d79b57de5c?auto=format&fit=crop&w=600&q=80',
  'Giấy': 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=600&q=80',
  'Dụng cụ học tập': 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=600&q=80',
  'Dụng cụ văn phòng': 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=600&q=80',
}

const BENEFITS = [
  { icon: Globe2, title: 'Giao hàng toàn quốc', desc: 'Ship nhanh đến mọi tỉnh thành' },
  { icon: Sparkles, title: 'Tuyển chọn kỹ lưỡng', desc: 'Sản phẩm đẹp, dùng bền lâu' },
  { icon: Truck, title: 'Nhận hàng nhanh', desc: 'Đặt hôm nay, giao sớm' },
  { icon: Gift, title: 'Gói quà tinh tế', desc: 'Phù hợp tặng bạn bè, đồng nghiệp' },
]

const REVIEWS = [
  {
    name: 'Minh Anh',
    quote: 'Sổ tay đẹp, giấy viết êm. Mình đặt lần nào cũng đóng gói rất cẩn thận.',
    role: 'Sinh viên thiết kế',
  },
  {
    name: 'Hoàng Nam',
    quote: 'Trợ lý AI gợi ý đúng nhu cầu văn phòng mới. Tiết kiệm khá nhiều thời gian chọn đồ.',
    role: 'Nhân viên văn phòng',
  },
  {
    name: 'Thu Hà',
    quote: 'Màu sắc dịu, cảm giác cầm rất thích. Sẽ quay lại mua thêm cho góc học tập.',
    role: 'Giáo viên',
  },
]

const BLOGS = [
  {
    title: '5 cách sắp bàn học gọn mà vẫn có cảm hứng',
    tag: 'Góc học tập',
    image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Chọn bút mực phù hợp cho viết nhật ký mỗi ngày',
    tag: 'Hướng dẫn',
    image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Quà nhỏ ý nghĩa cho đồng nghiệp cuối năm',
    tag: 'Gợi ý quà',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
  },
]

function Container({ children, className = '' }) {
  return <div className={`mx-auto max-w-7xl px-4 ${className}`}>{children}</div>
}

export default function HomePage() {
  const cats = useAsync(() => catalogApi.categories(), [])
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

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-paper">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.9),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(232,238,243,0.8),transparent_40%)]" />
        <Container className="relative grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div className="fade-up max-w-xl">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">Văn phòng phẩm tinh tế</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.15] text-ink sm:text-5xl lg:text-[3.4rem]">
              Khơi nguồn cảm hứng từ những món nhỏ mỗi ngày
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Bộ sưu tập bút, sổ tay và dụng cụ được chọn lọc — đẹp để dùng, dễ để yêu.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary rounded-md px-6 py-3">
                Khám phá ngay <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('chat:open'))}
                className="btn-secondary rounded-md px-6 py-3"
              >
                Hỏi trợ lý AI
              </button>
            </div>
          </div>
          <div className="fade-up fade-up-delay-1 relative">
            <div className="float-soft overflow-hidden rounded-[1.75rem] shadow-[0_30px_60px_-30px_rgba(27,42,74,0.45)]">
              <img src={HERO_IMAGE} alt="Góc bàn viết với sổ tay và bút" className="aspect-[4/3] w-full object-cover" />
            </div>
          </div>
        </Container>
      </section>

      {/* Benefits */}
      <section className="border-y border-slate-200/80 bg-white">
        <Container className="grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-ink">
                <Icon size={18} strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
              </div>
            </div>
          ))}
        </Container>
      </section>

      {/* Categories */}
      <section className="bg-white py-14">
        <Container>
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Bạn đang tìm điều gì?</h2>
            <p className="mt-2 text-sm text-slate-500">Khám phá theo nhu cầu học tập, sáng tạo và làm việc</p>
          </div>
          {cats.loading ? (
            <Spinner />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {(cats.data ?? []).map((c) => (
                <Link key={c.id} to={`/products?categoryId=${c.id}`} className="group text-center">
                  <div className="overflow-hidden rounded-2xl bg-paper">
                    <img
                      src={CATEGORY_IMAGES[c.name] ?? CATEGORY_IMAGES['Vở - Sổ tay']}
                      alt={c.name}
                      className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-ink">{c.name}</p>
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Featured products */}
      <section className="bg-paper py-14">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Những món nhỏ được yêu thích</h2>
              <p className="mt-2 text-sm text-slate-500">Được chọn nhiều nhất trong tuần này</p>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-medium text-ink hover:underline sm:inline-flex">
              Xem tất cả <ArrowRight size={15} />
            </Link>
          </div>
          {newest.loading ? (
            <Spinner />
          ) : newest.error ? (
            <ErrorState message={newest.error} onRetry={newest.reload} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {(newest.data?.content ?? []).map((p, i) => (
                <ProductCard key={p.id} product={p} badge={i < 2 ? 'Bán chạy' : i === 2 ? 'Mới' : null} />
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Promo banners */}
      <section className="bg-white py-14">
        <Container className="grid gap-4 lg:grid-cols-5">
          <Link
            to="/products"
            className="group relative overflow-hidden rounded-3xl lg:col-span-3"
          >
            <img src={PROMO_BLUE} alt="Bộ sưu tập sắc xanh" className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-105 lg:aspect-[2/1]" />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-ink/35 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <h3 className="font-display text-3xl font-semibold text-white">Sắc xanh bình yên</h3>
              <p className="mt-1 max-w-sm text-sm text-white/80">Bộ sưu tập sổ tay và bút tông xanh dịu mắt</p>
              <span className="mt-4 inline-flex w-fit items-center gap-1 rounded-md bg-white px-4 py-2 text-sm font-semibold text-ink">
                Khám phá <ArrowRight size={14} />
              </span>
            </div>
          </Link>
          <Link to="/products?sort=price_asc" className="group relative overflow-hidden rounded-3xl lg:col-span-2">
            <img src={PROMO_GIFT} alt="Quà tặng nhỏ" className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-105 lg:aspect-auto lg:h-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <h3 className="font-display text-2xl font-semibold text-white">Quà nhỏ, ý nghĩa lớn</h3>
              <p className="mt-1 text-sm text-white/80">Gợi ý món quà dưới 100k</p>
            </div>
          </Link>
        </Container>
      </section>

      {/* About */}
      <section id="about" className="bg-paper py-14">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl">
            <img src={ABOUT_IMAGE} alt="Viết tay trên sổ" className="aspect-[4/3] w-full object-cover" />
          </div>
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-slate-500">Về chúng tôi</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Không chỉ là giấy bút...</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {SHOP_NAME} tin rằng những món văn phòng phẩm nhỏ có thể làm ngày học và ngày làm việc trở nên dễ chịu hơn.
              Chúng mình tuyển chọn từng sản phẩm với tiêu chí: đẹp, bền, và dễ dùng mỗi ngày.
            </p>
            <Link to="/products" className="btn-primary mt-6 rounded-md px-5">
              Tìm hiểu thêm <ArrowRight size={15} />
            </Link>
          </div>
        </Container>
      </section>

      {/* Reviews */}
      <section className="bg-white py-14">
        <Container>
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Khách hàng nói gì?</h2>
            <p className="mt-2 text-sm text-slate-500">Những lời nhắn dễ thương sau mỗi đơn hàng</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {REVIEWS.map((r) => (
              <figure key={r.name} className="rounded-3xl border border-slate-200/70 bg-paper p-6">
                <div className="flex gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" />
                  ))}
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed text-slate-700">“{r.quote}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
                    {r.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </Container>
      </section>

      {/* Blog */}
      <section className="bg-paper py-14">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Ghé góc cảm hứng</h2>
              <p className="mt-2 text-sm text-slate-500">Ý tưởng nhỏ cho không gian học và làm việc</p>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {BLOGS.map((b) => (
              <article key={b.title} className="group">
                <div className="overflow-hidden rounded-2xl">
                  <img src={b.image} alt={b.title} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                </div>
                <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{b.tag}</p>
                <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-ink">{b.title}</h3>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-ink/80">
                  Đọc thêm <ArrowRight size={14} />
                </span>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Soft CTA before footer */}
      <section className="border-t border-slate-200/70 bg-white py-10">
        <Container className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-ink">
              <PackageCheck size={20} />
            </span>
            <div>
              <p className="font-semibold text-ink">Chưa biết chọn gì?</p>
              <p className="text-sm text-slate-500">Trợ lý AI sẽ gợi ý sản phẩm phù hợp trong vài giây.</p>
            </div>
          </div>
          <button type="button" onClick={() => window.dispatchEvent(new Event('chat:open'))} className="btn-primary rounded-md px-5">
            Chat với AI ngay
          </button>
        </Container>
      </section>
    </div>
  )
}
