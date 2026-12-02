const vietnamDateTime = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
})

export const formatPromotionTime = (value) => vietnamDateTime.format(new Date(value))

export function salePriceFromPercent(basePrice, percent) {
  const price = Number(basePrice)
  if (!Number.isSafeInteger(price) || price < 2 || !Number.isInteger(percent) || percent < 1 || percent > 99) {
    return null
  }
  return Math.max(1, Math.floor(price * (100 - percent) / 100))
}

export function promotionPricePreview({ item, startsAt, endsAt, enabled, campaignId, campaigns }) {
  if (!(startsAt < endsAt)) return null

  const basePrice = Number(item.basePrice)
  const draftPrice = Number(item.salePrice)
  const validDraft = Number.isInteger(draftPrice) && draftPrice > 0 && draftPrice < basePrice
  const overlaps = campaigns.flatMap((campaign) => {
    if (!campaign.enabled || campaign.id === campaignId) return []
    const start = Math.max(startsAt, Date.parse(campaign.startsAt))
    const end = Math.min(endsAt, Date.parse(campaign.endsAt))
    if (!(start < end)) return []
    const offer = campaign.items.find((candidate) => candidate.productId === item.productId)
    return offer ? [{ id: campaign.id, name: campaign.name, price: Number(offer.salePrice),
      start, end, campaignEnd: Date.parse(campaign.endsAt) }] : []
  })
  const offers = overlaps.filter((offer) => offer.price < basePrice)
  if (enabled && validDraft) {
    offers.push({ id: campaignId ?? Infinity, name: null, price: draftPrice,
      start: startsAt, end: endsAt, campaignEnd: endsAt })
  } else if (enabled && !item.salePrice) {
    return { overlaps, periods: [] }
  }

  const boundaries = [...new Set([startsAt, endsAt, ...offers.flatMap(({ start, end }) => [start, end])])]
    .sort((a, b) => a - b)
  offers.sort((a, b) => a.price - b.price || b.campaignEnd - a.campaignEnd || a.id - b.id)

  const periods = []
  for (let index = 0; index < boundaries.length - 1; index += 1) {
    const start = boundaries[index]
    const end = boundaries[index + 1]
    const winner = offers.find((offer) => offer.start <= start && start < offer.end)
    const last = periods.at(-1)
    if (last && last.winner === winner) {
      last.end = end
    } else {
      periods.push({ start, end, price: winner?.price ?? basePrice, winner })
    }
  }
  return { overlaps, periods }
}
