/**
 * @file web/src/app/router.tsx — 路由表
 * @module web/app
 * @why 单 SPA，HashRouter（见 App.tsx 的说明）
 * @deps react-router-dom
 * @used-by web/src/app/App.tsx
 */
import { Navigate, Route, Routes } from 'react-router-dom';

import { H5Page } from '@/pages/H5Page';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<H5Page />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
