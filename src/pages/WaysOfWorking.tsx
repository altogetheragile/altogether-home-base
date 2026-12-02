import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { WaysOfWorkingEditor } from '@/components/waysOfWorking/WaysOfWorkingEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const WaysOfWorkingPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Ways of Working"
        description="Capture your team's working agreements and run short coached retrospectives that produce one improvement action at a time. Export to PNG, PDF, JSON and Markdown."
        path="/ways-of-working"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="ways-of-working" projectId={projectId}>
          <p>
              Agree how you will work together, then keep it honest. Run a short retrospective and let the coach help you
              land on one improvement action at a time, rather than a list you will never finish.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-5xl">
            <WaysOfWorkingEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default WaysOfWorkingPage;
