import { useDocumentTitle } from '@/hooks';
import { FAQ } from '@/components/FAQ';
import { FinalCTA } from '@/components/FinalCTA';
import { FleetMap } from '@/components/FleetMap';
import { Hero } from '@/components/Hero';
import { Insights } from '@/components/Insights';
import { LiveCall } from '@/components/LiveCall';
import { Marquee } from '@/components/Marquee';
import { Pricing } from '@/components/Pricing';
import { SavingsEstimator } from '@/components/SavingsEstimator';
import { Workflow } from '@/components/Workflow';

export default function HomePage(): JSX.Element {
  useDocumentTitle('Voice AI for Logistics Operations');

  return (
    <>
      <Hero />
      <Marquee />
      <Workflow />
      <LiveCall />
      <Insights />
      <FleetMap />
      <SavingsEstimator />
      <Pricing />
      <FAQ />
      <FinalCTA />
    </>
  );
}
