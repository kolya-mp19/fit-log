import { Link, Outlet } from 'react-router';

export function AthleteLayout() {
  return (
    <>
      <header className="athlete-header">
        <div className="athlete-container">
          <Link className="athlete-brand" to="/" aria-label="Fit Log, главная">
            Fit Log
          </Link>
        </div>
      </header>
      <main className="athlete-container athlete-main">
        <Outlet />
      </main>
    </>
  );
}
