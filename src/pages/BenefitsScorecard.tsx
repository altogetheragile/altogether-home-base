import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { BenefitsScorecardEditor } from '@/components/benefitsScorecard/BenefitsScorecardEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const BenefitsScorecardPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Benefits Scorecard"
        description="Track whether the numbers actually moved. Each outcome carries a leading indicator, a target and dated readings, with a simple trend line and a Benefits on a Page PDF export."
        path="/benefits"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="benefits-scorecard" projectId={projectId}>
          <p>
              Outputs are easy to count. Outcomes are what matter. Track a leading indicator and dated readings for each
              outcome, watch the trend, and export Benefits on a Page when you need to show whether anything changed.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-5xl">
            <BenefitsScorecardEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BenefitsScorecardPage;
