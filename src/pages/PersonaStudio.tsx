import { useSearchParams } from 'react-router-dom';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { SEOHead } from '@/components/seo/SEOHead';
import { PersonaEditor } from '@/components/persona/PersonaEditor';

const PersonaStudioPage = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  return (
    <div className="flex min-h-screen flex-col">
      <SEOHead
        title="Persona Studio"
        description="Build and export a coached persona: a named character with goals, pains and behaviours, grounded in Jobs to Be Done. Export to PNG, PDF, JSON and Markdown."
        path="/personas"
      />
      <Navigation />

      <main className="flex-grow">
        <ToolPageHeader toolKey="persona" projectId={projectId} />

        <section className="px-4 py-5 md:py-8">
          <div className="mx-auto max-w-5xl">
            <PersonaEditor />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PersonaStudioPage;
