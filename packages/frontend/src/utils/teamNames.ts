const PT: Record<string, string> = {
  // Grupo A
  'Mexico':                    'México',
  'Czechia':                   'Rep. Tcheca',
  'Czech Republic':            'Rep. Tcheca',
  'South Korea':               'Coreia do Sul',
  'Korea Republic':            'Coreia do Sul',
  'South Africa':              'África do Sul',

  // Grupo B
  'Canada':                    'Canadá',
  'Bosnia-Herzegovina':        'Bósnia-Herzegovina',
  'Bosnia and Herzegovina':    'Bósnia-Herzegovina',
  'Switzerland':               'Suíça',
  'Qatar':                     'Catar',

  // Grupo C
  'Brazil':                    'Brasil',
  'Scotland':                  'Escócia',
  'Haiti':                     'Haiti',
  'Morocco':                   'Marrocos',

  // Grupo D
  'Paraguay':                  'Paraguai',
  'Türkiye':                   'Turquia',
  'Turkey':                    'Turquia',
  'Australia':                 'Austrália',
  'United States':             'Estados Unidos',
  'USA':                       'Estados Unidos',

  // Grupo E
  'Ecuador':                   'Equador',
  'Germany':                   'Alemanha',
  'Ivory Coast':               'Costa do Marfim',
  "Côte d'Ivoire":             'Costa do Marfim',
  'Curaçao':                   'Curaçao',

  // Grupo F
  'Netherlands':               'Holanda',
  'Sweden':                    'Suécia',
  'Japan':                     'Japão',
  'Tunisia':                   'Tunísia',

  // Grupo G
  'Belgium':                   'Bélgica',
  'Iran':                      'Irã',
  'Egypt':                     'Egito',
  'New Zealand':               'Nova Zelândia',

  // Grupo H
  'Spain':                     'Espanha',
  'Uruguay':                   'Uruguai',
  'Saudi Arabia':              'Arábia Saudita',
  'Cape Verde':                'Cabo Verde',

  // Grupo I
  'Norway':                    'Noruega',
  'France':                    'França',
  'Senegal':                   'Senegal',
  'Iraq':                      'Iraque',

  // Grupo J
  'Argentina':                 'Argentina',
  'Austria':                   'Áustria',
  'Algeria':                   'Argélia',
  'Jordan':                    'Jordânia',

  // Grupo K
  'Colombia':                  'Colômbia',
  'Portugal':                  'Portugal',
  'Uzbekistan':                'Uzbequistão',
  'Congo DR':                  'Rep. Dem. do Congo',
  'DR Congo':                  'Rep. Dem. do Congo',

  // Grupo L
  'England':                   'Inglaterra',
  'Croatia':                   'Croácia',
  'Panama':                    'Panamá',
  'Ghana':                     'Gana',
};

export function ptName(englishName: string): string {
  return PT[englishName] ?? englishName;
}
