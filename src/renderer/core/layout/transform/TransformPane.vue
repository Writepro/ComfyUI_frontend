<template>
  <div
    ref="transformPaneRef"
    data-testid="transform-pane"
    class="ph-no-capture pointer-events-none absolute inset-0 size-full will-change-auto"
  >
    <TooltipProvider
      :delay-duration="settingStore.get('LiteGraph.Node.TooltipDelay')"
      :skip-delay-duration="0"
    >
      <slot />
    </TooltipProvider>
  </div>
</template>

<script setup lang="ts">
import TooltipProvider from '@comfyorg/design-system/tooltip/TooltipProvider'
import { computed, ref, useTemplateRef, watch } from 'vue'

import { onCanvasFrame } from '@/lib/litegraph/src/canvas/canvasFrame'
import type { LGraphCanvas } from '@/lib/litegraph/src/litegraph'
import { useSettingStore } from '@/platform/settings/settingStore'
import { useCompositedTransform } from '@/renderer/core/layout/transform/useCompositedTransform'
import { useDevicePixelPan } from '@/renderer/core/layout/transform/useDevicePixelPan'
import { useTransformSettling } from '@/renderer/core/layout/transform/useTransformSettling'
import { useTransformState } from '@/renderer/core/layout/transform/useTransformState'

interface TransformPaneProps {
  canvas?: LGraphCanvas
}

const props = defineProps<TransformPaneProps>()

const settingStore = useSettingStore()

const { camera, transformStyle, syncWithCanvas } = useTransformState()

const canvasElement = computed(() => props.canvas?.canvas)
const { isTransforming: isInteracting } = useTransformSettling(canvasElement, {
  settleDelay: 512,
})

const transformPaneRef = useTemplateRef('transformPaneRef')

const panCorrection = useDevicePixelPan(camera)
const isZooming = ref(false)

watch([() => camera.z, isInteracting], ([z, interacting], [previousZ]) => {
  isZooming.value = interacting && (isZooming.value || z !== previousZ)
})

const { setTransform: setPaneTransform } =
  useCompositedTransform(transformPaneRef)

watch(
  [transformStyle, panCorrection, transformPaneRef],
  ([{ transform, transformOrigin }, correction, el]) => {
    if (!el) return
    el.style.transformOrigin = transformOrigin
    setPaneTransform(correction + transform)
  },
)
watch([isZooming, transformPaneRef], ([zooming, el]) => {
  if (el) {
    el.classList.toggle('will-change-transform', zooming)
    el.classList.toggle('will-change-auto', !zooming)
  }
})

watch(
  () => props.canvas,
  (canvas, _, onCleanup) => {
    if (!canvas) return
    syncWithCanvas(canvas)
    onCleanup(onCanvasFrame(canvas, 'present', () => syncWithCanvas(canvas)))
  },
  { immediate: true },
)
</script>
