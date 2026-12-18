import { useMemo, useState, type DragEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { WORKFLOW_NODE_CATALOG, WORKFLOW_NODE_CATEGORIES } from '@/data/workflowNodes.mock';
import type { NodeCatalogItem, WorkflowNodeCategory } from '@/types/workflowNode.types';

interface NodeLibraryProps {
  onAddNode: (item: NodeCatalogItem) => void;
}

export function NodeLibrary({ onAddNode }: NodeLibraryProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WorkflowNodeCategory>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORKFLOW_NODE_CATALOG.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [search, categoryFilter]);

  const handleDragStart = (event: DragEvent<HTMLDivElement>, item: NodeCatalogItem) => {
    event.dataTransfer.setData('application/fleetvoice-node', JSON.stringify(item));
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside
      aria-label="Workflow node library"
      className="fv-card flex h-full flex-col gap-3 overflow-y-auto p-3.5 text-xs"
    >
      <div>
        <strong className="font-display text-base font-semibold text-navy">Node Library</strong>
        <p className="text-[11px] text-navy-muted">Drag onto canvas or click + to add</p>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search node catalog"
          placeholder="Search triggers, tools, logic..."
          className="h-8 w-full rounded-xl border border-navy/15 bg-frost/60 pl-8 pr-2.5 text-navy outline-none focus-visible:border-coral"
        />
      </div>

      <select
        aria-label="Filter node library by category"
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value as 'All' | WorkflowNodeCategory)}
        className="h-8 rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        <option value="All">All Categories ({WORKFLOW_NODE_CATALOG.length})</option>
        {WORKFLOW_NODE_CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <div className="space-y-2 overflow-y-auto pr-1">
        {filtered.map((item) => (
          <div
            key={item.id}
            draggable
            onDragStart={(e) => handleDragStart(e, item)}
            className="cursor-grab rounded-xl border border-navy/10 bg-frost/65 p-2.5 transition-colors hover:border-powder-deep active:cursor-grabbing"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-navy-muted">
                  {item.category}
                </span>
                <strong className="block text-navy">{item.name}</strong>
              </div>
              <button
                type="button"
                onClick={() => onAddNode(item)}
                aria-label={`Add ${item.name} to workflow`}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy text-frost hover:bg-navy-mid"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-navy-muted">{item.description}</p>
          </div>
        ))}
      </div>
    </aside>
  );
}
