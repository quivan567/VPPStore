import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PROMOTION_PATH } from '../../utils/constants'

const BANNERS = [
  { image: 'bts-moi.webp', title: 'Bộ sưu tập bút viết', category: 'Bút viết' },
  { image: 'giay-in.webp', title: 'Giấy in chính hãng', category: 'Giấy' },
  { image: 'tien-ich-vuot-troi.webp', title: 'Tiện ích văn phòng', category: 'Dụng cụ văn phòng' },
  { image: 'may-tinh-cam-tay.webp', title: 'Máy tính và dụng cụ học tập', category: 'Dụng cụ học tập' },
  { image: 'but-giang-sinh.webp', title: 'Bút viết mùa Giáng Sinh', category: 'Bút viết' },
  { image: 'out-let.webp', title: 'Sản phẩm giá tốt', to: PROMOTION_PATH },
]
const ROTATION_INTERVAL_MS = 7000

function changeBanner(slide, next) {
  return next === slide.active ? slide : { active: next, previous: slide.active }
}

function bannerLink(banner, categories) {
  if (banner.to) return banner.to
  const params = new URLSearchParams()
  const category = categories.find(({ name }) => name === banner.category)
  if (category) params.set('categoryId', String(category.id))
  return params.size ? `/products?${params}` : '/products'
}

export default function BannerCarousel({ categories }) {
  const [{ active, previous }, setSlide] = useState({ active: 0, previous: null })
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hovered, setHovered] = useState(false)
  const [keyboardFocused, setKeyboardFocused] = useState(false)
  const [imageStates, setImageStates] = useState({})
  const touchStart = useRef(null)
  const swiped = useRef(false)
  const banner = BANNERS[active]
  const destination = bannerLink(banner, categories)
  const playing = !reducedMotion && !hovered && !keyboardFocused
  const failedAll = BANNERS.every((_, index) => imageStates[index] === 'failed')

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = (event) => setReducedMotion(event.matches)
    preference.addEventListener('change', updateMotionPreference)
    return () => preference.removeEventListener('change', updateMotionPreference)
  }, [])

  useEffect(() => {
    if (imageStates[active] !== 'failed') return
    const next = BANNERS.findIndex((_, index) => imageStates[index] === 'ready')
    if (next >= 0) setSlide({ active: next, previous: null })
  }, [active, imageStates])

  useEffect(() => {
    if (!playing || imageStates[active] !== 'ready') return
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setSlide((slide) => nextReadySlide(slide, 1, imageStates))
      }
    }, ROTATION_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [active, imageStates, playing])

  function step(direction) {
    setSlide((slide) => nextReadySlide(slide, direction, imageStates))
  }

  return (
    <section
      aria-label="Banner nổi bật"
      aria-roledescription="băng chuyền"
      className="relative isolate overflow-hidden rounded-2xl bg-[#17233b] shadow-sm max-sm:pb-7"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setHovered(false)
      }}
      onFocusCapture={(event) => setKeyboardFocused(event.target.matches(':focus-visible'))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocused(false)
      }}
    >
      <Link
        to={failedAll ? '/products' : destination}
        aria-label={failedAll ? 'Khám phá sản phẩm' : `Xem sản phẩm: ${banner.title}`}
        className="relative isolate block aspect-[16/5] touch-pan-y overflow-hidden bg-[#17233b] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        onPointerDown={(event) => {
          swiped.current = false
          touchStart.current = event.pointerType === 'touch' ? event.clientX : null
          if (touchStart.current !== null) event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerUp={(event) => {
          if (touchStart.current === null) return
          const distance = event.clientX - touchStart.current
          touchStart.current = null
          if (Math.abs(distance) < 44) return
          swiped.current = true
          step(distance < 0 ? 1 : -1)
        }}
        onPointerCancel={() => { touchStart.current = null }}
        onClick={(event) => {
          if (swiped.current && event.detail > 0) event.preventDefault()
        }}
      >
        {failedAll && <span className="absolute inset-0 grid place-items-center px-4 text-center text-sm font-semibold text-white">Khám phá sản phẩm</span>}
        {BANNERS.map(({ image }, index) => (index === 0 || imageStates[0]) && (
          <img
            key={image}
            src={`/banners/${image}`}
            alt=""
            draggable={false}
            fetchPriority={index === 0 ? 'high' : 'low'}
            decoding={index === 0 ? 'auto' : 'async'}
            onLoad={() => setImageStates((states) => ({ ...states, [index]: 'ready' }))}
            onError={() => setImageStates((states) => ({ ...states, [index]: 'failed' }))}
            className="banner-carousel-image absolute inset-0 h-full w-full bg-[#17233b] object-contain"
            data-active={index === active && imageStates[index] === 'ready'}
            data-previous={index === previous}
          />
        ))}
      </Link>

      {!failedAll && <div role="group" aria-label="Chọn banner" className="absolute bottom-0 left-1/2 z-20 flex -translate-x-1/2 items-center rounded-full sm:bottom-3 sm:bg-slate-950/70 sm:px-1.5">
        {BANNERS.map(({ image, title }, index) => imageStates[index] !== 'failed' && (
          <button
            key={image}
            type="button"
            aria-current={index === active ? 'true' : undefined}
            aria-label={`Banner ${index + 1}: ${title}`}
            disabled={imageStates[index] !== 'ready'}
            className="group grid h-7 w-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white disabled:opacity-45 sm:w-7"
            onClick={() => setSlide((slide) => changeBanner(slide, index))}
          >
            <span aria-hidden="true" className={`h-2 rounded-full motion-safe:transition-[width,background-color] ${index === active ? 'w-4 bg-white' : 'w-2 bg-white/60 group-hover:bg-white'}`} />
          </button>
        ))}
      </div>}
      {imageStates[active] === 'ready' && <p className="sr-only" aria-live={playing ? 'off' : 'polite'}>{banner.title}</p>}
    </section>
  )
}

function nextReadySlide(slide, direction, imageStates) {
  for (let offset = 1; offset < BANNERS.length; offset++) {
    const next = (slide.active + direction * offset + BANNERS.length) % BANNERS.length
    if (imageStates[next] === 'ready') return changeBanner(slide, next)
  }
  return slide
}
