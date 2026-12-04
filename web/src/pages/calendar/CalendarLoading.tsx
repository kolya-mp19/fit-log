import { useEffect, useState } from 'react';

export function CalendarLoading() {
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowStatus(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  return showStatus ? <p role="status">Загружаем календарь…</p> : null;
}
