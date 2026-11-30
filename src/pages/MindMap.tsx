import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { MindMapStudio } from '@/components/mindMap/MindMapStudio';

/** The standalone mind map page: no account, kept in the browser. Behind its own Mind Maps switch. */
const MindMapPage = () => (
  <div className="flex min-h-screen flex-col">
    <SEOHead
      title="Mind Map Studio"
      description="Free mind maps for agile teams. Map a Product Backlog from Epics to Features to User Stories, a User Story Map, a journey, an Impact Map, an Opportunity Solution Tree or OKRs. Save as .mm for MindManager, XMind or Freeplane, or as a picture."
      path="/mind-map"
    />
    <Navigation />
    <main className="flex-grow">
      <h1 className="sr-only">Mind Map Studio</h1>
      <div className="h-[calc(100dvh-4rem)] min-h-[560px] border-b border-border">
        <MindMapStudio />
      </div>
    </main>
    <Footer />
  </div>
);

export default MindMapPage;
