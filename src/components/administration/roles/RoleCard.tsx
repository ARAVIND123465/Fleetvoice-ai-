import { Copy, Eye, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RoleDefinition } from '@/types/permission.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function RoleCard({
  role,
  assignedMemberCount,
  onDuplicate,
  onDeleteCustom,
}: {
  role: RoleDefinition;
  assignedMemberCount: number;
  onDuplicate: (roleId: string) => void;
  onDeleteCustom: (roleId: string) => void;
}): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-3 p-5 text-xs">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <strong className="block font-display text-base font-semibold text-navy">
              {role.name}
            </strong>
            <span className="font-mono text-[10px] text-navy-muted">{role.id}</span>
          </div>
          <StatusBadge tone={role.isProtected ? 'powder' : 'coral'}>{role.roleType}</StatusBadge>
        </div>

        <p className="text-navy-muted">{role.description}</p>

        <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
          <span className="rounded-lg bg-frost px-2 py-1 font-semibold text-navy">
            {role.permissions.length} permissions
          </span>
          <span className="rounded-lg bg-frost px-2 py-1 font-semibold text-navy">
            {assignedMemberCount} member(s)
          </span>
          <span className="rounded-lg bg-frost px-2 py-1 text-navy-muted">
            Scope: {role.defaultScopeType}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
        <Link
          to={`/app/team/roles/${role.id}`}
          className="inline-flex items-center gap-1 font-semibold text-navy hover:text-coral-deep"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Inspect Role
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDuplicate(role.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            Duplicate
          </button>
          {!role.isProtected ? (
            <button
              type="button"
              onClick={() => onDeleteCustom(role.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/40 px-2.5 py-1 font-semibold text-coral-ink"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-navy/10 px-2 py-1 text-[10px] font-semibold text-navy">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Protected
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
