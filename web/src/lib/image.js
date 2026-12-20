// Phone photos are 3-5 MB; localStorage holds about 5 MB in total.
// Shrink to 1200px on the long side (enough for an A5 print) and re-encode as JPEG.
// TODO: upload the original to Supabase Storage once the API exists.
export async function shrinkPhoto(file, maxSide = 1200, quality = 0.82) {
  if (!file.type.startsWith('image/')) throw new Error('not-image')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#FFFFFF' // transparent PNGs would turn black in JPEG
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  return canvas.toDataURL('image/jpeg', quality)
}
