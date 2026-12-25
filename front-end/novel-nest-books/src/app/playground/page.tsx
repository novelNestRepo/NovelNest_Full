import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';
import PageTitle from '@/components/custom/PageTitle';

const GAMES = [
  {
    href: '/playground/atlas',
    title: 'The story atlas',
    text: 'Spin an old globe, touch any land, and fly in to watch its history unfold.',
    action: 'Spin the globe',
    // eslint-disable-next-line @next/next/no-img-element
    art: <img src="/landing/astronomer.webp" alt="" style={{ objectPosition: '50% 40%' }} />,
  },
  {
    href: '/playground/chess',
    title: 'Chess',
    text: 'Play a friend in real time, or practise against the bot at three levels.',
    action: 'Set up the board',
    art: <i aria-hidden>{'♞\uFE0E'}</i>,
  },
  {
    href: '/playground/trivia',
    title: 'Literature trivia',
    text: 'Ten questions, ten minutes. Get every one right and win a free physical book.',
    action: 'Test your memory',
    // eslint-disable-next-line @next/next/no-img-element
    art: <img src="/landing/philosopher.webp" alt="" style={{ objectPosition: '35% 60%' }} />,
  },
];

export default function PlaygroundHub() {
  return (
    <>
      <PageTitle title="Playground" icon={<Gamepad2 />} room="playground" note="Something to do between chapters." />
      <div className="nest-stagger grid sm:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-14 max-w-6xl mx-auto pt-6">
        {GAMES.map((game) => (
          <Link key={game.href} href={game.href} className="group block">
            <div className="nest-door">{game.art}</div>
            <h2 className="text-3xl mt-8">{game.title}</h2>
            <p className="text-muted-foreground text-lg mt-2 leading-relaxed">{game.text}</p>
            <span className="inline-block mt-4 font-semibold text-primary group-hover:underline underline-offset-4">{game.action}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
