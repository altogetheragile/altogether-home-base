import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { JourneyMapEditor } from '@/components/journeyMap/JourneyMapEditor';
import { NNG_JOURNEY_MAPPING } from '@/types/journeyMap';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const JourneyMapPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Journey Map Studio"
        description="Map a persona's journey the Nielsen Norman Group way: scenario and expectations, stages, actions, thoughts, feelings, pains and opportunities. Coached throughout; send pains and opportunities to the backlog, or start a user story map from it."
        path="/journey-map"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="journey-map" projectId={projectId}>
          <p>
              Walk a persona through their journey, one stage at a time. Say what they are trying to do, name each
              stage as something they do, then list their actions and what they think and feel. The coach helps you
              surface the pains and opportunities, in your own words.
            </p>
            <p>
              Laid out the way the Nielsen Norman Group describes a journey map in{' '}
              <a href={NNG_JOURNEY_MAPPING.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                {NNG_JOURNEY_MAPPING.title}
              </a>
              : the actor, their scenario and expectations, the phases, their actions, thoughts and feelings, and the
              opportunities. This map adds pains. The Start a Story Map button turns the stages and actions into a story map&apos;s activities
              and user tasks.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-6xl">
            <JourneyMapEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default JourneyMapPage;
