export const pictureKey = 'bytetrail.node.1.profile-picture'
export const maxPictureBytes = 2 * 1024 * 1024
export const pictureTypes = ['image/jpeg', 'image/png', 'image/webp']

export function validPicture(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 240_000 &&
    /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
}

async function detectType(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const starts = (...sig: number[]) => sig.every((v, i) => bytes[i] === v)
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return 'image/png'
  if (starts(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8)) === 'WEBP')
    return 'image/webp'
  return ''
}

// Keep the original file and its metadata out of the learner's synced records.
export async function preparePicture(file: Blob) {
  if (file.size > maxPictureBytes) throw Error('Choose a picture that is 2 MB or smaller.')
  if (!file.size) throw Error('This file is empty. Choose another picture.')
  const type = await detectType(file)
  if (!type || (file.type && file.type !== type)) throw Error('Choose a JPG, PNG or WebP picture.')
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw Error('Could not read this picture. Try another file.')
  })
  try {
    const side = Math.min(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Image processing is unavailable in this browser.')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    )
    let value = canvas.toDataURL('image/webp', 0.88)
    if (!validPicture(value)) value = canvas.toDataURL('image/jpeg', 0.88)
    if (!validPicture(value)) throw Error('Could not prepare this picture. Try another file.')
    return value
  } finally {
    image.close()
  }
}
