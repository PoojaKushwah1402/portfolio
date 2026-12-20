import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const dynamic = 'force-static'
export const alt = 'Pooja Kushwah · Senior Full Stack Engineer in Dubai'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/jpeg'

/** A picture of the opening of the page. The static export drops the file type, so public/_headers sets it again. */
export default async function OpenGraphImage() {
  const picture = await readFile(join(process.cwd(), 'src/app/share.jpg'))
  return new Response(new Uint8Array(picture), { headers: { 'content-type': contentType } })
}
