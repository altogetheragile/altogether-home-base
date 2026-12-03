import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { CoachingStudioEditor } from '@/components/coachingStudio/CoachingStudioEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const CoachingStudioPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Coaching Studio"
        description="A standalone coaching conversation on whatever you bring. Think out loud, then harvest the conversation: the coach proposes where each goal, idea, probe or measure could live, with one tap to send it there."
        path="/coach"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="coaching-session" projectId={projectId} fromHub={false}>
          <p>
              Bring whatever is on your mind. The coach asks open questions and follows your thinking, never tells you
              what to do. When you are ready, harvest the conversation and the coach proposes where each thing could
              live, from a goal to a backlog item to an experiment.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-3xl">
            <CoachingStudioEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default CoachingStudioPage;
