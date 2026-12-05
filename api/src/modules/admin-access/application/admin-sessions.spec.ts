import { describe, expect, it } from 'vitest';
import { AdminSessions } from './admin-sessions.js';

describe('admin sessions', () => {
  it('refuses the session when its lifetime ends', () => {
    let now = 0;
    const sessions = new AdminSessions(
      () => true,
      () => 'admin-token',
      () => now,
    );

    sessions.logIn('catalog', 'password');
    now = 60 * 60 * 1000;

    expect(sessions.isActive('admin-token')).toBe(false);
  });

  it('refuses unrecognized credentials and unknown session tokens', () => {
    const sessions = new AdminSessions(
      () => false,
      () => 'admin-token',
      () => 0,
    );

    expect(sessions.logIn('catalog', 'wrong')).toBeNull();
    expect(sessions.isActive('admin-token')).toBe(false);
    expect(sessions.isActive(undefined)).toBe(false);
  });

  it('grants access after a successful login and revokes it on logout', () => {
    const sessions = new AdminSessions(
      () => true,
      () => 'admin-token',
      () => 0,
    );

    const session = sessions.logIn('catalog', 'password');
    expect(session?.token).toBe('admin-token');
    expect(sessions.isActive('admin-token')).toBe(true);

    sessions.logOut('admin-token');
    expect(sessions.isActive('admin-token')).toBe(false);
  });
});
