import { ConfigProvider, Result } from 'antd';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router';
import { AthleteLayout } from './athlete-layout.jsx';

const theme = {
  token: {
    colorPrimary: '#295747',
    colorText: '#1f2b20',
    fontFamily: '"Segoe UI", system-ui, sans-serif',
  },
};

export function App() {
  return (
    <ConfigProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          <Route element={<AthleteLayout />}>
            <Route index element={<Navigate to="/calendar" replace />} />
            <Route path="calendar" element={<h1>Дневник тренировок</h1>} />
            <Route
              path="*"
              element={
                <Result
                  status="404"
                  title={<h1>Страница не найдена</h1>}
                  extra={<Link to="/calendar">Открыть дневник</Link>}
                />
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}
