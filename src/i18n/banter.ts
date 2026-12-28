import type { CustomerArchetypeId, LanguageCode } from '../engine/types';

interface BanterSet {
  greetings: Record<CustomerArchetypeId, string[]>;
  thanks: string[];
  guidedThanks: string[];
}

const BANTER: Record<LanguageCode, BanterSet> = {
  en: {
    greetings: {
      primary_learner: ['Morning! Snacks please!', 'Heita! One treat please!', 'Break time! Let’s go!'],
      rushed_commuter: ['Sho’t left, quick quick!', 'Taxi’s coming — sharp!', 'In a hurry, my friend!'],
      gogo_parent: ['Hello my child, for home!', 'A big basket today!', 'Morning, lovely shop!'],
      golden_vip: ['Sharp sharp! VIP treat!', 'Looking fresh today!', 'Give me the best!'],
    },
    thanks: ['Sharp sharp!', 'Lekker, thank you!', 'Awesome change!', 'See you tomorrow!'],
    guidedThanks: ['Nice teamwork!', 'Spot on, thank you!', 'Well counted!'],
  },
  zu: {
    greetings: {
      primary_learner: ['Sawubona! Ngicela ukudla!', 'Yebo! Isikhathi sekhefu!'],
      rushed_commuter: ['Shesha mngani, itekisi iyahamba!', 'Sawubona, ngiyaphuthuma!'],
      gogo_parent: ['Sawubona mntanami!', 'Ngicela okwasekhaya!'],
      golden_vip: ['Heita! VIP lamuhla!', 'Kumnandi lapha!'],
    },
    thanks: ['Ngiyabonga kakhulu!', 'Kuhle kakhulu!', 'Siyabonga!'],
    guidedThanks: ['Wenze kahle kakhulu!', 'Ngiyabonga mntanami!'],
  },
  xh: {
    greetings: {
      primary_learner: ['Molo! Ndicela ukutya!', 'Molweni! Ixesha lekhefu!'],
      rushed_commuter: ['Khawuleza mhlobo wam!', 'Molo, ndiyaxakeka!'],
      gogo_parent: ['Molo mntwanam!', 'Ndicela izinto zasekhaya!'],
      golden_vip: ['Heita! VIP namhlanje!', 'Kumnandi apha!'],
    },
    thanks: ['Enkosi kakhulu!', 'Camagu, enkosi!', 'Kuhle kakhulu!'],
    guidedThanks: ['Wenze kakuhle!', 'Enkosi mntwanam!'],
  },
  st: {
    greetings: {
      primary_learner: ['Dumela! Ke kopa dijo!', 'Kgotso! Nako ya kgefu!'],
      rushed_commuter: ['Potlaka motswalle!', 'Dumela, ke potlakile!'],
      gogo_parent: ['Dumela ngwanaka!', 'Ke kopa tsa lapeng!'],
      golden_vip: ['Heita! VIP kajeno!', 'Lebenkele le monate!'],
    },
    thanks: ['Ke a leboha haholo!', 'Ho lokile haholo!', 'Re a leboha!'],
    guidedThanks: ['O entse hantle!', 'Ke a leboha ngwanaka!'],
  },
  af: {
    greetings: {
      primary_learner: ['Goeiemôre! Pouse-tyd!', 'Hallo! Lekker kos asseblief!'],
      rushed_commuter: ['Gou-gou asseblief!', 'My taxi wag, dankie!'],
      gogo_parent: ['Goeiemôre my kind!', '’n Groot mandjie vandag!'],
      golden_vip: ['Sjoe, mooi winkel!', 'Bederf my vandag!'],
    },
    thanks: ['Baie dankie!', 'Lekker, sien môre!', 'Fantasties!'],
    guidedThanks: ['Mooi getel, dankie!', 'Knap gedaan my kind!'],
  },
};

export function pickGreetingBanter(
  lang: LanguageCode,
  archetype: CustomerArchetypeId,
  orderNumber: number
): string {
  const pool = BANTER[lang]?.greetings[archetype] ?? BANTER.en.greetings[archetype];
  return pool[orderNumber % pool.length];
}

export function pickThanksBanter(
  lang: LanguageCode,
  wasGuided: boolean,
  orderNumber: number
): string {
  const set = BANTER[lang] ?? BANTER.en;
  const pool = wasGuided ? set.guidedThanks : set.thanks;
  return pool[orderNumber % pool.length];
}
