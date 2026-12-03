import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

/**
 * Native-style bottom-sheet selector. A drop-in replacement for raw <select>
 * on touch devices: a tappable field opens a bottom sheet listing options.
 */
export default function SheetSelect({
  value,
  onChange,
  options = [],
  label,
  ariaLabel,
  placeholder = 'Select…',
  triggerClassName,
}) {
  const [open, setOpen] = useState(false);

  const normalized = options.map((option) => {
    if (typeof option === 'string') {
      return { value: option === 'Select…' ? '' : option, label: option };
    }
    return { value: option.value, label: option.label ?? option.value };
  });

  const current = normalized.find((option) => option.value === value);
  const display = current ? current.label : placeholder;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ariaLabel || label || placeholder}
        aria-haspopup="listbox"
        className={cn(
          'no-select flex min-h-12 w-full items-center justify-between gap-2 border border-wood/30 bg-white/70 px-3 text-left text-[0.78rem] text-forest transition-colors hover:border-forest/50 focus:border-forest/60 focus:outline-none',
          triggerClassName
        )}
      >
        <span className="truncate">{display}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-forest/45" strokeWidth={1.5} />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] gap-0 p-0">
          <div className="flex items-center justify-between border-b border-wood/20 px-5 py-4 pr-12">
            <SheetTitle className="font-display text-lg text-forest">{label || ariaLabel || 'Choose'}</SheetTitle>
          </div>
          <div className="max-h-[60vh] overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            {normalized.map((option) => {
              const active = option.value === value;
              return (
                <button
                  key={option.value || option.label}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  aria-current={active}
                  className="no-select flex w-full items-center justify-between border-b border-wood/15 px-5 py-4 text-left text-sm text-forest transition-colors hover:bg-ivory-deep/60"
                >
                  <span>{option.label}</span>
                  {active && <Check className="h-4 w-4 text-forest" strokeWidth={2} />}
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}