import { Quest } from '@/components/Quest';

export default function Home() {
  return (
    <>
      <Quest />
      <noscript>
        <p style={{ padding: 24, textAlign: 'center' }}>This study needs JavaScript to run. Please enable it and reload.</p>
      </noscript>
    </>
  );
}
