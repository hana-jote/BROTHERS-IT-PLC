import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = ['Tickets', 'Checkout', 'Confirmation'] as const

export function CheckoutSteps({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Booking progress">
      <ol className="flex flex-wrap items-center gap-3 text-sm">
        {STEPS.map((label, index) => {
          const step = index + 1
          const isCurrent = step === currentStep
          const isComplete = step < currentStep

          return (
            <li key={label} className="flex items-center gap-3" aria-current={isCurrent ? 'step' : undefined}>
              {index > 0 && <span aria-hidden="true" className="h-px w-6 bg-border sm:w-10" />}
              <span
                className={cn(
                  'flex items-center gap-2',
                  isCurrent && 'font-semibold text-primary',
                  isComplete && 'text-foreground',
                  !isCurrent && !isComplete && 'text-muted-foreground',
                )}
              >
                {isComplete ? <Check aria-hidden="true" className="size-4" /> : <span>{step}</span>}
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
