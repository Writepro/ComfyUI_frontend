import type { Point2D } from '@comfyorg/shared-frontend-utils/geometry'
import { useDevicePixelRatio } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

interface Camera extends Point2D {
  z: number
}

function offsetToDevicePixel(distance: number, pixelRatio: number) {
  const pixels = distance * pixelRatio
  return (Math.round(pixels) - pixels) / pixelRatio
}

export function useDevicePixelPan(camera: Readonly<Camera>) {
  const { pixelRatio } = useDevicePixelRatio()
  const panStart = ref<Camera>({ ...camera })

  watch(
    () => camera.z,
    () => {
      panStart.value = { ...camera }
    },
  )

  return computed(() => {
    const { x, y, z } = panStart.value
    if (camera.z !== z) return ''
    const dx = offsetToDevicePixel((camera.x - x) * z, pixelRatio.value)
    const dy = offsetToDevicePixel((camera.y - y) * z, pixelRatio.value)
    return dx || dy ? `translate(${dx}px, ${dy}px) ` : ''
  })
}
