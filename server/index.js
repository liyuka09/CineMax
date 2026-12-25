import { createServer } from 'node:http'

const port = Number(process.env.PORT || 3001)
const token = (process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGLAM_TOKEN || '')
  .trim()
  .replace(/^\[|\]$/g, '')
const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim()
const allowedOrigin = (process.env.TELEGRAM_ALLOWED_ORIGIN || '').trim()
const requestLimits = new Map()
const maxBodySize = 16 * 1024

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')

function sendJson(response, status, body, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(origin ? {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
    } : {}),
  })
  response.end(JSON.stringify(body))
}

function isAllowedOrigin(origin) {
  if (!origin) return false
  if (allowedOrigin && origin === allowedOrigin) return true

  try {
    const url = new URL(origin)
    return ['localhost', '127.0.0.1'].includes(url.hostname)
  } catch {
    return false
  }
}

function isRateLimited(address) {
  const now = Date.now()
  const windowMs = 60_000
  const limit = 10
  let record = requestLimits.get(address)

  if (!record || now - record.startedAt >= windowMs) {
    record = { startedAt: now, count: 0 }
    requestLimits.set(address, record)
  }

  record.count += 1
  if (requestLimits.size > 10_000) {
    for (const [key, value] of requestLimits) {
      if (now - value.startedAt >= windowMs) requestLimits.delete(key)
    }
  }

  return record.count > limit
}

async function readJson(request) {
  const chunks = []
  let size = 0

  for await (const chunk of request) {
    size += chunk.length
    if (size > maxBodySize) {
      const error = new Error('Request body is too large.')
      error.status = 413
      throw error
    }
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const error = new Error('Request body must be valid JSON.')
    error.status = 400
    throw error
  }
}

function validateOrder(order) {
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

async function handleRequest(request, response) {
  const origin = request.headers.origin || ''
  const allowed = isAllowedOrigin(origin)

  if (request.method === 'OPTIONS' && request.url === '/api/telegram/order') {
    if (!allowed) return sendJson(response, 403, { error: 'Origin is not allowed.' })
    response.writeHead(204, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600',
      'Vary': 'Origin',
    })
    return response.end()
  }

  if (request.method === 'GET' && request.url === '/health') {
    return sendJson(response, 200, { ok: true })
  }

  if (request.method !== 'POST' || request.url !== '/api/telegram/order') {
    return sendJson(response, 404, { error: 'Not found.' })
  }
  if (!allowed) return sendJson(response, 403, { error: 'Origin is not allowed.' })
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    return sendJson(response, 415, { error: 'Content-Type must be application/json.' }, origin)
  }
  if (isRateLimited(request.socket.remoteAddress || 'unknown')) {
    return sendJson(response, 429, { error: 'Too many requests.' }, origin)
  }
  if (!token || !chatId) {
    console.error('Telegram API is missing required server environment variables.')
    return sendJson(response, 503, { error: 'Telegram notifications are not configured.' }, origin)
  }

  let order
  try {
    order = await readJson(request)
  } catch (error) {
    return sendJson(response, error.status || 400, { error: error.message }, origin)
  }
  if (!validateOrder(order)) {
    return sendJson(response, 400, { error: 'Order notification data is invalid.' }, origin)
  }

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
    telegramResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
      }),
      signal: AbortSignal.timeout(10_000),
    })
  } catch (error) {
    console.error('Telegram request failed:', error.message)
    return sendJson(response, 502, { error: 'Telegram could not be reached.' }, origin)
  }

  if (!telegramResponse.ok) {
    console.error(`Telegram API returned HTTP ${telegramResponse.status}.`)
    return sendJson(response, 502, { error: 'Telegram rejected the notification.' }, origin)
  }

  return sendJson(response, 200, { ok: true }, origin)
}

createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error('Telegram API request failed:', error.message)
    if (!response.headersSent) sendJson(response, 500, { error: 'Internal server error.' })
    else response.destroy()
  })
}).listen(port, '0.0.0.0', () => {
  console.log(`CineMax Telegram API listening on port ${port}.`)
})
