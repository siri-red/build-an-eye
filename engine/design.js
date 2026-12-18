import { TYPES, fresh, cost, BUDGET } from './simulation.js';
import { controlsFor } from '../ui/controls.js';

// Rebuild only currently supported controls from saved or submitted data.
export function restoreDesign(draft) {
  if (!draft || !Object.hasOwn(TYPES, draft.type)) return null;
  const design = fresh(draft.type);
  for (const control of controlsFor(draft.type)) {
    if (control.locked) continue;
    const value = draft[control.k];
    if (control.kind === 'range') {
      if (!Number.isInteger(value) || value < 0 || value > control.max) return null;
    } else if (!control.opts.some(option => option.v === value)) return null;
    design[control.k] = value;
  }
  return cost(design) <= BUDGET ? design : null;
}
