const maxBodySize = 16 * 1024
const rateLimit = new Map()

const jsonResponse = (status, data) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  },
})

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')

function isRateLimited(request) {
  const address = request.headers.get('CF-Connecting-IP') || 'unknown'
  const now = Date.now()
  const windowMs = 60_000
  let record = rateLimit.get(address)

  if (!record || now - record.startedAt >= windowMs) {
    record = { startedAt: now, count: 0 }
    rateLimit.set(address, record)
  }

  record.count += 1
  if (rateLimit.size > 10_000) {
    for (const [key, value] of rateLimit) {
      if (now - value.startedAt >= windowMs) rateLimit.delete(key)
    }
  }

  return record.count > 10
}

async function readOrder(request) {
  const declaredSize = Number(request.headers.get('Content-Length') || 0)
  if (declaredSize > maxBodySize) return { error: 'Request body is too large.', status: 413 }

  const body = await request.text()
  if (new TextEncoder().encode(body).length > maxBodySize) {
    return { error: 'Request body is too large.', status: 413 }
  }

  try {
    return { order: JSON.parse(body) }
  } catch {
    return { error: 'Request body must be valid JSON.', status: 400 }
  }
}

function isValidOrder(order) {
  return order &&
    typeof order.orderId === 'string' &&
    order.orderId.length <= 100 &&
    typeof order.customerName === 'string' &&
    typeof order.customerEmail === 'string' &&
    typeof order.phone === 'string' &&
    Array.isArray(order.seats) &&
    order.seats.length <= 10 &&
    Array.isArray(order.snacks) &&
    order.snacks.length <= 10 &&
    Number.isFinite(Number(order.total)) &&
    Number(order.total) >= 0
}

async function sendTelegramOrder(request, env) {
  const url = new URL(request.url)
  if (request.headers.get('Origin') !== url.origin) {
    return jsonResponse(403, { error: 'Origin is not allowed.' })
  }
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    return jsonResponse(415, { error: 'Content-Type must be application/json.' })
  }
  if (isRateLimited(request)) return jsonResponse(429, { error: 'Too many requests.' })
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    console.error('Telegram runtime variables are not configured.')
    return jsonResponse(503, { error: 'Telegram notifications are not configured.' })
  }

  const parsed = await readOrder(request)
  if (parsed.error) return jsonResponse(parsed.status, { error: parsed.error })
  const order = parsed.order
  if (!isValidOrder(order)) return jsonResponse(400, { error: 'Order notification data is invalid.' })

  const seatLines = order.seats.map((seat) => {
    const place = `${String(seat.seat || '').replace('-', ' ряд · ')} место`
    return `- ${escapeHtml(seat.movieTitle || 'Билет')} · ${escapeHtml(seat.time || '')} · ${escapeHtml(place)} · ${Number(seat.price || 0)} сом`
  })
  const snackLines = order.snacks.map((snack) => {
    const quantity = Math.max(1, Number(snack.quantity || 1))
    return `- ${escapeHtml(snack.name || 'Товар')} × ${quantity} · ${Number(snack.price || 0) * quantity} сом`
  })
  const lines = [
    '<b>Новый заказ в CineMax</b>',
    '',
    `<b>Заказ:</b> ${escapeHtml(order.orderId)}`,
    `<b>Клиент:</b> ${escapeHtml(order.customerName || 'Не указано')}`,
    `<b>Email:</b> ${escapeHtml(order.customerEmail || 'Не указано')}`,
    `<b>Телефон:</b> ${escapeHtml(order.phone || 'Не указан')}`,
  ]
  if (seatLines.length) lines.push('', '<b>Билеты:</b>', ...seatLines)
  if (snackLines.length) lines.push('', '<b>Снеки:</b>', ...snackLines)
  lines.push('', `<b>Итого:</b> ${Number(order.total).toLocaleString('ru-RU')} сом`)

  let telegramResponse
  try {
    telegramResponse = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: lines.join('\n'),
        parse_mode: 'HTML',
      }),
    })
  } catch (error) {
    console.error('Telegram request failed:', error.message)
    return jsonResponse(502, { error: 'Telegram could not be reached.' })
  }

  if (!telegramResponse.ok) {
    console.error(`Telegram API returned HTTP ${telegramResponse.status}.`)
    return jsonResponse(502, { error: 'Telegram rejected the notification.' })
  }

  return jsonResponse(200, { ok: true })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/telegram/order') {
      if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed.' })
      return sendTelegramOrder(request, env)
    }

    return env.ASSETS.fetch(request)
  },
}
