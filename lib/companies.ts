export type Company = {
  id: string
  name: string
  shortName: string
  email: string
  categories: string[]
  description: string
  icon: string
}

export const COMPANIES: Company[] = [
  {
    id: 'vik',
    name: 'Vodovod i kanalizacija d.o.o. Split',
    shortName: 'ViK Split',
    email: 'vik@vik-split.hr',
    categories: ['water'],
    description: 'Puknuće cijevi, curenje vode, kanalizacija, šahtovi, neugodni mirisi iz mreže',
    icon: '💧',
  },
  {
    id: 'parkovi',
    name: 'Parkovi i nasadi d.o.o. Split',
    shortName: 'Parkovi i nasadi',
    email: 'info@parkovi-split.hr',
    categories: ['parks'],
    description: 'Palo stablo, opasne grane, dječja igrališta, košnja, klupe u parkovima',
    icon: '🌳',
  },
  {
    id: 'cestar',
    name: 'Grad Split – Upravni odjel za komunalno gospodarstvo',
    shortName: 'Grad Split / Cestar',
    email: 'komunalno@split.hr',
    categories: ['road', 'lighting', 'traffic'],
    description: 'Rupe u asfaltu, slijeganje kolnika, pločnici, šahtovi, prometni znakovi, horizontalna signalizacija',
    icon: '🛣️',
  },
  {
    id: 'cistoca',
    name: 'Čistoća d.o.o. Split',
    shortName: 'Čistoća Split',
    email: 'info@cistoca-split.hr',
    categories: ['waste', 'vandalism'],
    description: 'Divlja odlagališta, pretrpani kontejneri, pokidane kante, hitno pranje ulica',
    icon: '🗑️',
  },
  {
    id: 'parking',
    name: 'Split Parking d.o.o.',
    shortName: 'Split Parking',
    email: 'info@splitparking.hr',
    categories: [],
    description: 'Oštećenja parkirnih mjesta, pokidani stupići, blokade pješačkih prolaza',
    icon: '🅿️',
  },
  {
    id: 'obala',
    name: 'Splitska obala d.o.o.',
    shortName: 'Splitska obala',
    email: 'info@splitska-obala.hr',
    categories: [],
    description: 'Oštećenja na gradskim plažama, tuševi, rampe za invalide, rive',
    icon: '🏖️',
  },
  {
    id: 'promet',
    name: 'Promet d.o.o. Split',
    shortName: 'Promet Split',
    email: 'info@promet-split.hr',
    categories: [],
    description: 'Uništene ili vandalizirane autobusne stanice, info ploče na stajalištima',
    icon: '🚌',
  },
  {
    id: 'marjan',
    name: 'JU Park-šuma Marjan',
    shortName: 'Park Marjan',
    email: 'info@park-marjan.hr',
    categories: [],
    description: 'Sva oštećenja, suha ili pala stabla i problemi isključivo unutar Parka Marjan',
    icon: '🌲',
  },
]

export function getSuggestedCompanies(category: string): Company[] {
  const primary = COMPANIES.filter((c) => c.categories.includes(category))
  const rest = COMPANIES.filter((c) => !c.categories.includes(category))
  return [...primary, ...rest]
}
