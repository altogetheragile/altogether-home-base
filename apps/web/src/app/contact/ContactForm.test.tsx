import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ContactForm } from './ContactForm';

// Mock the Supabase browser client so nothing hits the network. vi.hoisted exposes the
// insert/invoke spies to the hoisted vi.mock factory and to the assertions below.
const { insertMock, invokeMock } = vi.hoisted(() => ({ insertMock: vi.fn(), invokeMock: vi.fn() }));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({ insert: insertMock }),
    functions: { invoke: invokeMock },
  }),
}));

function fillValid() {
  fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Jane Smith' } });
  fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), { target: { value: 'jane@example.com' } });
  fireEvent.change(screen.getByPlaceholderText('Tell us more about your enquiry...'), {
    target: { value: 'We would like to discuss agile team coaching for our group.' },
  });
}

let now = 0;

describe('ContactForm', () => {
  beforeEach(() => {
    insertMock.mockReset().mockResolvedValue({ error: null });
    invokeMock.mockReset().mockResolvedValue({ error: null });
    now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    // The form looks up the caller's IP via ipify before inserting.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => ({ ip: '1.2.3.4' }) }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the form with its key fields', () => {
    render(<ContactForm />);
    expect(screen.getByRole('heading', { name: /send us a message/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('your.email@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });

  it('blocks submission and shows validation errors when fields are invalid', async () => {
    render(<ContactForm />);
    now = 5000; // advance past the 3s anti-spam guard so we actually reach validation
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('submits a valid enquiry to contacts with the expected shape and shows success', async () => {
    render(<ContactForm />);
    fillValid();
    now = 5000; // past the anti-spam guard
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
    expect(insertMock).toHaveBeenCalledTimes(1);
    // The exact shape that a DB CHECK constraint once rejected — lock it down.
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        full_name: 'Jane Smith',
        email: 'jane@example.com',
        enquiry_type: 'general',
        status: 'unread',
      }),
    );
  });

  it('asks five things, not seven: no Subject and no preferred contact method', async () => {
    render(<ContactForm />);
    expect(screen.queryByPlaceholderText('What is this about?')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    fillValid();
    fireEvent.change(document.querySelector('input[type="tel"]')!, { target: { value: '07700 900000' } });
    now = 5000;
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
    const row = insertMock.mock.calls[0][0];
    expect(row.subject).toMatch(/enquiry from Jane Smith$/);
    expect(row.preferred_contact_method).toBe('phone');
  });

  it('treats a filled honeypot as spam: shows success but never inserts', async () => {
    render(<ContactForm />);
    fillValid();
    fireEvent.change(screen.getByLabelText('Website'), { target: { value: 'http://spam.example' } });
    now = 5000;
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
    expect(insertMock).not.toHaveBeenCalled();
  });

  // The form's words were all written into it, so a second site's form said "Send us a Message"
  // and offered Altogether Agile's enquiry types whatever that site actually did.
  it('says what this site has written, not what it shipped with', () => {
    render(<ContactForm words={{ heading: 'Drop me a line', submit: 'Send it' }} types={['Strategy', 'Something else']} />);
    expect(screen.getByRole('heading', { name: 'Drop me a line' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send it' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Strategy' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Partnership' })).not.toBeInTheDocument();
  });

  it('stores an enquiry type it does not know as one the database accepts, and emails the words', async () => {
    // contacts.enquiry_type is checked against a fixed list. A type somebody wrote themselves would
    // be rejected outright, and the message lost, if it were stored as written.
    render(<ContactForm types={['Strategy session']} />);
    fillValid();
    now = 5000;
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
    expect(insertMock).toHaveBeenCalledWith(expect.objectContaining({ enquiry_type: 'other' }));
    expect(invokeMock).toHaveBeenCalledWith('send-contact-email', expect.objectContaining({
      body: expect.objectContaining({ enquiry_type: 'Strategy session' }),
    }));
  });

  it('does not ask the question at all when there are no types', () => {
    render(<ContactForm types={[]} />);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
