import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Bot, PackageCheck, PackageSearch, RotateCcw, Wallet } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import { ErrorState, Spinner } from '../../components/ui'
import { SHOP_NAME } from '../../utils/constants'

// Anh tu Unsplash (giay phep Unsplash), luu san trong public/images de demo khong can mang
const CATEGORY_IMAGES = {
  'Bút viết': '/images/cat-pen.jpg',
  'Vở - Sổ tay': '/images/cat-notebook.jpg',
  'Giấy': '/images/cat-paper.jpg',
  'Dụng cụ học tập': '/images/cat-school.jpg',
  'Dụng cụ văn phòng': '/images/cat-office.jpg',
}

const BENEFITS = [
  { icon: Wallet, title: 'Thanh toán khi nhận hàng', desc: 'Không cần thẻ, trả tiền mặt khi nhận (COD)' },
  { icon: PackageSearch, title: 'Kiểm tra trước khi trả tiền', desc: 'Mở hộp xem hàng rồi mới thanh toán' },
  { icon: RotateCcw, title: 'Đổi trả khi lỗi', desc: 'Đổi sản phẩm lỗi do nhà sản xuất' },
  { icon: Bot, title: 'Trợ lý AI tư vấn', desc: 'Mô tả nhu cầu, nhận gợi ý sản phẩm' },
]

function Container({ children, className = '' }) {
  return <div className={`mx-auto max-w-7xl px-4 ${className}`}>{children}</div>
}

const openChat = () => window.dispatchEvent(new Event('chat:open'))

