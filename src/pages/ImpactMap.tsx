import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { ImpactMapEditor } from '@/components/impactMap/ImpactMapEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const ImpactMapPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Impact Map Builder"
        description="Build and export Impact Maps (Gojko Adzic). A guided tool that walks you through goal, actors, impacts, and deliverables, with FreeMind, PNG, PDF, and JSON export."
        path="/impact-map"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="impact-map" projectId={projectId}>
          <p>
              Impact Mapping (Gojko Adzic) connects what you build to the behaviour change and business goal
              behind it. Work top down through Why, Who, How, and What, then export your map.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-5xl">
            <ImpactMapEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ImpactMapPage;
