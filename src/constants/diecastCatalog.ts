export interface ModelMakerPattern {
    name: string;
    aliases: string[];
    skuPatterns: RegExp[];
    defaultScale?: string;
}

export interface CarMakeEntry {
    name: string;
    aliases: string[];
    modelKeywords: string[];
}

/**
 * Canonical Diecast Model Makers with OCR aliases and box-art SKU / catalog code regexes.
 * Ordered so specific sub-brands (e.g., Kaido House, Tomica Limited Vintage) match before parent brands.
 */
export const MODEL_MAKER_CATALOG: ModelMakerPattern[] = [
    {
        name: 'Kaido House',
        aliases: [
            'kaido house',
            'kaidohouse',
            'ka1do house',
            'kaido works',
            'kaidoworks',
            'jun imai',
        ],
        skuPatterns: [/\bKHMG[- ]?\d{2,4}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'MINI GT',
        aliases: [
            'mini gt',
            'minigt',
            'mini-gt',
            'm1n1 gt',
            'mini 6t',
            'm1nigt',
            'tsm-model',
            'tsm model',
            'truescale miniatures',
            'true scale miniatures',
        ],
        skuPatterns: [
            /\bMGT[- ]?\d{4,6}(?:-[A-Z0-9]{1,4})?\b/i,
            /\bMGTac\d{2,5}\b/i,
        ],
        defaultScale: '1:64',
    },
    {
        name: 'Pop Race',
        aliases: [
            'pop race',
            'poprace',
            'pop-race',
            'p0p race',
            'pop rage',
            'pop race world',
            'poprace world',
        ],
        skuPatterns: [
            /\bPR[- ]?64[- ]?\d{3,5}[A-Z]?\b/i,
            /\bPR\d{5,6}\b/i,
            /\bPOP64[- ]?\d{2,5}\b/i,
        ],
        defaultScale: '1:64',
    },
    {
        name: 'Inno64',
        aliases: [
            'inno64',
            'inno 64',
            '1nno64',
            'inno-models',
            'inno models',
            'innomodels',
        ],
        skuPatterns: [/\bIN64[- ]?[A-Z0-9]{3,8}\b/i, /\bIN18[- ]?[A-Z0-9]{3,8}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Tarmac Works',
        aliases: [
            'tarmac works',
            'tarmacworks',
            'tarmac',
            'global64',
            'road64',
            'hobby64',
            'collab64',
        ],
        skuPatterns: [/\bT(?:64|43)[A-Z]?[- ]?[A-Z0-9-]{3,10}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Tomica Limited Vintage',
        aliases: [
            'tomica limited vintage',
            'limited vintage neo',
            'tomytec',
            'tlvn',
        ],
        skuPatterns: [/\bLV-N?\d{2,4}[a-z]?\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Tomica',
        aliases: [
            'tomica',
            'tomica premium',
            'takara tomy',
            'takaratomy',
        ],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Hot Wheels',
        aliases: [
            'hot wheels',
            'hotwheels',
            'hot-wheels',
            'hw premium',
            'car culture',
            'team transport',
            'red line club',
            'treasure hunt',
            'hw exotics',
            'hw boulevard',
            'mattel',
        ],
        skuPatterns: [
            /\b(?:F|G|H|J)[A-Z]{2}\d{2}\b/,
            /\b\d{1,3}\/250\b/,
        ],
        defaultScale: '1:64',
    },
    {
        name: 'Matchbox',
        aliases: [
            'matchbox',
            'match box',
            'mbx',
            'moving parts',
            'matchbox collectors',
        ],
        skuPatterns: [/\bMB\d{3,4}\b/i, /\b\d{1,3}\/100\b/],
        defaultScale: '1:64',
    },
    {
        name: 'Para64',
        aliases: ['para64', 'para 64', 'paragon models', 'paragon 64'],
        skuPatterns: [/\bPA[- ]?\d{4,6}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'BBR Models',
        aliases: ['bbr models', 'bbr exclusive', 'bbr 1/64', 'bbr'],
        skuPatterns: [/\bBBR(?:64|43|18)[- ]?[A-Z0-9]{2,8}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Time Micro',
        aliases: ['time micro', 'timemicro', 'time-micro'],
        skuPatterns: [/\bTM64[- ]?[A-Z0-9]{2,8}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'CM Model',
        aliases: ['cm model', 'cmmodel', 'cm-model', 'cm 64'],
        skuPatterns: [/\bCM64[- ]?[A-Z0-9-]{2,8}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'LCD Models',
        aliases: ['lcd models', 'lcd model', 'lcd64'],
        skuPatterns: [/\bLCD(?:64|43|18)\d{2,5}[A-Z]?\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'PosterCars',
        aliases: ['postercars', 'poster cars', 'hypercar league'],
        skuPatterns: [/\bPC\d{2,3}\b/],
        defaultScale: '1:64',
    },
    {
        name: 'Ignition Model',
        aliases: ['ignition model', 'ignitionmodel', 'ig-model'],
        skuPatterns: [/\bIG\d{4}\b/],
        defaultScale: '1:64',
    },
    {
        name: 'Hobby Japan',
        aliases: ['hobby japan', 'hobbyjapan', 'hj64'],
        skuPatterns: [/\bHJ(?:64|43)\d{4}[A-Z]?\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'PGM',
        aliases: ['pgm model', 'pgm-model', 'private goods model', 'pgm'],
        skuPatterns: [/\bPGM[- ]?\d{4,6}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Almost Real',
        aliases: ['almost real', 'almostreal', 'ar box'],
        skuPatterns: [/\bALM?\d{5,6}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'MotorHelix',
        aliases: ['motorhelix', 'motor helix'],
        skuPatterns: [/\bMH(?:64|18)[A-Z0-9-]{2,8}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'BM Creations',
        aliases: ['bm creations', 'bmcreations', 'bmc 1/64'],
        skuPatterns: [/\b64B\d{4}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Sparky',
        aliases: ['sparky', 'spark model', 'spark models'],
        skuPatterns: [/\bY\d{3}\b/],
        defaultScale: '1:64',
    },
    {
        name: 'Era Car',
        aliases: ['era car', 'eracar', 'era64'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Greenlight',
        aliases: ['greenlight', 'green light', 'greenlight collectibles'],
        skuPatterns: [/\bGL[- ]?\d{5}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Auto World',
        aliases: ['auto world', 'autoworld'],
        skuPatterns: [/\bAW(?:64|SP)\d{3,5}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'Johnny Lightning',
        aliases: ['johnny lightning', 'johnnylightning'],
        skuPatterns: [/\bJL[A-Z]{2}\d{3,5}\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'M2 Machines',
        aliases: ['m2 machines', 'm2machines'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Majorette',
        aliases: ['majorette'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Kyosho',
        aliases: ['kyosho'],
        skuPatterns: [/\bKS\d{5}[A-Z]?\b/i],
        defaultScale: '1:64',
    },
    {
        name: 'AUTOart',
        aliases: ['autoart', 'auto art'],
        skuPatterns: [],
        defaultScale: '1:18',
    },
    {
        name: 'Schuco',
        aliases: ['schuco'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Solido',
        aliases: ['solido'],
        skuPatterns: [/\bS(?:64|43|18)\d{4,5}\b/i],
        defaultScale: '1:43',
    },
    {
        name: 'Bburago',
        aliases: ['bburago', 'burago'],
        skuPatterns: [],
        defaultScale: '1:43',
    },
    {
        name: 'Maisto',
        aliases: ['maisto', 'maisto design'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'CCA',
        aliases: ['cca', 'cool chic auto'],
        skuPatterns: [],
        defaultScale: '1:64',
    },
    {
        name: 'Jada Toys',
        aliases: ['jada toys', 'jada', 'pink slips', 'dub city'],
        skuPatterns: [],
        defaultScale: '1:24',
    },
];

/**
 * Canonical Real-World Car Manufacturers (Makes) with typo/OCR aliases and iconic car model signatures.
 * Model keywords enable resolving the car manufacturer even when box art shows only a graphical badge/crest.
 */
export const CAR_MAKE_CATALOG: CarMakeEntry[] = [
    {
        name: 'Mercedes-Benz',
        aliases: [
            'mercedes-benz',
            'mercedes benz',
            'mercedes-amg',
            'mercedes amg',
            'mercedes-maybach',
            'mercedes',
            'mercedez-benz',
            'mercedez',
            'mercedex',
            'merceds',
            'benz',
            'daimler',
        ],
        modelKeywords: [
            '190e',
            'clk gtr',
            'clk-gtr',
            'clk dtm',
            '300 sl',
            '300sl',
            'gullwing',
            'amg gt',
            'amg one',
            'sls amg',
            'slr mclaren',
            'c63',
            'e63',
            'g63',
            's63',
            's680',
            'g-class',
            'g-wagen',
            'unimog',
            'sauber c9',
            'w196',
            'w124',
            'w140',
            'w201',
            '560 sec',
            '500 e',
            'evo ii',
        ],
    },
    {
        name: 'Ferrari',
        aliases: ['ferrari', 'ferari', 'ferarri', 'scuderia ferrari'],
        modelKeywords: [
            'f40',
            'f50',
            'enzo',
            'laferrari',
            'sf90',
            '296 gtb',
            '296 gts',
            '296 gt3',
            '488 gt3',
            '488 gte',
            '488 pista',
            '458 italia',
            '458 speciale',
            'f8 tributo',
            '812 superfast',
            '812 competizione',
            'daytona sp3',
            'monza sp1',
            'monza sp2',
            'testarossa',
            '512 bb',
            '512 tr',
            '250 gto',
            '250 testa rossa',
            '288 gto',
            '308 gtb',
            '355 challenge',
            'f355',
            '360 modena',
            'f430',
            '599 gto',
            '599xx',
            'fxx-k',
            'fxx k',
            '499p',
            'purosangue',
            'roma',
            '12cilindri',
        ],
    },
    {
        name: 'Porsche',
        aliases: ['porsche', 'porshe', 'porche', 'porsche motorsport'],
        modelKeywords: [
            '911',
            '992',
            '991',
            '997',
            '996',
            '993',
            '964',
            '930',
            '935',
            '959',
            '944',
            '928',
            '962',
            '956',
            '917',
            '963',
            '918 spyder',
            'carrera gt',
            'gt3 rs',
            'gt2 rs',
            'gt4 rs',
            'cayman',
            'boxster',
            'taycan',
            'panamera',
            'macan',
            'cayenne',
            '356',
            'dakar',
            'weissach',
            'rexy',
            'roxy',
        ],
    },
    {
        name: 'Lamborghini',
        aliases: ['lamborghini', 'lamborgini', 'lambo', 'automobili lamborghini', 'squadra corse'],
        modelKeywords: [
            'countach',
            'aventador',
            'huracan',
            'huracán',
            'revuelto',
            'miura',
            'diablo',
            'murcielago',
            'murciélago',
            'gallardo',
            'sesto elemento',
            'veneno',
            'centenario',
            'sian',
            'sián',
            'essenza scv12',
            'sc63',
            'urus',
            'reventon',
            'sterrato',
            'svj',
        ],
    },
    {
        name: 'Nissan',
        aliases: ['nissan', 'nisan', 'nismo'],
        modelKeywords: [
            'skyline',
            'gt-r',
            'gtr',
            'r32',
            'r33',
            'r34',
            'r35',
            'hakosuka',
            'kenmeri',
            'silvia',
            's13',
            's14',
            's15',
            '180sx',
            '240sx',
            'fairlady',
            '300zx',
            '350z',
            '370z',
            '400z',
            'stagea',
            'cefiro',
            'laurel',
        ],
    },
    {
        name: 'Datsun',
        aliases: ['datsun'],
        modelKeywords: ['240z', '260z', '280z', '280zx', '510 pro street', '510 wagon', 'bluebird 510', 'sunny truck', 'hakotora'],
    },
    {
        name: 'Toyota',
        aliases: ['toyota', 'gazoo racing', 'toyota gazoo', 'trd'],
        modelKeywords: [
            'supra',
            'a80',
            'a90',
            'gr86',
            'gt86',
            'ae86',
            'sprinter trueno',
            'corolla levin',
            'gr yaris',
            'gr corolla',
            'celica',
            'mr2',
            'chaser',
            'jzx100',
            'soarer',
            '2000gt',
            'century',
            'land cruiser',
            'hilux',
            'tacoma',
            'tundra',
            'alphard',
            'vellfire',
        ],
    },
    {
        name: 'Honda',
        aliases: ['honda', 'mugen', 'hrc'],
        modelKeywords: [
            'civic',
            'type r',
            'ek9',
            'eg6',
            'ef9',
            'fd2',
            'fk8',
            'fl5',
            's2000',
            'nsx',
            'integra',
            'dc2',
            'dc5',
            'prelude',
            'cr-x',
            'crx',
            'city turbo',
            'beat',
            's660',
            'acty',
        ],
    },
    {
        name: 'Acura',
        aliases: ['acura'],
        modelKeywords: ['arx-06', 'arx-05', 'rsx', 'integra type s'],
    },
    {
        name: 'Mazda',
        aliases: ['mazda', 'mazdaspeed', 'efini'],
        modelKeywords: [
            'rx-7',
            'rx7',
            'fd3s',
            'fc3s',
            'savanna',
            'rx-8',
            'rx8',
            'rx-3',
            '787b',
            'mx-5',
            'miata',
            'eunos roadster',
            'cosmo',
        ],
    },
    {
        name: 'Subaru',
        aliases: ['subaru', 'sti', 'subaru tecnicas'],
        modelKeywords: ['impreza', 'wrx', '22b', 'gc8', 'gdb', 'brz', 'forester', 'legacy', 'levorg', 'sambar'],
    },
    {
        name: 'Mitsubishi',
        aliases: ['mitsubishi', 'ralliart'],
        modelKeywords: ['lancer evolution', 'lancer evo', 'evo vi', 'evo viii', 'evo ix', 'evo x', 'pajero', '3000gt', 'gto', 'eclipse', 'starion', 'galant'],
    },
    {
        name: 'BMW',
        aliases: ['bmw', 'bmw m', 'bmw motorsport', 'alpina'],
        modelKeywords: ['m3', 'm4', 'm5', 'm2', 'm1', 'm6', 'm8', 'e30', 'e36', 'e46', 'e92', 'g80', 'g82', '2002 turbo', '3.0 csl', 'z4 gt3', 'm hybrid v8', 'i8'],
    },
    {
        name: 'McLaren',
        aliases: ['mclaren', 'mc laren'],
        modelKeywords: ['f1 gtr', 'mclaren f1', 'p1', 'senna', 'speedtail', 'elva', 'solus gt', '720s', '750s', '765lt', '600lt', '675lt', '570s', 'artura', 'mp4/4', 'mp4-12c'],
    },
    {
        name: 'Bugatti',
        aliases: ['bugatti'],
        modelKeywords: ['chiron', 'veyron', 'bolide', 'mistral', 'divo', 'centodieci', 'la voiture noire', 'eb110', 'tourbillon', 'type 35', 'type 57'],
    },
    {
        name: 'Pagani',
        aliases: ['pagani'],
        modelKeywords: ['zonda', 'huayra', 'utopia', 'imola', 'cinque', 'tricolore'],
    },
    {
        name: 'Koenigsegg',
        aliases: ['koenigsegg', 'konigsegg'],
        modelKeywords: ['jesko', 'agera', 'regera', 'gemera', 'one:1', 'cc850', 'ccxr', 'ccx'],
    },
    {
        name: 'Aston Martin',
        aliases: ['aston martin', 'aston-martin', 'astonmartin'],
        modelKeywords: ['valkyrie', 'valhalla', 'vulcan', 'vantage', 'db5', 'db9', 'db11', 'db12', 'dbs', 'one-77', 'victor'],
    },
    {
        name: 'Audi',
        aliases: ['audi', 'audi sport', 'abt sportsline'],
        modelKeywords: ['r8 lms', 'audi r8', 'rs6', 'rs7', 'rs4', 'rs2', 'rs3', 'tt rs', 'sport quattro', 'ur-quattro', 'e-tron gt', 's1 quattro'],
    },
    {
        name: 'Volkswagen',
        aliases: ['volkswagen', 'vw'],
        modelKeywords: ['golf gti', 'golf r', 'beetle', 'kafer', 'käfer', 'scirocco', 'corrado', 'kombi', 't1 bus', 't2 bus', 'id.r'],
    },
    {
        name: 'Ford',
        aliases: ['ford', 'ford performance', 'cosworth'],
        modelKeywords: ['mustang', 'gt40', 'ford gt', 'escort rs', 'sierra rs', 'focus rs', 'fiesta wrc', 'bronco', 'f-150', 'raptor', 'crown victoria', 'rs200', 'thunderbird'],
    },
    {
        name: 'Shelby',
        aliases: ['shelby', 'carroll shelby'],
        modelKeywords: ['shelby cobra', '427 cobra', 'daytona coupe', 'gt500', 'gt350'],
    },
    {
        name: 'Chevrolet',
        aliases: ['chevrolet', 'chevy'],
        modelKeywords: ['corvette', 'c8.r', 'z06', 'zr1', 'camaro', 'chevelle', 'impala', 'bel air', 'silverado', 'c10', 'el camino', 'nova', 'tahoe'],
    },
    {
        name: 'Dodge',
        aliases: ['dodge', 'mopar', 'srt'],
        modelKeywords: ['charger', 'challenger', 'hellcat', 'demon', 'viper', 'daytona', 'super bee', 'ram trx'],
    },
    {
        name: 'Alfa Romeo',
        aliases: ['alfa romeo', 'alfaromeo'],
        modelKeywords: ['giulia', 'gtam', '155 v6', '33 stradale', '8c competizione', '4c', 'montreal', 'gta 1300', 'spider veloce'],
    },
    {
        name: 'Lancia',
        aliases: ['lancia'],
        modelKeywords: ['delta integrale', 'hf integrale', 'stratos', '037 rally', 'delta s4', 'fulvia'],
    },
    {
        name: 'Maserati',
        aliases: ['maserati'],
        modelKeywords: ['mc12', 'mc20', 'granturismo', 'ghibli', 'quattroporte', 'shamall'],
    },
    {
        name: 'Bentley',
        aliases: ['bentley'],
        modelKeywords: ['continental gt', 'continental gt3', 'flying spur', 'bentayga', 'batur', 'bacalar', 'speed 8'],
    },
    {
        name: 'Rolls-Royce',
        aliases: ['rolls-royce', 'rolls royce', 'rollsroyce'],
        modelKeywords: ['phantom', 'cullinan', 'ghost', 'wraith', 'spectre', 'silver shadow'],
    },
    {
        name: 'Lotus',
        aliases: ['lotus'],
        modelKeywords: ['emira', 'evija', 'exige', 'elise', 'esprit', 'evora', 'lotus 78', 'lotus 99t'],
    },
    {
        name: 'Jaguar',
        aliases: ['jaguar'],
        modelKeywords: ['xj220', 'e-type', 'f-type', 'xjr-9', 'xjr-12', 'd-type', 'c-type', 'project 8'],
    },
    {
        name: 'Land Rover',
        aliases: ['land rover', 'landrover', 'range rover'],
        modelKeywords: ['defender 90', 'defender 110', 'range rover', 'discovery', 'series ii'],
    },
    {
        name: 'Lexus',
        aliases: ['lexus'],
        modelKeywords: ['lfa', 'rc f', 'lc500', 'lc 500', 'is300', 'is500', 'lx600'],
    },
    {
        name: 'Infiniti',
        aliases: ['infiniti'],
        modelKeywords: ['q50', 'q60', 'g35', 'g37'],
    },
    {
        name: 'Cadillac',
        aliases: ['cadillac'],
        modelKeywords: ['v-series.r', 'ct5-v', 'ct4-v', 'blackwing', 'escalade', 'eldorado'],
    },
    {
        name: 'Jeep',
        aliases: ['jeep'],
        modelKeywords: ['wrangler', 'rubicon', 'gladiator', 'cherokee', 'wagoneer'],
    },
    {
        name: 'GMC',
        aliases: ['gmc'],
        modelKeywords: ['syclone', 'typhoon', 'hummer ev', 'sierra', 'vandura'],
    },
    {
        name: 'Pontiac',
        aliases: ['pontiac'],
        modelKeywords: ['firebird', 'trans am', 'pontiac gto', 'fiero'],
    },
    {
        name: 'Plymouth',
        aliases: ['plymouth'],
        modelKeywords: ['barracuda', 'hemi cuda', 'superbird', 'road runner'],
    },
    {
        name: 'Renault',
        aliases: ['renault'],
        modelKeywords: ['clio v6', 'megane rs', 'renault 5 turbo', 'r5 turbo'],
    },
    {
        name: 'Alpine',
        aliases: ['alpine'],
        modelKeywords: ['a110', 'a424'],
    },
    {
        name: 'Peugeot',
        aliases: ['peugeot'],
        modelKeywords: ['205 t16', '205 gti', '9x8', '905', '405 t16'],
    },
    {
        name: 'Citroën',
        aliases: ['citroen', 'citroën'],
        modelKeywords: ['2cv', 'ds 21', 'xsara wrc', 'c4 wrc'],
    },
    {
        name: 'Volvo',
        aliases: ['volvo', 'polestar'],
        modelKeywords: ['850 estate', '850 t-5r', '240 turbo', 'p1800', 'polestar 1'],
    },
    {
        name: 'Hyundai',
        aliases: ['hyundai', 'hyundai n'],
        modelKeywords: ['elantra n', 'i20 n', 'i30 n', 'n vision 74', 'ioniq 5 n', 'veloster n'],
    },
    {
        name: 'Kia',
        aliases: ['kia'],
        modelKeywords: ['stinger', 'ev6 gt'],
    },
    {
        name: 'Suzuki',
        aliases: ['suzuki'],
        modelKeywords: ['jimny', 'swift sport', 'cappuccino', 'escudo'],
    },
    {
        name: 'RUF',
        aliases: ['ruf', 'ruf automobile'],
        modelKeywords: ['ctr yellowbird', 'yellowbird', 'ctr3', 'scr'],
    },
    {
        name: 'Rimac',
        aliases: ['rimac'],
        modelKeywords: ['nevera', 'concept_one'],
    },
    {
        name: 'Gordon Murray',
        aliases: ['gordon murray', 'gma'],
        modelKeywords: ['t.50', 't.33'],
    },
    {
        name: 'De Tomaso',
        aliases: ['de tomaso', 'detomaso'],
        modelKeywords: ['pantera', 'p72', 'mangusta'],
    },
];

export const DEFAULT_MODEL_MAKERS: string[] = MODEL_MAKER_CATALOG.map(m => m.name);

export const DEFAULT_CAR_MAKES: string[] = CAR_MAKE_CATALOG.map(c => c.name);

export const KNOWN_SCALES: string[] = ['1:8', '1:12', '1:18', '1:24', '1:32', '1:43', '1:64', '1:87'];

export const CONDITIONS: string[] = [
    'Mint in Box',
    'Sealed / Blister',
    'Mint (Loose)',
    'Near Mint',
    'Good',
    'Fair',
    'Light Play',
    'Custom / Modified',
];

export const DEFAULT_COLLECTOR_TAGS: string[] = [
    'Chase',
    'Raw Chase',
    'Super Treasure Hunt',
    'Treasure Hunt',
    'Event Exclusive',
    'Mijo Exclusive',
    'RLC',
    'Wheel Swap',
    'Custom',
    'Signed',
    'Error',
];

export const DEFAULT_STORAGE_LOCATIONS: string[] = [
    'Display Case A',
    'Display Case B',
    'Acrylic Case',
    'Wall Pegboard',
    'Office Desk',
    'Storage Bin #1',
    'Storage Bin #2',
    'Boxed Closet',
];

/**
 * Resolves a raw user or OCR string to a canonical Model Maker if matched,
 * otherwise returns the trimmed input.
 */
export const resolveCanonicalModelMaker = (input: string): string | null => {
    const cleaned = input.trim().toLowerCase();
    if (!cleaned) return null;

    for (const entry of MODEL_MAKER_CATALOG) {
        if (entry.name.toLowerCase() === cleaned) return entry.name;
        for (const alias of entry.aliases) {
            if (alias === cleaned) return entry.name;
        }
    }
    return null;
};

/**
 * Resolves a raw user or OCR string (including common misspellings like "mercedex")
 * to a canonical Car Manufacturer if matched.
 */
export const resolveCanonicalCarMake = (input: string): string | null => {
    const cleaned = input.trim().toLowerCase();
    if (!cleaned) return null;

    for (const entry of CAR_MAKE_CATALOG) {
        if (entry.name.toLowerCase() === cleaned) return entry.name;
        for (const alias of entry.aliases) {
            if (alias === cleaned) return entry.name;
        }
    }
    return null;
};
