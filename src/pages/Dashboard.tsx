import { useAuth } from "@/contexts/AuthContext";
import Navigation from "@/components/Navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import RegistrationsList from "@/components/dashboard/RegistrationsList";
import { ProjectsList } from "@/components/dashboard/ProjectsList";
import DashboardStats from "@/components/dashboard/DashboardStats";
import RecentActivityList from "@/components/dashboard/RecentActivityList";
import { useUserRegistrations, UserRegistrationWithEvent } from "@/hooks/useUserRegistrations";
import { Calendar, FolderKanban, Activity, BarChart3 } from "lucide-react";
import { useSearchParams } from "react-router-dom";

const Dashboard = () => {
  const { user } = useAuth();
  const { data: registrationsData, isLoading: registrationsLoading, isError: registrationsError, refetch: refetchRegistrations } = useUserRegistrations();
  const registrations: UserRegistrationWithEvent[] = registrationsData ?? [];
  const [searchParams, setSearchParams] = useSearchParams();
  const KNOWN_TABS = ['overview', 'events', 'projects', 'activity'];
  const rawTab = searchParams.get('tab');
  const tab = rawTab && KNOWN_TABS.includes(rawTab) ? rawTab : 'overview';

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {/* The start of an email address is not a name: it said "Welcome back, al!" */}
            {(() => { const first = String(user?.user_metadata?.full_name ?? '').trim().split(/\s+/)[0]; return first ? `Welcome back, ${first}` : 'Welcome back'; })()}
          </h1>
          <p className="text-muted-foreground">
            Here's an overview of your activity
          </p>
        </div>

        {/* Arriving from the confirmation email (/auth/confirm). */}
        {searchParams.get('welcome') === '1' && (
          <div role="status" className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
            <p><strong>Welcome to Altogether Agile.</strong> Your email is confirmed and you are signed in.</p>
            <button type="button" className="shrink-0 text-muted-foreground hover:text-foreground" aria-label="Dismiss"
              onClick={() => { const next = new URLSearchParams(searchParams); next.delete('welcome'); setSearchParams(next, { replace: true }); }}>×</button>
          </div>
        )}

        {/* Main Content - Tabs */}
        <Tabs value={tab} onValueChange={(v) => { const next = new URLSearchParams(searchParams); if (v === 'overview') next.delete('tab'); else next.set('tab', v); setSearchParams(next, { replace: true }); }} className="mt-8">
          <TabsList className="grid w-full max-w-2xl grid-cols-4">
            <TabsTrigger value="overview" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="events" className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>My Events</span>
            </TabsTrigger>
            <TabsTrigger value="projects" className="flex items-center space-x-2">
              <FolderKanban className="h-4 w-4" />
              <span>My Initiatives</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center space-x-2">
              <Activity className="h-4 w-4" />
              <span>Recent Activity</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-6">
            <DashboardStats />
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Event Registrations</CardTitle>
                <CardDescription>
                  View and manage your event registrations
                </CardDescription>
              </CardHeader>
              <CardContent>
                {registrationsError ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-4">
                    <p className="text-muted-foreground">Failed to load registrations. Please try again.</p>
                    <button
                      onClick={() => refetchRegistrations()}
                      className="px-4 py-2 rounded bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <RegistrationsList
                    registrations={registrations}
                    isLoading={registrationsLoading}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>My Initiatives</CardTitle>
                <CardDescription>
                  Manage your saved work and artifacts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProjectsList />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                  Your recent actions across events and initiatives
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RecentActivityList />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
