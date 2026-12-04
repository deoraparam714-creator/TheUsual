import type { Metadata } from 'next';
import Link from 'next/link';
import { Wordmark } from '@/components/Chrome';

export const metadata: Metadata = { title: 'Privacy · Lunch, honestly.' };

// Which company's AI runs Tara, decided by the server's settings (the same rule as lib/server/ai.ts).
const AI_PROVIDER_NOTE =
  process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL
    ? 'Your messages are sent through OpenRouter, a service that connects to AI models, to the company whose model runs Tara, so Tara can reply. We only allow AI providers that don’t store your messages or use them to train their models.'
    : 'Your messages are sent to Anthropic, the company that makes the Claude AI model, so Tara can reply. Under Anthropic’s commercial terms, messages sent this way are not used to train its models.';

const POINTS: { h: string; p: string }[] = [
  { h: 'Who runs this', p: 'This study is run by a small, early-stage food startup team in Bengaluru. We use the chats to understand how students and office-goers handle weekday lunch, so we build something genuinely useful.' },
  { h: 'You’re chatting with an AI', p: `Tara is an AI, not a person. ${AI_PROVIDER_NOTE}` },
  { h: 'What we save', p: 'When you finish, we save the chat text, the language you chose, how long it took, whether you used a phone or computer, and the campaign link you arrived from. An AI then reads the chat and fills in a short anonymous summary (for example your age group, your area and what bothers you about lunch). If you close the page before finishing, nothing is saved.' },
  { h: 'What we never collect', p: 'No names, phone numbers, email addresses, exact locations, GPS or IP addresses. Tara never asks for them. If you type an email address or phone number anyway, it is removed before the chat is saved.' },
  { h: 'Voice typing', p: 'The microphone button uses your browser’s own voice typing. On some browsers (for example Chrome) your voice is sent to the browser maker (for example Google) to turn it into text. We never receive or store audio, only the text you send.' },
  { h: 'The optional call invite', p: 'At the end you can choose to leave a WhatsApp number to be invited to a short call. It is stored in a separate list that is not linked to your chat, with only the date it was added. We use it only to invite you to that call, never for marketing, and we delete it if you ask: just reply to our message.' },
  { h: 'How it is stored and used', p: 'Chats go to a private database that only our research team can read. Nothing is shown publicly. We look at patterns across many people and may quote short, anonymous lines in internal research notes. We don’t sell any data.' },
  { h: 'Your choice', p: 'Taking part is voluntary and you can stop at any time. If you are under 18, please check with a parent or guardian before taking part.' },
];

export default function Privacy() {
  return (
    <main className="relative z-10 mx-auto max-w-xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/" className="inline-flex min-h-11 items-center" aria-label="Back to the chat">
        <Wordmark />
      </Link>
      <h1 className="t-question mt-8">Privacy, in plain words</h1>
      <div className="mt-8 grid gap-6">
        {POINTS.map((x) => (
          <section key={x.h}>
            <h2 className="font-display text-xl font-medium">{x.h}</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{x.p}</p>
          </section>
        ))}
      </div>
      <Link href="/" className="mt-10 inline-flex min-h-13 items-center rounded-full bg-ink px-6 font-semibold text-cream">
        Back to the chat
      </Link>
    </main>
  );
}
