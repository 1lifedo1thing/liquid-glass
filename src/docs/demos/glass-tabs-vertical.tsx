import { HugeiconsIcon } from '@hugeicons/react'
import { CropIcon, Cursor01Icon, Layers01Icon, TextIcon } from '@hugeicons/core-free-icons'
import { useState } from 'react'

import { GlassTabs } from '@/components/liquid-glass'

const tools = {
  select: { title: 'Select', hint: 'Move, align and resize layers' },
  crop: { title: 'Crop', hint: 'Trim frame to 16:9 or 4:5' },
  text: { title: 'Type', hint: 'Add heading or caption text' },
  layers: { title: 'Layers', hint: 'Group, mask and reorder' },
}

// `orientation="vertical"` stacks the options and drags the lens up and down.
export default function Demo() {
  const [tool, setTool] = useState<keyof typeof tools>('select')
  const { title, hint } = tools[tool]
  return (
    <div className="flex items-center gap-8">
      <GlassTabs
        aria-label="Tools"
        orientation="vertical"
        size="lg"
        value={tool}
        onValueChange={setTool}
        options={[
          { value: 'select', label: 'Select', icon: <HugeiconsIcon icon={Cursor01Icon} /> },
          { value: 'crop', label: 'Crop', icon: <HugeiconsIcon icon={CropIcon} /> },
          { value: 'text', label: 'Type', icon: <HugeiconsIcon icon={TextIcon} /> },
          { value: 'layers', label: 'Layers', icon: <HugeiconsIcon icon={Layers01Icon} /> },
        ]}
      />
      <div className="w-44 rounded-2xl bg-black/[0.04] p-4 dark:bg-white/[0.06]">
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">{hint}</p>
      </div>
    </div>
  )
}
