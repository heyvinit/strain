/** Compress + resize before upload — major speed improvement */
export async function compressImage(file: File, maxWidth = 1600): Promise<Blob> {
  const QUALITY = 0.82
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.naturalWidth)
      const w = Math.round(img.naturalWidth * scale)
      const h = Math.round(img.naturalHeight * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
        'image/jpeg',
        QUALITY
      )
      URL.revokeObjectURL(url)
    }
    img.onerror = reject
    img.src = url
  })
}
