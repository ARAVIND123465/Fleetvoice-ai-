import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useDocumentProcessing } from '@/hooks/useDocumentProcessing';
import { validateMockSelectedFile } from '@/schemas/document.schema';
import { chunkingConfigSchema } from '@/schemas/knowledgeBase.schema';
import { previewTextChunking } from '@/services/mockKnowledgeBase.service';
import { useAuthStore } from '@/stores/auth.store';
import { useDocumentProcessingStore } from '@/stores/documentProcessing.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function ProcessingTimerHarness(): JSX.Element {
  useDocumentProcessing();
  return <div>processing-hook-mounted</div>;
}

describe('Task 16 — Document Metadata, Upload Validation, Processing Pipeline, Retry & Chunking', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useKnowledgeBaseStore.getState().resetKnowledgeStore();
    useDocumentProcessingStore.getState().resetProcessingStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    useAuthStore.getState().signInSimulated({
      fullName: 'Aravindhan R.',
      workEmail: 'aravindhan@fleetvoice-demo.example',
      role: 'Organization Owner',
    });
    useOnboardingStore.getState().completeOnboarding();
  });

  it('validates allowed file extensions and rejects oversized demo uploads > 10 MB', () => {
    expect(validateMockSelectedFile({ name: 'breakdown-sop.pdf', size: 2048 }).ok).toBe(true);

    const badExt = validateMockSelectedFile({ name: 'payload.exe', size: 1024 });
    expect(badExt.ok).toBe(false);

    const oversized = validateMockSelectedFile({
      name: 'large-scan.pdf',
      size: 12 * 1024 * 1024,
    });
    expect(oversized.ok).toBe(false);
  });

  it('registers document metadata with duplicate warnings and keeps processed Ready docs in Draft until approved', () => {
    const store = useKnowledgeBaseStore.getState();

    // Duplicate check against existing seeded DOC-101 name
    const dup = store.registerUploadedDocumentMetadata({
      workspaceId: 'ws-primary',
      values: {
        knowledgeBaseId: 'KB-103',
        name: 'Breakdown Recovery SOP — NH-44 & Regional Corridors.pdf',
        sourceType: 'PDF Document',
        category: 'Vehicle Breakdown Recovery',
        language: 'English',
        description: 'Duplicate upload warning verification entry.',
        corridorTag: 'NH-44',
        requiresReviewBeforePublish: true,
      },
      fileSizeBytes: 512000,
      fileSizeLabel: '500 KB',
      uploadedBy: 'Aravindhan R.',
    });

    expect(dup.duplicateWarning).toMatch(/already exists/i);
    expect(dup.document.publicationStatus).toBe('Draft');

    // Step simulated processing to Ready and verify publicationStatus does NOT auto-publish
    useKnowledgeBaseStore.getState().setDocumentProcessingStatus(dup.document.id, 'Ready');
    const refreshed = useKnowledgeBaseStore
      .getState()
      .documents.find((d) => d.id === dup.document.id)!;
    expect(refreshed.processingStatus).toBe('Ready');
    expect(refreshed.publicationStatus).toBe('Draft');
  });

  it('handles simulated processing failure and stage retry recovery cleanly in the UI', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base/upload']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Upload & Process Knowledge Sources/i }),
    ).toBeInTheDocument();

    // Failed seeded document DOC-109 has Retry Failed Stage button
    const retryBtn = await screen.findByRole('button', { name: /Retry Failed Stage/i });
    await user.click(retryBtn);

    const retriedDoc = useKnowledgeBaseStore.getState().documents.find((d) => d.id === 'DOC-109')!;
    expect(retriedDoc.processingStatus).toBe('Ready');
    expect(retriedDoc.publicationStatus).toBe('Draft');
  });

  it('validates chunking configuration overlap rules and generates deterministic live split previews', () => {
    const invalid = chunkingConfigSchema.safeParse({
      strategy: 'Fixed-size chunking',
      chunkSizeChars: 400,
      chunkOverlapChars: 250, // >= 50% of 400 -> invalid
      preserveSectionHeadings: true,
      preserveDocumentMetadata: true,
      languagePreference: 'English',
    });
    expect(invalid.success).toBe(false);

    const valid = chunkingConfigSchema.parse({
      strategy: 'Section-based chunking',
      chunkSizeChars: 600,
      chunkOverlapChars: 100,
      preserveSectionHeadings: true,
      preserveDocumentMetadata: true,
      languagePreference: 'English',
    });
    const segments = previewTextChunking(
      'Section 1 — First Block\nPark clear of highway.\n\nSection 2 — Second Block\nCall dispatcher.',
      valid,
    );
    expect(segments).toHaveLength(2);
    expect(segments[0].sectionTitle).toContain('Section 1');
  });

  it('clears the document processing polling interval on unmount', () => {
    const setSpy = vi.spyOn(window, 'setInterval');
    const clearSpy = vi.spyOn(window, 'clearInterval');

    try {
      useDocumentProcessingStore.setState({ pollingActive: true });
      const { unmount } = render(<ProcessingTimerHarness />);
      expect(setSpy).toHaveBeenCalledTimes(1);
      unmount();
      expect(clearSpy).toHaveBeenCalled();
    } finally {
      setSpy.mockRestore();
      clearSpy.mockRestore();
    }
  });
});
