import type { Answers } from './answers';

// A fun, non-judgemental label for the completion card, based only on where meals come from.
// Every persona is framed positively; none is "better" than another.
type Persona = { name: string; line: string };

const BY_SOURCE: Record<string, Persona> = {
  home_cooked: { name: 'The Home Base', line: 'Your kitchen is your anchor.' },
  pg_mess: { name: 'The Mess Veteran', line: 'You know the weekly menu by heart.' },
  canteen: { name: 'The Canteen Regular', line: 'You’ve got a favourite counter, don’t you?' },
  tiffin: { name: 'The Tiffin Loyalist', line: 'Lunch shows up, like clockwork.' },
  restaurant_qsr: { name: 'The Neighbourhood Scout', line: 'You know every spot within walking distance.' },
  delivery_apps: { name: 'The App Navigator', line: 'Two taps and dinner’s sorted.' },
  street_food: { name: 'The Street Food Insider', line: 'You know which cart does it best.' },
  skip_irregular: { name: 'The Hustler', line: 'Busy days, flexible meals.' },
};

export function personaFor(a: Answers): Persona {
  if (a.meal_sources.length >= 4) return { name: 'The Explorer', line: 'Every day, a different plan.' };
  const priority = ['skip_irregular', 'delivery_apps', 'tiffin', 'pg_mess', 'canteen', 'street_food', 'restaurant_qsr', 'home_cooked'];
  const pick = priority.find((p) => a.meal_sources.includes(p));
  return (pick && BY_SOURCE[pick]) || { name: 'The Explorer', line: 'Every day, a different plan.' };
}
