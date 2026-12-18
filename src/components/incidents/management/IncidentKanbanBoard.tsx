import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Incident, IncidentLifecycleStatus } from '@/types/incident.types';
import { IncidentSeverityBadge } from './IncidentSeverityBadge';

interface IncidentKanbanBoardProps {
  incidents: ReadonlyArray<Incident>;
}

const KANBAN_LANES: ReadonlyArray<{
  id: string;
  label: string;
  statuses: ReadonlyArray<IncidentLifecycleStatus>;
}> = [
  {
    id: 'triage',
    label: 'Triage & Investigation',
    statuses: ['Detected', 'Reported', 'Acknowledged', 'Under investigation', 'Reopened'],
  },
  {
    id: 'recovery',
    label: 'Recovery & Approvals',
    statuses: ['Recovery plan proposed', 'Awaiting approval', 'Recovery in progress'],
  },
  { id: 'escalated', label: 'Escalated Exceptions', statuses: ['Escalated'] },
  { id: 'resolved', label: 'Resolved & Closed', statuses: ['Resolved', 'Closed', 'Cancelled'] },
];

export function IncidentKanbanBoard({ incidents }: IncidentKanbanBoardProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  return (
    <div
      role="region"
      aria-label="Incident lifecycle Kanban board"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
    >
      {KANBAN_LANES.map((lane) => {
        const items = incidents.filter((inc) => lane.statuses.includes(inc.status));
        return (
          <div key={lane.id} className="fv-card flex flex-col gap-3 bg-frost/55 p-4 text-xs">
            <div className="flex items-center justify-between border-b border-navy/10 pb-2">
              <strong className="font-display text-sm font-semibold text-navy">{lane.label}</strong>
              <span className="rounded-full bg-surface px-2 py-0.5 font-mono font-bold text-navy">
                {items.length}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-navy/15 p-3 text-center text-navy-muted">
                No incidents in lane
              </p>
            ) : (
              <div className="space-y-2.5">
                {items.map((inc) => (
                  <motion.div
                    key={inc.id}
                    layout={!reducedMotion}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
                    className="rounded-2xl border border-navy/10 bg-surface p-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <Link
                        to={`/app/incidents/${inc.id}`}
                        className="font-mono font-bold text-navy hover:text-coral-deep hover:underline"
                      >
                        {inc.id}
                      </Link>
                      <IncidentSeverityBadge severity={inc.severity} />
                    </div>
                    <h3 className="mt-1 font-semibold text-navy">{inc.title}</h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-navy-muted">
                      <span>{inc.status}</span>
                      <span>·</span>
                      <span>{inc.vehicleReg ?? 'Unlinked'}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-navy/10 pt-2 text-[11px]">
                      <span className="font-semibold text-navy">{inc.assignedOperator}</span>
                      <Link
                        to={`/app/incidents/${inc.id}`}
                        className="font-bold text-powder-deep hover:underline"
                      >
                        Inspect →
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
