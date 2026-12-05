import type { Metadata } from 'next';
import Link from 'next/link';
import { Wordmark } from '@/components/Chrome';

export const metadata: Metadata = { title: 'Privacy · Lunch, honestly.' };

const POINTS: { h: string; p: string }[] = [
  { h: 'Who runs this', p: 'This study is run by a small, early-stage food startup team in Bengaluru. We use the answers to understand how students and office-goers handle weekday lunch, so we build something genuinely useful.' },
  { h: 'What we collect', p: 'Only your answers to the questions (for example your age group, the area where you are at lunchtime, and what you ate last week), plus how long it took, whether you used a phone or computer, and the campaign link you arrived from.' },
  { h: 'What we never collect with your answers', p: 'No names, phone numbers, email addresses, exact locations, GPS or IP addresses. Please don’t type personal details into the free-text answers.' },
  { h: 'Voice typing', p: 'On the one written question you can tap the microphone to speak instead of typing. That uses your browser’s own voice typing: on some browsers (for example Chrome) your voice goes to the browser maker (for example Google) to turn it into text. We never receive or store audio, only the text you send.' },
  { h: 'The optional chat invite', p: 'At the end you can choose to leave a WhatsApp number to be invited to a short chat. It is stored in a separate list that is not linked to your answers, with only the date it was added. We use it only to invite you to that chat, never for marketing, and we delete it if you ask: just reply to our message.' },
  { h: 'How it is stored', p: 'Everything is sent securely to a private database. Nothing is shown publicly, and nobody visiting this site can read other people’s answers. Only our research team can access them. The comparison you see at the end only uses totals from at least 30 people.' },
  { h: 'How it is used', p: 'Answers are analysed in aggregate (for example “how many people find lunch too expensive”). We may quote short, anonymous snippets from written answers in internal research notes. We don’t sell any data.' },
  { h: 'Your choice', p: 'Taking part is voluntary. You can stop at any time; nothing is saved until you press Finish on the last question. If you are under 18, please check with a parent or guardian before taking part.' },
];

export default function Privacy() {
  return (
    <main className="relative z-10 mx-auto max-w-xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/" className="inline-flex min-h-11 items-center" aria-label="Back to the study">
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
        Back to the study
      </Link>
    </main>
  );
}
