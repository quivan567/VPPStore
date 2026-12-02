// Kiem tra nhanh backend da cai dat nhung endpoint nao trong docs/api-contract.md.
//
// Chay (can backend dang chay, Node 18+):
//   node scripts/check-api.mjs                 # backend o http://localhost:8080
//   node scripts/check-api.mjs http://host:8080
//   node scripts/check-api.mjs --strict        # thoat voi ma 1 neu con thieu/loi (dung cho CI)
//
// Cach hoat dong: dang nhap admin + khach, goi tung endpoint voi du lieu KHONG hop le hoac id khong ton tai
// (999999) nen khong lam thay doi du lieu that. Endpoint chua viet -> Spring tra 404 mac dinh / 405.
//   [OK]    endpoint da co (tra ve 2xx/4xx nghiep vu binh thuong)
//   [THIEU] endpoint chua duoc cai dat
//   [LOI]   endpoint co nhung tra 5xx hoac sai phan quyen so voi ky vong

const args = process.argv.slice(2)
const strict = args.includes('--strict')
const BASE = (args.find((a) => a.startsWith('http')) ?? process.env.API_URL ?? 'http://localhost:8080').replace(/\/$/, '')
const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@vpp.vn', password: process.env.ADMIN_PASSWORD ?? 'Admin@123' }
const CUSTOMER = { email: process.env.CUSTOMER_EMAIL ?? 'an@gmail.com', password: process.env.CUSTOMER_PASSWORD ?? 'Customer@123' }

const color = process.stdout.isTTY && !process.env.NO_COLOR
const paint = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s)
const green = (s) => paint(32, s)
const red = (s) => paint(31, s)
const yellow = (s) => paint(33, s)
const bold = (s) => paint(1, s)
const dim = (s) => paint(2, s)

class Client {
  cookie = ''
  async call(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual',
    })
    for (const c of res.headers.getSetCookie?.() ?? []) {
      if (c.startsWith('JSESSIONID=')) this.cookie = c.split(';')[0]
    }
    const text = await res.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      /* khong phai JSON */
    }
    return { status: res.status, json, text }
  }
}

/** Endpoint chua co: 405, hoac 404 do Spring tra mac dinh (co timestamp/error, khong co "message" nghiep vu). */
function isMissing({ status, json, text }) {
  if (status === 405) return true
  if (status === 404) return !json || (json.timestamp !== undefined && json.error !== undefined) || text === ''
  return false
}

const anon = new Client()
const customer = new Client()
const admin = new Client()

