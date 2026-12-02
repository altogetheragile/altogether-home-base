import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { ProbeTrackerEditor } from '@/components/probeTracker/ProbeTrackerEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const ProbeTrackerPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Probe Tracker"
        description="Run your output options as safe-to-fail experiments. A simple kanban moves each probe from Planned to Running to Kept or Killed, with the signal that would prove it wrong. Export to PNG, PDF, JSON and Markdown."
        path="/probes"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="probe-tracker" projectId={projectId}>
          <p>
              Treat each output option as a hypothesis. Run the smallest safe-to-fail test, decide what would prove it
              wrong, then keep what works and kill what does not. The coach helps you find the smallest test.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-6xl">
            <ProbeTrackerEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ProbeTrackerPage;
