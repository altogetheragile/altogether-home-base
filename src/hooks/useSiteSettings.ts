import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

export interface QuickLink {
  label: string;
  url: string;
  enabled: boolean;
}

export interface SiteSettings {
  id: string;
  company_name: string | null;
  company_description: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_location: string | null;
  social_linkedin: string | null;
  social_twitter: string | null;
  social_facebook: string | null;
  social_youtube: string | null;
  social_github: string | null;
  quick_links: QuickLink[] | null;
  copyright_text: string | null;
  show_events: boolean | null;
  show_knowledge: boolean | null;
  show_blog: boolean | null;
  show_ai_tools: boolean | null;
  show_contact: boolean | null;
  show_admin_routes: boolean | null;
  show_protected_projects: boolean | null;
  show_dynamic_pages: boolean | null;
  show_coaching: boolean | null;
  show_about: boolean | null;
  show_testimonials: boolean | null;
  show_dashboard: boolean | null;
  show_recommendations: boolean | null;
  show_resources: boolean | null;
  show_flow_game: boolean | null;
  show_zoo_game: boolean | null;
  show_scrum_game: boolean | null;
  show_coaching_studio: boolean | null;
  show_reading_list: boolean | null;
  show_mind_maps: boolean | null;
  amazon_associate_tag: string | null;
  show_exams: boolean | null;
  show_bookings: boolean | null;
  show_testimonial_name: boolean | null;
  show_testimonial_first_name_only: boolean | null;
  show_testimonial_company: boolean | null;
  show_testimonial_rating_header: boolean | null;
}

export const useSiteSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', SETTINGS_ID)
        .single();

      if (error) throw error;
      return data as unknown as SiteSettings;
    },
  });

  const updateSettings = useMutation({
    mutationFn: async (updates: Partial<SiteSettings>) => {
      // 1. Update site_settings table
      const { data: settingsData, error: settingsError } = await supabase
        .from('site_settings')
        // Partial<SiteSettings> is the App's own shape and every key on it is a real column; the
        // cast is to the table's Update type rather than to a loose bag, which the stricter client
        // rejects outright.
        .update(updates as Database['public']['Tables']['site_settings']['Update'])
        .eq('id', SETTINGS_ID)
        .select()
        .single();

      if (settingsError) throw settingsError;

      // Feature visibility is read directly from site_settings by SiteSettingsRouteGuard;
      // the former write-through to the pages table is removed (those rows were
      // Next-shadowed or redirect targets that nothing live reads).
      return settingsData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });

      toast({
        title: 'Settings updated',
        description: 'Site settings have been saved successfully.',
      });
    },
    onError: (_error: Error) => {
      toast({
        title: 'Error',
        description: 'Failed to update settings. Please try again.',
        variant: 'destructive',
      });

    },
  });

  return {
    settings,
    isLoading,
    updateSettings: updateSettings.mutate,
  };
};
