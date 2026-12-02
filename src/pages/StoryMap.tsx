import { useSearchParams } from 'react-router-dom';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { StoryMapEditor } from '@/components/storyMap/StoryMapEditor';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';

const StoryMapPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="User Story Map"
        description="Build a user story map in Jeff Patton's three tiers: activities, the user tasks beneath each, and details in priority order. Slice it into Now, Next and Later, each with its own Product Goal, and send Now to your Product Backlog."
        path="/story-map"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="story-map" projectId={projectId}>
          <p>
              Lay out the user's journey as activities, put the user tasks under each activity and the details
              under those, highest priority at the top. (You may know them as the backbone, stories and smaller
              stories.) Slice across the details into Now, Next and Later, give each slice a Product Goal, and make
              Now the thinnest thing that still works end to end. Then send Now to your backlog.
            </p>
        </ToolPageHeader>

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-6xl">
            <StoryMapEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default StoryMapPage;
