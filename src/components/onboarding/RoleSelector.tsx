import { TEAM_ROLE_OPTIONS } from '@/data/onboarding.mock';
import type { TeamRole } from '@/types/onboarding.types';

interface RoleSelectorProps {
  id: string;
  value: TeamRole;
  onChange: (role: TeamRole) => void;
}

export function RoleSelector({ id, value, onChange }: RoleSelectorProps): JSX.Element {
  const selectedInfo = TEAM_ROLE_OPTIONS.find((item) => item.value === value);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-navy">
        Role
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as TeamRole)}
        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
      >
        {TEAM_ROLE_OPTIONS.map((role) => (
          <option key={role.value} value={role.value}>
            {role.value}
          </option>
        ))}
      </select>
      {selectedInfo ? (
        <p className="mt-1 text-xs text-navy-muted">{selectedInfo.description}</p>
      ) : null}
    </div>
  );
}
