import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

// Site review, 12 December 2026. A signed-out visitor who pressed Save in a tool got a toast that
// vanished, a sign-in form that said accounts were for "events and exclusive content" (no event can
// be booked with one), and afterwards the home page instead of their tool. The coach in every tool
// answered a signed-out visitor with "The coach is unavailable right now", which was not true.

const invoke = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());

vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke }, auth: {} } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false, signIn: vi.fn(), signUp: vi.fn() }) }));
vi.mock('@/hooks/useCompanyName', () => ({ useCompanyName: () => 'Altogether Agile' }));
vi.mock('@/hooks/useAppNavigate', () => ({ useAppNavigate: () => navigate }));
vi.mock('@/components/Navigation', () => ({ default: () => null }));
vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('react-router-dom', async (orig) => ({ ...(await orig<typeof import('react-router-dom')>()), useNavigate: () => navigate }));

const { signInFirst, peekStash, readSignInReason, SAVE_REASON } = await import('./signInFirst');
const { default: Auth } = await import('@/pages/Auth');
const { CoachChat } = await import('@/components/coaching/CoachChat');

const show = (ui: React.ReactNode) =>
  render(
    <HelmetProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </HelmetProvider>,
  );

beforeEach(() => {
  sessionStorage.clear();
  invoke.mockReset();
  navigate.mockReset();
  window.history.replaceState(null, '', '/coach?projectId=p1');
});

describe('a tool that asks for sign-in brings you back', () => {
  it('remembers where you were, why you were sent, and any work the tool put aside', () => {
    signInFirst(navigate, SAVE_REASON, { key: 'coaching-studio', data: { topic: 'A stuck decision' } });
    expect(navigate).toHaveBeenCalledWith('/auth');
    expect(sessionStorage.getItem('auth:returnTo')).toBe('/coach?projectId=p1');
    expect(readSignInReason()).toBe(SAVE_REASON);
    expect(peekStash('coaching-studio')).toEqual({ topic: 'A stuck decision' });
  });

  it('the sign-in page says why, and opens on Sign Up', () => {
    signInFirst(navigate);
    show(<Auth />);
    expect(screen.getByTestId('sign-in-reason')).toHaveTextContent('save your work to an Initiative');
    expect(screen.getByRole('tab', { name: 'Sign Up' })).toHaveAttribute('data-state', 'active');
  });

  it('says what an account is for, and not what it is not', () => {
    show(<Auth />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Sign Up' }));
    expect(screen.getByTestId('account-benefits')).toHaveTextContent('Initiatives');
    expect(screen.queryByText(/exclusive content/)).toBeNull();
    expect(screen.getByText(/do not need an account to browse/)).toBeInTheDocument();
    const password = screen.getByTestId('password-signup-input');
    expect(password).toHaveAttribute('autocomplete', 'new-password');
    expect(password).toHaveAttribute('minlength', '8');
    expect(screen.getByText('At least 8 characters.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Notice' })).toHaveAttribute('href', '/privacy');
  });

  it('the coach offers sign-in to a signed-out visitor instead of failing', () => {
    show(<CoachChat tool="persona" cell={{ tag: 'GOAL', question: 'What?', stretch: '' }} onAccept={() => {}} />);
    expect(invoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Sign in to use the coach/ }));
    expect(navigate).toHaveBeenCalledWith('/auth');
    expect(readSignInReason()).toMatch(/talk to the coach/);
  });
});
