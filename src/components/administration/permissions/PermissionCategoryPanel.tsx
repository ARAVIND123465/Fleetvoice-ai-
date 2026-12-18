import { useState } from 'react';
import { ChevronDown, Shield } from 'lucide-react';
import type {
  PermissionCategory,
  PermissionDefinition,
  PermissionId,
} from '@/types/permission.types';

export function PermissionCategoryPanel({
  category,
  permissions,
  selected,
  granterAllowed,
  readOnly = false,
  onTogglePermission,
  onToggleAllInCategory,
}: {
  category: PermissionCategory;
  permissions: ReadonlyArray<PermissionDefinition>;
  selected: ReadonlyArray<PermissionId>;
  granterAllowed?: ReadonlySet<PermissionId>;
  readOnly?: boolean;
  onTogglePermission: (id: PermissionId) => void;
  onToggleAllInCategory: (ids: PermissionId[], checkAll: boolean) => void;
}): JSX.Element {
  const [expanded, setExpanded] = useState(true);
  const selectedSet = new Set(selected);
  const selectableIds = permissions
    .filter((p) => !granterAllowed || granterAllowed.has(p.id))
    .map((p) => p.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedSet.has(id));

  return (
    <div className="rounded-2xl border border-navy/15 bg-surface text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-frost/60 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 font-display text-sm font-semibold text-navy"
          aria-expanded={expanded}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
          {category}
          <span className="font-mono text-[11px] font-normal text-navy-muted">
            ({permissions.filter((p) => selectedSet.has(p.id)).length}/{permissions.length})
          </span>
        </button>

        {!readOnly && selectableIds.length > 0 ? (
          <button
            type="button"
            onClick={() => onToggleAllInCategory(selectableIds, !allSelected)}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
          >
            {allSelected ? 'Clear Category' : 'Select All in Category'}
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div className="grid grid-cols-1 gap-2 p-3 md:grid-cols-2">
          {permissions.map((perm) => {
            const checked = selectedSet.has(perm.id);
            const beyondDelegation = Boolean(granterAllowed && !granterAllowed.has(perm.id));
            return (
              <label
                key={perm.id}
                className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                  checked ? 'border-powder-deep/50 bg-powder-soft/25' : 'border-navy/10 bg-frost/40'
                } ${readOnly || beyondDelegation ? 'opacity-75' : 'cursor-pointer'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={readOnly || beyondDelegation}
                  onChange={() => onTogglePermission(perm.id)}
                  className="mt-0.5 accent-coral"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="text-navy">{perm.label}</strong>
                    <code className="rounded bg-navy/10 px-1 text-[10px] text-navy">{perm.id}</code>
                    {perm.isSensitive ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-coral-soft px-1.5 py-0.5 text-[10px] font-bold text-coral-ink">
                        <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                        Sensitive
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-navy-muted">{perm.description}</p>
                </div>
              </label>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
