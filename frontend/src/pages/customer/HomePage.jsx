import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Backpack, Bot, FolderOpen, PackageCheck, PackageSearch, Printer, RotateCcw, Wallet } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import ProductGridSkeleton from '../../components/ProductGridSkeleton'
import { ErrorState } from '../../components/ui'
import { SHOP_NAME, storeCategoryName } from '../../utils/constants'
import BannerCarousel from './BannerCarousel'

const CATEGORY_GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5'
const FEATURED_GRID = 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'

// Anh tu Unsplash (giay phep Unsplash), luu san trong public/images de demo khong can mang
const CATEGORY_IMAGES = {
  'Bút viết': '/images/cat-pen.jpg',
  'Vở - Sổ tay': '/images/cat-notebook.jpg',
  'Giấy': '/images/cat-paper.jpg',
  'Dụng cụ học tập': '/images/cat-school.jpg',
  'Dụng cụ văn phòng': '/images/cat-office.jpg',
}

const SHOP_SHORTCUTS = [
  {
    icon: Backpack,
    label: 'Đồ dùng đi học',
    category: 'Dụng cụ học tập',
    fallbackQuery: 'học',
  },
  {
    icon: Printer,
    label: 'Giấy in A4',
    category: 'Giấy',
    query: 'giấy in A4',
  },
  {
    icon: FolderOpen,
    label: 'Sắp xếp hồ sơ',
    category: 'Dụng cụ văn phòng',
    query: 'tài liệu',
  },
]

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

  const categories = cats.data ?? []
  const notebookCat = categories.find((category) => category.name === 'Vở - Sổ tay')

  // Link "/#about": doi du lieu phia tren tai xong roi moi cuon, neu khong vi tri bi lech
  const location = useLocation()
  const ready = !cats.loading && !featured.loading
  useEffect(() => {
    if (location.hash === '#about' && ready) document.getElementById('about')?.scrollIntoView()
  }, [location.key, location.hash, ready])

  return (
    <div>
      <Container className="pt-3 sm:pt-5">
        <h1 className="sr-only">VPP Store – Văn phòng phẩm cho mỗi ngày</h1>
        <BannerCarousel categories={categories} />
        <img
          src="/banners/canh-bao-lua-dao.webp"
          alt="Cảnh báo lừa đảo mạo danh shipper. Chỉ thanh toán khi nhận hàng, bảo vệ số điện thoại và tránh bấm vào đường dẫn lạ."
          width={1920}
          height={300}
          decoding="async"
          className="mt-2.5 block h-auto w-full rounded-xl sm:mt-3"
        />
      </Container>

      <section className="pt-4 pb-1 sm:pt-5" aria-labelledby="shop-shortcuts-heading">
        <Container className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="shop-shortcuts-heading" className="text-sm font-bold text-ink">Mua theo nhu cầu</h2>
          <div className="flex flex-wrap gap-2">
            {SHOP_SHORTCUTS.map(({ icon: Icon, label, category, query, fallbackQuery }) => {
              const match = categories.find((item) => item.name === category)
              const params = new URLSearchParams()
              if (match) params.set('categoryId', String(match.id))
              if (query) params.set('q', query)
              else if (!match) params.set('q', fallbackQuery)

              return (
                <Link
                  key={label}
                  to={`/products?${params}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#e5dfd3] bg-[#faf7ef] px-3 text-sm font-semibold text-[#172a50] transition hover:border-[#c6bca8] hover:bg-[#eee8da] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Icon size={15} aria-hidden="true" />
                  {label}
                </Link>
              )
            })}
          </div>
        </Container>
      </section>

      {/* Benefits */}
      <section className="py-4">
        <Container className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card flex flex-col items-start gap-2 p-3 sm:flex-row sm:gap-3 sm:p-4">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-ink">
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
      <section className="py-8 sm:py-10">
        <Container>
          <div className="mb-5">
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Danh mục sản phẩm</h2>
          </div>
          {cats.loading ? (
            <>
              <span role="status" className="sr-only">Đang tải danh mục…</span>
              <div className={CATEGORY_GRID} aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="card overflow-hidden motion-safe:animate-pulse">
                    <div className="aspect-[16/10] bg-slate-100" />
                    <div className="mx-auto my-4 h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            </>
          ) : cats.error ? (
            <ErrorState message={cats.error} onRetry={cats.reload} />
          ) : (
            <div className={CATEGORY_GRID}>
              {categories.map((c) => (
                <Link key={c.id} to={`/products?categoryId=${c.id}`} className="card group overflow-hidden text-center transition hover:border-blue-400">
                  <div className="overflow-hidden bg-paper">
                    <img
                      src={CATEGORY_IMAGES[c.name] ?? '/images/cat-notebook.jpg'}
                      alt=""
                      className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <p className="p-3 text-sm font-bold text-ink">{storeCategoryName(c.name)}</p>
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Featured products */}
      <section className="py-8 sm:py-10">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="text-3xl font-bold text-ink sm:text-4xl">Gợi ý cho bạn</h2>
            <Link to="/products" className="shrink-0 text-sm font-semibold text-ink hover:underline">
              Xem tất cả
            </Link>
          </div>
          {featured.loading ? (
            <>
              <span role="status" className="sr-only">Đang tải sản phẩm gợi ý…</span>
              <ProductGridSkeleton count={8} className={FEATURED_GRID} />
            </>
          ) : featured.error ? (
            <ErrorState message={featured.error} onRetry={featured.reload} />
          ) : (
            <div className={FEATURED_GRID}>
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
                Xem danh mục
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
      <section id="about" className="scroll-mt-[var(--store-header-clearance)] bg-paper py-14">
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
              Xem sản phẩm
            </Link>
          </div>
        </Container>
      </section>

      {/* CTA chatbot */}
      <section className="border-t border-slate-200/70 bg-white py-10">
        <Container className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-ink">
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
