import Link from 'next/link';
import { BrainCircuit } from 'lucide-react';
import PageTitle from '@/components/custom/PageTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const RULES = [
  ['10', 'questions on classic and modern literature'],
  ['10', 'minutes on the clock, with no pausing'],
  ['1', 'free physical book for a perfect score'],
];

export default function TriviaLobby() {
  return (
    <>
      <PageTitle title="Literature trivia" icon={<BrainCircuit />} room="trivia" note="Answer every question right and we post you a real book." />
      <Card className="max-w-2xl mx-auto w-full p-6 sm:p-10 gap-8">
        <dl className="divide-y">
          {RULES.map(([number, rule]) => (
            <div key={rule} className="flex items-center gap-6 py-4">
              <dt className="font-serif text-5xl text-primary w-20 text-center tabular-nums">{number}</dt>
              <dd className="text-lg">{rule}</dd>
            </div>
          ))}
        </dl>
        <Button size="lg" className="h-14" asChild>
          <Link href="/playground/trivia/challenge">Start the clock</Link>
        </Button>
      </Card>
    </>
  );
}
