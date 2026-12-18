import { NavLink } from 'react-router-dom';

const AUDIT_NAV_ITEMS = [
  { to: '/app/audit-logs', label: 'Overview', end: true },
  { to: '/app/audit-logs/security', label: 'Security Events', end: false },
  { to: '/app/audit-logs/voice-agents', label: 'Voice Agents', end: false },
  { to: '/app/audit-logs/workflows', label: 'Workflows', end: false },
  { to: '/app/audit-logs/integrations', label: 'Integrations & MCP', end: false },
  { to: '/app/audit-logs/approvals', label: 'Approvals', end: false },
  { to: '/app/audit-logs/data-access', label: 'Data Access', end: false },
  { to: '/app/audit-logs/exports', label: 'Exports', end: false },
  { to: '/app/audit-logs/governance', label: 'Governance', end: false },
] as const;

export function AuditSubNav(): JSX.Element {
  return (
    <nav aria-label="Audit and governance sections" className="flex flex-wrap gap-1.5">
      {AUDIT_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? 'bg-navy text-frost'
                : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
