import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({ component: Home });

function Home() {
  return (
    <iframe
      src="/LogicOraclyOrganizer/home.html"
      title="玄知国学官网"
      style={{ display: 'block', width: '100%', height: '100dvh', border: 'none' }}
    />
  );
}
