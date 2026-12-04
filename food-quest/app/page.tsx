import { Chat } from '@/components/Chat';

export default function Home() {
  return (
    <>
      <Chat />
      <noscript>
        <p style={{ padding: 24, textAlign: 'center' }}>This chat needs JavaScript to run. Please enable it and reload.</p>
      </noscript>
    </>
  );
}
