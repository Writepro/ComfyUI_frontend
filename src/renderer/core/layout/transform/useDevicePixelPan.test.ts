import { fromPartial } from '@total-typescript/shoehorn'
import { useDevicePixelRatio } from '@vueuse/core'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'

import { useDevicePixelPan } from './useDevicePixelPan'

vi.mock(import('@vueuse/core'), { spy: true })

function setup(camera: { x: number; y: number; z: number }, pixelRatio = 1) {
  vi.mocked(useDevicePixelRatio).mockReturnValue(
    fromPartial({ pixelRatio: ref(pixelRatio) }),
  )
  const state = reactive({ ...camera })
  return { camera: state, correction: useDevicePixelPan(state) }
}

function parseTranslate(correction: string) {
  const [, x, y] = /^translate\((.+)px, (.+)px\) $/.exec(correction) ?? []
  return { x: Number(x), y: Number(y) }
}

describe('useDevicePixelPan', () => {
  it.for([
    { pixelRatio: 1, pixels: { x: 5, y: -2 } },
    { pixelRatio: 1.75, pixels: { x: 9, y: -3 } },
    { pixelRatio: 2, pixels: { x: 11, y: -3 } },
  ])(
    'moves a fractional pan to whole device pixels at $pixelRatio',
    ({ pixelRatio, pixels }) => {
      const { camera, correction } = setup(
        { x: 7.3, y: 2.9, z: 0.5 },
        pixelRatio,
      )

      camera.x += 10.6
      camera.y -= 3.1

      const { x, y } = parseTranslate(correction.value)
      expect((5.3 + x) * pixelRatio).toBeCloseTo(pixels.x)
      expect((-1.55 + y) * pixelRatio).toBeCloseTo(pixels.y)
    },
  )

  it('leaves a pan of whole device pixels alone', () => {
    const { camera, correction } = setup({ x: 0.25, y: 0, z: 0.5 })

    camera.x += 10
    camera.y -= 4

    expect(correction.value).toBe('')
  })

  it('leaves zooming alone and measures the next pan from where the zoom ended', async () => {
    const { camera, correction } = setup({ x: 0, y: 0, z: 1 })
    camera.x = 0.4
    expect(correction.value).not.toBe('')

    Object.assign(camera, { x: 3.3, y: 1.7, z: 2 })
    expect(correction.value).toBe('')
    await nextTick()
    expect(correction.value).toBe('')

    camera.x += 5.1
    expect(parseTranslate(correction.value).x).toBeCloseTo(-0.2)
  })
})
