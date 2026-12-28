export const snackEmojiOptions = [
  { value: 'auto', label: 'Авто по названию' },
  { value: '🍿', label: 'Попкорн' },
  { value: '🥤', label: 'Напиток' },
  { value: '🍟', label: 'Чипсы' },
  { value: '🍫', label: 'Шоколад' },
  { value: '🍬', label: 'Конфеты и другое' },
]

export function getSnackEmoji(snack = {}) {
  if (typeof snack.emoji === 'string' && snack.emoji && snack.emoji !== 'auto') return snack.emoji

  const name = `${snack.name || ''} ${snack.detail || ''}`.toLowerCase()
  if (/попкорн|popcorn/.test(name)) return '🍿'
  if (/чипс|chips/.test(name)) return '🍟'
  if (/m\s*&\s*m|шоколад|chocolate/.test(name)) return '🍫'
  if (/печень|cookie|biscuit/.test(name)) return '🍪'
  if (/морожен|ice cream/.test(name)) return '🍦'
  if (/кофе|coffee/.test(name)) return '☕'
  if (/хот.?дог|hot.?dog/.test(name)) return '🌭'
  if (/пицц|pizza/.test(name)) return '🍕'
  if (/бургер|burger/.test(name)) return '🍔'
  if (/pepsi|пепси|fanta|фанта|cola|кола|вода|water|juice|сок|напиток/.test(name)) return '🥤'
  return '🍬'
}