// [ten nhom, [ [client, method, path, body?, expectedStatus?, ghi chu?] ... ] ]
const groups = [
  ['Co san - Xac thuc & ho so (da xong)', [
    [anon, 'POST', '/api/auth/register', {}],
    [anon, 'POST', '/api/auth/login', {}],
    [customer, 'GET', '/api/auth/me'],
    [anon, 'POST', '/api/auth/logout'],
    [customer, 'GET', '/api/users/me'],
    [customer, 'PUT', '/api/users/me', {}],
  ]],
  ['Co san - San pham & loai cong khai, chatbot (da xong)', [
    [anon, 'GET', '/api/products'],
    [anon, 'GET', '/api/products/1'],
    [anon, 'GET', '/api/categories'],
    [anon, 'GET', '/api/chat/status'],
  ]],
  ['Co san - Phan quyen (da xong)', [
    [anon, 'GET', '/api/admin/dashboard', undefined, 401, 'chua dang nhap'],
    [customer, 'GET', '/api/admin/dashboard', undefined, 403, 'khach vao khu admin'],
    [anon, 'GET', '/api/orders/my', undefined, 401, 'chua dang nhap'],
    [anon, 'GET', '/api/notifications', undefined, 401, 'chua dang nhap'],
    [admin, 'GET', '/api/admin/dashboard', undefined, 200, 'admin'],
  ]],
  ['Phan A - Thong bao khach', [
    [customer, 'GET', '/api/notifications'],
    [customer, 'GET', '/api/notifications/unread-count'],
    [customer, 'POST', '/api/notifications/read-all'],
  ]],
  ['Phan A - Ma giam gia khach', [
    [anon, 'GET', '/api/coupons/available', undefined, 401, 'chua dang nhap'],
    [customer, 'GET', '/api/coupons/available'],
  ]],
  ['Phan A - Gio hang', [
    [customer, 'DELETE', '/api/cart'],
    [customer, 'GET', '/api/cart'],
    [customer, 'POST', '/api/cart/items', { productId: 999999, quantity: 1 }],
    [customer, 'PATCH', '/api/cart/items/999999', { quantity: 1 }],
    [customer, 'DELETE', '/api/cart/items/999999'],
  ]],
  ['Phan A - Dat hang & don cua toi', [
    [customer, 'POST', '/api/orders/checkout', {}],
    [customer, 'GET', '/api/orders/my'],
    [customer, 'GET', '/api/orders/my/999999'],
  ]],
  ['Phan B - Admin san pham', [
    [admin, 'GET', '/api/admin/products'],
    [admin, 'GET', '/api/admin/products/1'],
    [admin, 'POST', '/api/admin/products', {}],
    [admin, 'PUT', '/api/admin/products/999999', {}],
    [admin, 'PATCH', '/api/admin/products/999999/status', { status: true }],
    [admin, 'DELETE', '/api/admin/products/999999'],
  ]],
  ['Phan B - Admin loai san pham', [
    [admin, 'GET', '/api/admin/categories'],
    [admin, 'GET', '/api/admin/categories/1'],
    [admin, 'POST', '/api/admin/categories', {}],
    [admin, 'PUT', '/api/admin/categories/999999', {}],
    [admin, 'PATCH', '/api/admin/categories/999999/status', { status: true }],
    [admin, 'DELETE', '/api/admin/categories/999999'],
  ]],
  ['Phan C - Admin don hang', [
    [admin, 'GET', '/api/admin/orders'],
    [admin, 'GET', '/api/admin/orders/1'],
    [admin, 'PATCH', '/api/admin/orders/999999/status', { orderStatus: 'CONFIRMED' }],
    [admin, 'PATCH', '/api/admin/orders/999999/items/999999', { quantity: 1 }],
  ]],
  ['Phan D - Admin tai khoan', [
    [admin, 'GET', '/api/admin/users'],
    [admin, 'GET', '/api/admin/users/1'],
    [admin, 'PUT', '/api/admin/users/999999', {}],
    [admin, 'DELETE', '/api/admin/users/999999'],
  ]],
  ['Co san - User Tracking (da xong; khong thu /demo va DELETE vi se doi du lieu)', [
    [anon, 'POST', '/api/tracking', {}, 204],
    [anon, 'GET', '/api/admin/tracking/summary', undefined, 401, 'chua dang nhap'],
    [admin, 'GET', '/api/admin/tracking/summary', undefined, 200],
    [admin, 'GET', '/api/admin/tracking/events', undefined, 200],
  ]],
]

async function login(client, account, label) {
  const r = await client.call('POST', '/api/auth/login', account)
  if (r.status !== 200) {
    console.error(red(`Khong dang nhap duoc ${label} (${account.email}) - HTTP ${r.status}. Da nap database/seed-demo-accounts.sql chua?`))
    process.exit(2)
  }
}

async function main() {
  try {
    await anon.call('GET', '/api/categories')
  } catch {
    console.error(red(`Khong ket noi duoc backend tai ${BASE}. Hay chay backend (va MariaDB) truoc.`))
    process.exit(2)
  }
  await login(admin, ADMIN, 'admin')
  await login(customer, CUSTOMER, 'khach hang')

  console.log(bold(`Kiem tra API tai ${BASE}\n`))
  const total = { ok: 0, missing: 0, error: 0 }
  const missingList = []

  for (const [name, endpoints] of groups) {
    console.log(bold(name))
    for (const [client, method, path, body, expected, note] of endpoints) {
      let result
      try {
        result = await client.call(method, path, body)
      } catch (e) {
        result = { status: 0, json: null, text: String(e) }
      }
      let kind
      if (expected !== undefined) kind = result.status === expected ? 'ok' : 'error'
      else if (isMissing(result)) kind = 'missing'
      else if (result.status >= 500 || result.status === 0) kind = 'error'
      else kind = 'ok'

      total[kind]++
      const tag = kind === 'ok' ? green('[OK]   ') : kind === 'missing' ? yellow('[THIEU]') : red('[LOI]  ')
      const extra = kind === 'error' && expected !== undefined ? `ky vong ${expected}, nhan ${result.status}` : `HTTP ${result.status}`
      console.log(`  ${tag} ${method.padEnd(6)} ${path.padEnd(42)} ${dim(extra + (note ? ` - ${note}` : ''))}`)
      if (kind === 'missing') missingList.push(`${method} ${path}`)
    }
    console.log()
  }

  const all = total.ok + total.missing + total.error
  console.log(bold('Tong ket: ') + `${green(total.ok + ' co')} / ${yellow(total.missing + ' thieu')} / ${red(total.error + ' loi')}  (tong ${all} endpoint)`)
  if (total.error > 0) console.log(dim('[LOI] = tra 5xx (xem log backend) hoac sai ma phan quyen.'))
  if (strict && (total.missing > 0 || total.error > 0)) process.exit(1)
}

main()
