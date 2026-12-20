import generatePayload from 'promptpay-qr'

// PromptPay payload for the host's own account; money never passes through us.
export function promptpayPayload(target, amount) {
  const id = String(target || '').replace(/[^0-9]/g, '')
  if (!id) return ''
  return amount > 0 ? generatePayload(id, { amount: Number(amount) }) : generatePayload(id, {})
}

export function maskPromptpay(target) {
  const id = String(target || '').replace(/[^0-9]/g, '')
  if (id.length < 6) return id
  return id.slice(0, 3) + 'x'.repeat(id.length - 6) + id.slice(-3)
}