export default function HomePage() {
  const cats = useAsync(() => catalogApi.categories(), [])
  // Lay xen ke moi loai 1-2 san pham de muc goi y da dang
  const featured = useAsync(async () => {
    const page = await catalogApi.products({ size: 60, sort: 'newest' })
    const groups = new Map()
    page.content.forEach((p) => groups.set(p.categoryId, [...(groups.get(p.categoryId) ?? []), p]))
    const mixed = []
    for (let i = 0; mixed.length < 8 && i < 8; i++) {
      groups.forEach((list) => list[i] && mixed.length < 8 && mixed.push(list[i]))
    }
    return mixed
  }, [])

  const notebookCat = (cats.data ?? []).find((c) => c.name === 'Vở - Sổ tay')

  // Link "/#about": doi du lieu phia tren tai xong roi moi cuon, neu khong vi tri bi lech
  const location = useLocation()
  const ready = !cats.loading && !featured.loading
  useEffect(() => {
    if (location.hash === '#about' && ready) document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
  }, [location.key, location.hash, ready])

  return (
    <div>
      {/* Hero */}
      <section className="bg-paper">
        <Container className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div className="fade-up max-w-xl">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">Văn phòng phẩm cho học tập &amp; công việc</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.15] text-ink sm:text-5xl lg:text-[3.4rem]">
              Bút, vở, giấy tốt cho mỗi ngày học và làm việc
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Thương hiệu quen thuộc như Thiên Long, Hồng Hà, Deli, Pentel. Đặt online, thanh toán khi nhận hàng.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary rounded-md px-6 py-3">
                Xem sản phẩm <ArrowRight size={16} />
              </Link>
              <button type="button" onClick={openChat} className="btn-secondary rounded-md px-6 py-3">
                Hỏi trợ lý AI
              </button>
            </div>
          </div>
          <div className="fade-up fade-up-delay-1 overflow-hidden rounded-[1.75rem] shadow-[0_30px_60px_-30px_rgba(27,42,74,0.45)]">
            <img src="/images/hero.jpg" alt="Bút máy viết trên trang giấy kẻ dòng" className="aspect-[4/3] w-full object-cover" />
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
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Danh mục sản phẩm</h2>
            <p className="mt-2 text-sm text-slate-500">Chọn nhanh theo nhu cầu học tập và làm việc</p>
          </div>
          {cats.loading ? (
            <Spinner />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {(cats.data ?? []).map((c) => (
                <Link key={c.id} to={`/products?categoryId=${c.id}`} className="group text-center">
                  <div className="overflow-hidden rounded-2xl bg-paper">
                    <img
                      src={CATEGORY_IMAGES[c.name] ?? '/images/cat-notebook.jpg'}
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
              <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Gợi ý cho bạn</h2>
              <p className="mt-2 text-sm text-slate-500">Mỗi danh mục một vài sản phẩm đang bán</p>
            </div>
            <Link to="/products" className="hidden items-center gap-1 text-sm font-medium text-ink hover:underline sm:inline-flex">
              Xem tất cả <ArrowRight size={15} />
            </Link>
          </div>
          {featured.loading ? (
            <Spinner />
          ) : featured.error ? (
            <ErrorState message={featured.error} onRetry={featured.reload} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {(featured.data ?? []).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Promo banners */}
      <section className="bg-white py-14">
        <Container className="grid gap-4 lg:grid-cols-5">
          <Link
            to={notebookCat ? `/products?categoryId=${notebookCat.id}` : '/products'}
            className="group relative overflow-hidden rounded-3xl lg:col-span-3"
          >
            <img
              src="/images/promo-notebook.jpg"
              alt="Sổ kế hoạch và tách cà phê trên bàn"
              className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-105 lg:aspect-[2/1]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/40 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <h3 className="font-display text-3xl font-semibold text-white">Vở &amp; sổ tay</h3>
              <p className="mt-1 max-w-sm text-sm text-white/80">Vở kẻ ngang, vở ô ly, sổ bìa da cho ghi chép mỗi ngày</p>
              <span className="mt-4 inline-flex w-fit items-center gap-1 rounded-md bg-white px-4 py-2 text-sm font-semibold text-ink">
                Xem danh mục <ArrowRight size={14} />
              </span>
            </div>
          </Link>
          <Link to="/products?sort=price_asc" className="group relative overflow-hidden rounded-3xl lg:col-span-2">
            <img
              src="/images/promo-gift.jpg"
              alt="Những hộp quà nhỏ"
              className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-105 lg:aspect-auto lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
              <h3 className="font-display text-2xl font-semibold text-white">Giá tốt mỗi ngày</h3>
              <p className="mt-1 text-sm text-white/80">Xem sản phẩm từ giá thấp nhất</p>
            </div>
          </Link>
        </Container>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-32 bg-paper py-14">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl">
            <img src="/images/about.jpg" alt="Sổ tay mở trên bàn làm việc" className="aspect-[4/3] w-full object-cover" loading="lazy" />
          </div>
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-slate-500">Về chúng tôi</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">Không chỉ là giấy bút...</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {SHOP_NAME} bán văn phòng phẩm cho học sinh, sinh viên và dân văn phòng: bút, vở, giấy in, dụng cụ học tập
              và dụng cụ văn phòng. Bạn đặt hàng online, kiểm tra hàng khi nhận rồi mới thanh toán.
            </p>
            <Link to="/products" className="btn-primary mt-6 rounded-md px-5">
              Xem sản phẩm <ArrowRight size={15} />
            </Link>
          </div>
        </Container>
      </section>

      {/* CTA chatbot */}
      <section className="border-t border-slate-200/70 bg-white py-10">
        <Container className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-ink">
              <PackageCheck size={20} />
            </span>
            <div>
              <p className="font-semibold text-ink">Chưa biết chọn gì?</p>
              <p className="text-sm text-slate-500">Mô tả nhu cầu, trợ lý AI sẽ gợi ý sản phẩm đang có trong cửa hàng.</p>
            </div>
          </div>
          <button type="button" onClick={openChat} className="btn-primary rounded-md px-5">
            Chat với trợ lý AI
          </button>
        </Container>
      </section>
    </div>
  )
}
