import type { VoiceUseCase } from '@/types/onboarding.types';
import { SelectionCard } from './SelectionCard';

interface UseCaseCardProps {
  useCase: VoiceUseCase;
  summary: string;
  selected: boolean;
  onToggle: () => void;
}

export function UseCaseCard({
  useCase,
  summary,
  selected,
  onToggle,
}: UseCaseCardProps): JSX.Element {
  return (
    <SelectionCard
      type="checkbox"
      selected={selected}
      onSelect={onToggle}
      title={useCase}
      description={summary}
    />
  );
}
