// Meditaties voor de tegel Meditatie. Alles in eigen woorden geschreven.
// Zelfde opbouw als systemisch/inhoud.js: [pauze] = stilte (standaard 6 seconden, of 'stilte' per meditatie).
// De workflow Oefeningen inspreken maakt hier ook mp3's van (meditatie/geluid/).

export const OEFENINGEN = [
  {
    id: 'adempauze', titel: 'Drie minuten adempauze', duur: '± 3 min', icoon: '⏸️',
    uitleg: 'Even stoppen midden op de dag.',
    tekst: `Ga rechtop zitten, met je voeten op de grond. Sluit je ogen als dat prettig is. [pauze]
Merk eerst op hoe het nu met je gaat. Welke gedachten zijn er? Welke gevoelens? Je hoeft niets te veranderen. [pauze]
Breng je aandacht nu naar je adem. Voel hoe de lucht naar binnen komt. En weer naar buiten gaat. [pauze]
Volg een paar ademhalingen helemaal. Het begin, het midden, het eind. [pauze]
Als je gedachten afdwalen, is dat niet erg. Breng ze vriendelijk terug naar je adem. [pauze]
Maak je aandacht nu wijder. Voel je hele lichaam. Hoe je zit. Hoe je ademt. [pauze]
Neem deze rust mee in de rest van je dag. Open je ogen als je er klaar voor bent.`,
  },
  {
    id: 'adem-tellen', titel: 'Adem tellen', duur: '± 4 min', icoon: '🔢',
    uitleg: 'Je hoofd tot rust brengen door je ademhalingen te tellen.',
    tekst: `Ga rustig zitten of liggen. Laat je schouders zakken. [pauze]
Adem een keer diep in. En lang uit. [pauze]
Laat je adem nu vanzelf gaan. Tel bij elke uitademing in stilte. Eén. [pauze]
Twee. [pauze]
Drie. [pauze]
Vier. [pauze]
Vijf. [pauze]
Kom je bij tien, begin dan weer bij één. Ben je de tel kwijt, dan is dat ook goed. Begin gewoon opnieuw. [pauze]
Ga zo nog even door, in je eigen tempo. [pauze]
Merk hoe je hoofd een beetje stiller wordt. [pauze]
Laat het tellen nu los. Voel alleen nog je adem. [pauze]
Adem nog een keer diep in. En weer uit. Open langzaam je ogen.`,
  },
  {
    id: 'vijf-zintuigen', titel: 'Terug in het nu', duur: '± 3 min', icoon: '🖐️',
    uitleg: 'Met je zintuigen landen in dit moment, fijn bij onrust.',
    tekst: `Ga zitten, en kijk rustig om je heen. [pauze]
Noem in stilte vijf dingen die je kunt zien. Neem de tijd voor elk ding. [pauze]
Noem nu vier dingen die je kunt voelen. Je voeten op de grond. De stoel onder je. Je kleren op je huid. [pauze]
Luister. Noem drie dingen die je kunt horen. Dichtbij, en verder weg. [pauze]
Noem twee dingen die je kunt ruiken. Of stel je een geur voor die je fijn vindt. [pauze]
En één ding dat je kunt proeven. [pauze]
Adem rustig in. En weer uit. Je bent hier, nu. [pauze]
Merk hoe het nu met je is, vergeleken met daarnet.`,
  },
  {
    id: 'vriendelijkheid', titel: 'Vriendelijk voor jezelf en anderen', duur: '± 4 min', icoon: '💚',
    uitleg: 'Goede wensen sturen, eerst naar jezelf en dan naar wie je dierbaar is.',
    tekst: `Ga rustig zitten. Leg een hand op je hart, als dat prettig voelt. [pauze]
Adem een paar keer rustig in en uit. [pauze]
Zeg in jezelf, langzaam: moge ik me veilig voelen. Moge ik gezond zijn. Moge ik rust vinden. [pauze]
Merk wat dat met je doet. Het hoeft niet meteen goed te voelen. [pauze]
Denk nu aan iemand van wie je veel houdt. Zie hem of haar voor je. [pauze]
Zeg in jezelf: moge jij je veilig voelen. Moge jij gezond zijn. Moge jij rust vinden. [pauze]
Denk nu aan iemand die je minder goed kent. Iemand die je vandaag zag. [pauze]
Wens ook hem of haar hetzelfde: veiligheid, gezondheid, rust. [pauze]
En als je wilt, denk je nu aan iemand met wie het moeilijk is. Alleen als het kan. [pauze]
Moge ook jij rust vinden. [pauze]
Breng je aandacht weer bij jezelf. Voel je hand op je hart. Adem rustig in. En weer uit.`,
  },
  {
    id: 'bodyscan', titel: 'Bodyscan', duur: '± 6 min', icoon: '🧘', stilte: 10,
    uitleg: 'Met je aandacht langzaam door je hele lichaam.',
    tekst: `Ga liggen op je rug, of zit gemakkelijk. Laat je armen naast je lichaam rusten. [pauze]
Adem een paar keer rustig in, en lang uit. [pauze]
Breng je aandacht naar je linkervoet. Je tenen, je voetzool, je hiel. Merk alles op wat je voelt. Warmte, kou, tintelingen, of niets. [pauze]
Ga nu naar je rechtervoet. Je tenen, je voetzool, je hiel. [pauze]
Laat je aandacht omhoog gaan, door je onderbenen. Je knieën. Je bovenbenen. [pauze]
Voel je bekken, en de plek waar je lichaam het bed of de stoel raakt. [pauze]
Ga naar je buik. Voel hoe die meebeweegt met je adem. [pauze]
Je onderrug. Je bovenrug. Je schouderbladen. Laat ze zwaar worden. [pauze]
Je borst. Voel je hart, en hoe je borst op en neer gaat. [pauze]
Je schouders. Je armen. Je handen, tot in je vingertoppen. [pauze]
Je nek. Je kaken. Je mond. Je wangen. Je ogen. Je voorhoofd. [pauze]
Voel nu je hele lichaam tegelijk. Eén geheel, dat ademt. [pauze]
Blijf hier nog even liggen, zo lang als je wilt.`,
  },
  {
    id: 'slaap-zwaar-worden', titel: 'Zwaar worden in je bed', duur: '± 6 min', icoon: '🛏️', stilte: 15,
    uitleg: 'Je lichaam stukje voor stukje laten ontspannen, tot je wegzakt.',
    tekst: `Ga lekker liggen, zoals je altijd in slaap valt. Trek de deken goed over je heen. [pauze]
Je hoeft nu niets meer te doen vandaag. Alles mag blijven liggen tot morgen. [pauze]
Adem rustig in door je neus. En laat de adem langzaam weer gaan. Nog een keer. In, en lang uit. [pauze]
Breng je aandacht naar je voeten. Laat ze zwaar worden. Zo zwaar, dat ze een beetje in het matras zakken. [pauze]
Die zwaarte trekt langzaam omhoog. In je enkels. Je kuiten. Je knieën. Je benen worden warm en zwaar. [pauze]
Je bovenbenen ontspannen. Je heupen zakken een beetje weg in het bed. [pauze]
Voel je buik. Die gaat vanzelf op en neer. Je hoeft er niets aan te doen. [pauze]
Je rug wordt zacht. Wervel voor wervel geef je je over aan het bed onder je. Het bed draagt je. [pauze]
Je borst wordt rustig. Je schouders zakken. Een beetje verder nog. [pauze]
De zwaarte stroomt door je armen naar beneden. Je bovenarmen. Je ellebogen. Je handen. Je vingers worden warm. [pauze]
Je nek ontspant. Je hoofd ligt zwaar in het kussen. [pauze]
Laat je kaken los. Je tong rust in je mond. Je wangen worden zacht. [pauze]
Je ogen worden zwaar. Het gebied tussen je wenkbrauwen wordt glad en stil. [pauze]
Je hele lichaam is nu zwaar en warm. Van je kruin tot je tenen. [pauze]
Als er gedachten komen, laat ze voorbij drijven. Als wolkjes. Je hoeft ze niet vast te houden. [pauze]
Je bent veilig. Je ligt goed. Er hoeft niets meer. [pauze]
Adem in. En adem uit. [pauze]
En laat je nu meezakken. Dieper. En dieper. In een rustige slaap.`,
  },
  {
    id: 'slaap-pad-naar-zee', titel: 'Een pad naar de zee', duur: '± 6 min', icoon: '🌊', stilte: 15,
    uitleg: 'Een rustige wandeling in je verbeelding, naar het water.',
    tekst: `Ga lekker liggen. Sluit je ogen. Adem een paar keer rustig in en uit. [pauze]
Stel je voor dat het avond is. De lucht is warm, en de zon staat al laag. [pauze]
Je loopt over een smal zandpad, tussen de duinen. Je voeten zijn bloot. Het zand is zacht en nog een beetje warm. [pauze]
Je hoort het zachte ruisen van de zee, nog een eind verderop. Elke stap brengt je er een beetje dichterbij. [pauze]
Er waait een lichte wind. Het helmgras beweegt langzaam heen en weer. [pauze]
Het pad gaat omhoog, over de laatste duin. En dan zie je de zee. Groot, en rustig. [pauze]
De lucht is oranje en roze. Het water glinstert in het laatste licht. [pauze]
Je loopt naar beneden, het strand op. Het zand wordt koeler, en een beetje vochtig. [pauze]
Je zoekt een plekje uit, en gaat zitten. Dan ga je liggen. Het zand vormt zich precies naar je lichaam. [pauze]
Je luistert naar de golven. Ze komen aan. En ze gaan weer terug. Aan. En terug. [pauze]
Adem mee met de golven. Inademen als het water aankomt. Uitademen als het weer wegtrekt. [pauze]
Bij elke golf neemt het water iets van de dag mee. Een gedachte. Een zorg. Een spanning. [pauze]
Je hoeft niets vast te houden. De zee neemt het mee, ver weg. [pauze]
De lucht wordt langzaam donkerder. De eerste sterren verschijnen. [pauze]
Je bent warm en veilig. De golven blijven komen, rustig en regelmatig. [pauze]
Aan. En terug. [pauze]
Aan. En terug. [pauze]
En je zakt weg, met de zee, in een diepe en rustige slaap.`,
  },
  {
    id: 'slaap-aftellen', titel: 'Aftellen naar de slaap', duur: '± 5 min', icoon: '🌙', stilte: 15,
    uitleg: 'Langzaam aftellen van tien naar één, met elke tel een stukje dieper.',
    tekst: `Ga lekker liggen, op je zij of op je rug. Laat je hoofd zwaar worden in het kussen. [pauze]
We gaan zo langzaam aftellen, van tien naar één. Bij elke tel zak je een stukje dieper weg. Je hoeft niets te doen, alleen te luisteren. [pauze]
Adem rustig in. En laat het lang uit. [pauze]
Tien. Je lichaam wordt zwaar. [pauze]
Negen. Je schouders zakken. Je hoeft niets meer te dragen. [pauze]
Acht. Je adem wordt vanzelf rustiger. [pauze]
Zeven. Je handen worden warm en zwaar. [pauze]
Zes. De geluiden om je heen klinken verder weg. [pauze]
Vijf. Je bent halverwege. Alles wordt zachter. [pauze]
Vier. Je gedachten worden trager. Ze mogen gaan. [pauze]
Drie. Je zakt dieper weg in het bed. [pauze]
Twee. Alles is goed zoals het is. [pauze]
Eén. Helemaal rust. [pauze]
Blijf hier maar liggen. Warm. Zwaar. Veilig. [pauze]
Er hoeft niets meer. Je mag nu slapen. [pauze]
Slaap lekker.`,
  },
];

export const GROEPEN = [
  { naam: 'Even rust', ids: ['adempauze', 'vijf-zintuigen', 'adem-tellen'] },
  { naam: 'Dieper ontspannen', ids: ['bodyscan', 'vriendelijkheid'] },
  { naam: 'Slapen', ids: ['slaap-zwaar-worden', 'slaap-pad-naar-zee', 'slaap-aftellen'] },
];
