import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const emptyEvent = {
  title: '',
  description: '',
  location: '',
  startsAt: '',
  endsAt: '',
  capacity: 30,
  status: 'published',
};

function parseDate(value) {
  const dateValue = typeof value === 'string' && !/[zZ]|[+-]\d{2}:\d{2}$/.test(value)
    ? `${value.replace(' ', 'T')}Z`
    : value;
  return new Date(dateValue);
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parseDate(value));
}

function App() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [page, setPage] = useState('events');
  const [authMode, setAuthMode] = useState('login');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadEvents = useCallback(async () => {
    const data = await api('/events');
    setEvents(data.events);
  }, []);

  const loadMyEvents = useCallback(async () => {
    if (!user || user.role !== 'student') return;
    const data = await api('/my-events');
    setMyEvents(data.events);
  }, [user]);

  useEffect(() => {
    api('/auth/me')
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((cause) => {
        if (cause.status !== 401) setError(cause.message);
      })
      .finally(() => loadEvents().catch((cause) => setError(cause.message)));
  }, [loadEvents]);

  useEffect(() => {
    loadMyEvents().catch((cause) => setError(cause.message));
  }, [loadMyEvents]);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const { user: signedIn } = await api(`/auth/${authMode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setUser(signedIn);
      setPage('events');
      setNotice(`Welcome, ${signedIn.name}.`);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
      setMyEvents([]);
      setPage('events');
      setNotice('You have signed out.');
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function joinEvent(eventId) {
    setError('');
    try {
      const { registration } = await api(`/events/${eventId}/register`, { method: 'POST' });
      setNotice(registration.status === 'confirmed'
        ? 'Your place is confirmed.'
        : 'The event is full. You have joined the waitlist.');
      await Promise.all([loadEvents(), loadMyEvents()]);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function cancelRegistration(eventId) {
    setError('');
    try {
      const { result } = await api(`/events/${eventId}/register`, { method: 'DELETE' });
      setNotice(result.promotedRegistrationId
        ? 'Registration cancelled. The next person on the waitlist was promoted.'
        : 'Registration cancelled.');
      await Promise.all([loadEvents(), loadMyEvents()]);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function createEvent(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.startsAt = new Date(payload.startsAt).toISOString();
    payload.endsAt = new Date(payload.endsAt).toISOString();
    payload.capacity = Number(payload.capacity);
    payload.status = 'published';
    try {
      await api('/events', { method: 'POST', body: JSON.stringify(payload) });
      formElement.reset();
      setNotice('Your event is published.');
      setPage('events');
      await loadEvents();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  const registeredIds = new Set(myEvents
    .filter((entry) => entry.registration_status !== 'cancelled')
    .map((entry) => Number(entry.id)));

  return (
    <>
      <header className="topbar">
        <div className="container d-flex align-items-center justify-content-between py-3">
          <button className="brand" onClick={() => setPage('events')} type="button">
            <span className="brand-mark">C</span>
            <span>Campus<span className="brand-light">Events</span></span>
          </button>
          <div className="d-flex align-items-center gap-2">
            {user?.role === 'student' && (
              <button className={`nav-link-button ${page === 'mine' ? 'active' : ''}`} onClick={() => setPage('mine')} type="button">
                My events
              </button>
            )}
            {(user?.role === 'organizer' || user?.role === 'admin') && (
              <button className={`nav-link-button ${page === 'create' ? 'active' : ''}`} onClick={() => setPage('create')} type="button">
                Create event
              </button>
            )}
            {user ? (
              <>
                <span className="user-name d-none d-md-inline">{user.name}</span>
                <button className="btn btn-outline-light btn-sm" onClick={signOut} type="button">Sign out</button>
              </>
            ) : (
              <button className="btn btn-light btn-sm px-3" onClick={() => { setPage('auth'); setAuthMode('login'); }} type="button">
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-content">
            <div className="eyebrow">YOUR CAMPUS, YOUR COMMUNITY</div>
            <h1>Find your next<br /><span>great experience.</span></h1>
            <p>Discover workshops, meetups, and moments worth showing up for.</p>
            <button className="btn btn-warning btn-lg mt-2" onClick={() => { setPage('events'); document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' }); }} type="button">
              Explore events <span aria-hidden="true">↓</span>
            </button>
          </div>
          <div className="hero-orb hero-orb-one" />
          <div className="hero-orb hero-orb-two" />
        </section>

        <section className="container content-section" id="events">
          {notice && <div className="alert alert-success alert-dismissible">{notice}<button className="btn-close" onClick={() => setNotice('')} aria-label="Dismiss" /></div>}
          {error && <div className="alert alert-danger alert-dismissible">{error}<button className="btn-close" onClick={() => setError('')} aria-label="Dismiss" /></div>}

          {page === 'auth' && (
            <div className="auth-card mx-auto">
              <div className="eyebrow text-primary">{authMode === 'login' ? 'WELCOME BACK' : 'JOIN THE COMMUNITY'}</div>
              <h2>{authMode === 'login' ? 'Sign in to Campus Events' : 'Create your account'}</h2>
              <form className="mt-4" onSubmit={submitAuth}>
                {authMode === 'register' && (
                  <label className="form-label w-100">Full name
                    <input className="form-control mt-1" name="name" minLength="2" maxLength="120" required />
                  </label>
                )}
                <label className="form-label w-100 mt-2">Email address
                  <input className="form-control mt-1" name="email" type="email" autoComplete="email" required />
                </label>
                <label className="form-label w-100 mt-2">Password
                  <input className="form-control mt-1" name="password" type="password" minLength="8" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} required />
                </label>
                <button className="btn btn-primary w-100 mt-3" disabled={busy} type="submit">
                  {busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}
                </button>
              </form>
              <p className="auth-switch mt-3 mb-0">
                {authMode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
                <button className="link-button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} type="button">
                  {authMode === 'login' ? 'Create an account' : 'Sign in'}
                </button>
              </p>
            </div>
          )}

          {page === 'create' && user && (
            <div className="auth-card create-card mx-auto">
              <div className="eyebrow text-primary">SHARE SOMETHING GREAT</div>
              <h2>Create a campus event</h2>
              <form className="mt-4" onSubmit={createEvent}>
                <label className="form-label w-100">Event title<input name="title" className="form-control mt-1" minLength="3" maxLength="180" required /></label>
                <label className="form-label w-100 mt-2">Description<textarea name="description" className="form-control mt-1" rows="3" required /></label>
                <label className="form-label w-100 mt-2">Location<input name="location" className="form-control mt-1" required /></label>
                <div className="row mt-2">
                  <label className="form-label col-md-6">Starts<input name="startsAt" className="form-control mt-1" type="datetime-local" required /></label>
                  <label className="form-label col-md-6">Ends<input name="endsAt" className="form-control mt-1" type="datetime-local" required /></label>
                </div>
                <label className="form-label w-100 mt-2">Capacity<input name="capacity" className="form-control mt-1" type="number" min="1" defaultValue="30" required /></label>
                <button className="btn btn-primary mt-3" disabled={busy} type="submit">Publish event</button>
              </form>
            </div>
          )}

          {page === 'mine' && (
            <>
              <div className="section-heading">
                <div><div className="eyebrow text-primary">YOUR PLANS</div><h2>My events</h2></div>
                <span className="event-count">{myEvents.length} {myEvents.length === 1 ? 'event' : 'events'}</span>
              </div>
              {myEvents.length ? (
                <div className="event-grid">
                  {myEvents.map((event) => (
                    <EventCard key={event.id} event={event} registered
                      onCancel={event.registration_status !== 'cancelled'
                        && event.event_status !== 'cancelled'
                        && parseDate(event.starts_at).getTime() > Date.now()
                        ? () => cancelRegistration(event.id)
                        : null} />
                  ))}
                </div>
              ) : <EmptyState title="Nothing on your calendar yet" text="Find an event and save your spot." onExplore={() => setPage('events')} />}
            </>
          )}

          {page === 'events' && (
            <>
              <div className="section-heading">
                <div><div className="eyebrow text-primary">WHAT’S HAPPENING</div><h2>Upcoming events</h2></div>
                <span className="event-count">{events.length} {events.length === 1 ? 'event' : 'events'}</span>
              </div>
              {events.length ? (
                <div className="event-grid">
                  {events.map((event) => (
                    <EventCard key={event.id} event={event}
                      registered={registeredIds.has(Number(event.id))}
                      canRegister={user?.role === 'student'}
                      onJoin={() => user ? joinEvent(event.id) : (setPage('auth'), setAuthMode('login'))} />
                  ))}
                </div>
              ) : <EmptyState title="The calendar is quiet for now" text="Check back soon for new campus events." />}
            </>
          )}
        </section>
      </main>
      <footer className="footer"><div className="container">Campus Events <span>·</span> Make campus unforgettable.</div></footer>
    </>
  );
}

function EventCard({ event, registered, canRegister, onJoin, onCancel }) {
  const status = event.registration_status || (registered ? 'registered' : null);
  return (
    <article className="event-card">
      <div className="event-card-top">
        <span className="event-date">{formatDate(event.starts_at)}</span>
        {event.status === 'cancelled' || event.event_status === 'cancelled'
          ? <span className="badge text-bg-secondary">Cancelled</span>
          : status && <span className={`status-pill ${status === 'confirmed' || status === 'registered' ? 'confirmed' : status}`}>{status}</span>}
      </div>
      <h3>{event.title}</h3>
      <p className="event-description">{event.description}</p>
      <div className="event-meta"><span aria-hidden="true">⌖</span> {event.location}</div>
      {event.organizer_name && <div className="event-organizer">Hosted by {event.organizer_name}</div>}
      <div className="event-card-bottom">
        <span className="event-capacity">Ends {formatDate(event.ends_at)}</span>
        {registered && onCancel ? (
          <button className="btn btn-outline-secondary btn-sm" onClick={onCancel} type="button">Cancel registration</button>
        ) : canRegister && !registered && event.status !== 'cancelled' && (
          <button className="btn btn-primary btn-sm" onClick={onJoin} type="button">Register</button>
        )}
      </div>
    </article>
  );
}

function EmptyState({ title, text, onExplore }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">✳</div>
      <h3>{title}</h3><p>{text}</p>
      {onExplore && <button className="btn btn-primary btn-sm" onClick={onExplore} type="button">Explore events</button>}
    </div>
  );
}

export default App;
