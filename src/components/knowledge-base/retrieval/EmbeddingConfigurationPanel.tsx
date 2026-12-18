import { useState } from 'react';
import { Database, Save } from 'lucide-react';
import type {
  EmbeddingConfiguration,
  EmbeddingProviderOption,
  SimilarityMetricOption,
  VectorDatabaseOption,
  VectorIndexConfiguration,
} from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const PROVIDERS: ReadonlyArray<EmbeddingProviderOption> = [
  'OpenAI',
  'Google Gemini',
  'Hugging Face',
  'Local embedding model',
  'Custom provider',
];

const VECTOR_DBS: ReadonlyArray<VectorDatabaseOption> = [
  'PostgreSQL with pgvector',
  'FAISS',
  'Chroma',
  'Pinecone',
  'Qdrant',
];

const METRICS: ReadonlyArray<SimilarityMetricOption> = [
  'Cosine (Preview)',
  'Dot Product (Preview)',
  'Euclidean L2 (Preview)',
];

interface EmbeddingConfigurationPanelProps {
  embeddingConfig: EmbeddingConfiguration;
  vectorIndexConfig: VectorIndexConfiguration;
  onSave: (emb: EmbeddingConfiguration, vec: VectorIndexConfiguration) => void;
}

export function EmbeddingConfigurationPanel({
  embeddingConfig,
  vectorIndexConfig,
  onSave,
}: EmbeddingConfigurationPanelProps): JSX.Element {
  const [emb, setEmb] = useState<EmbeddingConfiguration>(embeddingConfig);
  const [vec, setVec] = useState<VectorIndexConfiguration>(vectorIndexConfig);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onSave(emb, vec);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Embedding &amp; Vector Index Preferences (Planned Integrations)
          </strong>
        </div>
        <StatusBadge tone="powder">No Live Keys or Vector DBs Connected</StatusBadge>
      </div>

      <p className="rounded-xl border border-navy/10 bg-powder-soft/35 p-3 text-[11px] text-navy">
        Future Architecture Configuration: Select intended embedding provider and vector store
        layout for backend phase readiness. Never enter API secrets or credentials in this frontend
        simulation.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Embedding Provider Preference (Planned)</span>
          <select
            value={emb.provider}
            onChange={(e) =>
              setEmb({ ...emb, provider: e.target.value as EmbeddingProviderOption })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {p} (Planned)
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Model Identifier</span>
          <input
            type="text"
            value={emb.modelIdentifier}
            onChange={(e) => setEmb({ ...emb, modelIdentifier: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Embedding Dimension Placeholder</span>
          <input
            type="number"
            value={emb.dimensionPlaceholder}
            onChange={(e) =>
              setEmb({ ...emb, dimensionPlaceholder: Number(e.target.value) || 768 })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Vector Database Preference (Planned)</span>
          <select
            value={vec.vectorDatabase}
            onChange={(e) =>
              setVec({ ...vec, vectorDatabase: e.target.value as VectorDatabaseOption })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {VECTOR_DBS.map((db) => (
              <option key={db} value={db}>
                {db} (Planned)
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Target Index Name</span>
          <input
            type="text"
            value={vec.indexName}
            onChange={(e) => setVec({ ...vec, indexName: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Similarity Metric</span>
          <select
            value={vec.similarityMetric}
            onChange={(e) =>
              setVec({ ...vec, similarityMetric: e.target.value as SimilarityMetricOption })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {METRICS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex items-center gap-2 font-semibold text-navy">
        <input
          type="checkbox"
          checked={vec.metadataFilteringEnabled}
          onChange={(e) => setVec({ ...vec, metadataFilteringEnabled: e.target.checked })}
          className="accent-coral"
        />
        Enable Corridor, Workspace, and Publication Metadata Filtering
      </label>

      <div className="flex items-center justify-between pt-2">
        {saved ? (
          <span role="status" className="font-semibold text-success">
            Saved planned vector index preferences cleanly.
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={handleSave}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Index Preferences
        </button>
      </div>
    </div>
  );
}
