// Meditaties voor de tegel Meditatie. Alles in eigen woorden geschreven.
// Zelfde opbouw als systemisch/inhoud.js: [pauze] = stilte (standaard 6 seconden, of 'stilte' per meditatie); [pauze 30] = 30 seconden.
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
  {
    id: 'ochtend-landen', titel: 'Goedemorgen', duur: '± 2 min', icoon: '🌅',
    uitleg: 'Rustig wakker worden en de dag met aandacht beginnen.',
    tekst: `Goedemorgen. Blijf nog even liggen of zitten, zoals je nu bent. Je hoeft nog nergens heen. [pauze]
Adem een keer diep in. En rustig weer uit. Voel hoe je lichaam langzaam wakker wordt. [pauze]
Beweeg je vingers en je tenen een beetje. Rek je uit, als dat fijn voelt. Zo ver als je wilt. [pauze]
Merk op hoe je je vandaag voelt. Uitgerust, of nog moe. Vrolijk, of een beetje zwaar. Het mag er allemaal zijn. [pauze]
Luister naar de geluiden van de ochtend. Het huis. Buiten. Misschien vogels, of de wind. [pauze]
Bedenk nu één ding waar je vandaag naar uitkijkt. Iets kleins is ook goed. Een kop koffie. Een gesprek. Even buiten zijn. [pauze]
En kies één woord dat je vandaag mee wilt nemen. Bijvoorbeeld rust. Of geduld. Of plezier. [pauze]
Adem dat woord in. En adem rustig uit. [pauze]
Leg een hand op je hart en zeg in jezelf: vandaag doe ik wat ik kan, en dat is genoeg. [pauze]
Open je ogen, als ze nog dicht waren. Welkom in deze nieuwe dag.`,
  },
  {
    id: 'blaadjes-beek', titel: 'Blaadjes op de beek', duur: '± 3 min', icoon: '🍂', stilte: 8,
    uitleg: 'Gedachten en zorgen laten wegdrijven, fijn als je hoofd vol zit.',
    tekst: `Ga gemakkelijk zitten of liggen, en sluit je ogen. Adem een paar keer rustig in en uit. [pauze]
Stel je voor dat je aan de kant van een kleine beek zit. Het is een mooie dag. Het gras is zacht, en het water stroomt rustig voorbij. [pauze]
Op het water drijven blaadjes. Groene, gele, oranje blaadjes. Ze komen aandrijven, en ze drijven weer verder. [pauze]
Als er nu een gedachte opkomt, leg je die op een blaadje. Een zorg, een plan, een herinnering. Wat het ook is. [pauze]
Kijk hoe het blaadje met je gedachte langzaam wegdrijft. Steeds verder, tot je het niet meer ziet. [pauze]
Komt er een nieuwe gedachte, leg die dan op het volgende blaadje. Je hoeft er niets mee. Alleen neerleggen, en laten gaan. [pauze]
Soms blijft een gedachte even hangen, of komt hij steeds terug. Dat is niet erg. Leg hem gewoon opnieuw op een blaadje. [pauze]
Merk op dat jij aan de kant zit. Jij bent niet de beek. En jij bent niet je gedachten. Jij kijkt ernaar. [pauze]
Ga zo nog even door, in je eigen tempo. Gedachte op een blaadje. En laten drijven. [pauze]
Luister naar het zachte kabbelen van het water. Voel hoe je hoofd wat ruimer wordt. [pauze]
Laat het beeld van de beek nu langzaam vervagen. Voel weer je lichaam, en de plek waar je zit. [pauze]
Adem nog een keer diep in. En lang uit. Open je ogen als je er klaar voor bent.`,
  },
  {
    id: 'aanspannen-loslaten', titel: 'Aanspannen en loslaten', duur: '± 3 min', icoon: '💪', stilte: 7,
    uitleg: 'Spieren kort aanspannen en weer loslaten, zodat spanning wegvloeit.',
    tekst: `Ga lekker zitten of liggen. Adem een paar keer rustig in en uit. [pauze]
We gaan zo steeds een deel van je lichaam even aanspannen, en dan loslaten. Span niet te hard. Het mag nooit pijn doen. [pauze]
Begin bij je voeten. Krul je tenen stevig naar beneden. Houd vast. Nog even. En laat los. Voel het verschil. [pauze]
Span nu je benen aan. Duw je hielen in de grond of in het bed. Houd vast. En laat los. Je benen worden zwaar. [pauze]
Knijp je billen en je buik zachtjes samen. Houd vast. En laat los. Voel hoe je buik weer zacht wordt. [pauze]
Maak nu twee vuisten. Knijp ze stevig dicht. Voel de spanning in je handen en je armen. En laat los. Je vingers ontspannen. [pauze]
Trek je schouders omhoog, naar je oren. Hoog. Houd vast. En laat ze zakken. Helemaal naar beneden. [pauze]
Knijp je gezicht samen. Je ogen, je neus, je mond. Alsof je in een citroen bijt. Houd vast. En laat los. Je gezicht wordt glad en zacht. [pauze]
Span nu alles tegelijk aan. Je voeten, je benen, je buik, je handen, je schouders, je gezicht. Houd vast. En laat alles los. [pauze]
Voel hoe je hele lichaam nu zwaar en ontspannen is. Merk op hoe dat voelt. [pauze]
Adem rustig in. En laat met je uitademing het laatste beetje spanning wegvloeien. [pauze]
Blijf nog even zo zitten of liggen, zo lang als je wilt.`,
  },
  {
    id: 'veilige-plek', titel: 'Je veilige plek', duur: '± 3 min', icoon: '🏡', stilte: 8,
    uitleg: 'In gedachten naar een plek waar je je helemaal op je gemak voelt.',
    tekst: `Ga rustig zitten of liggen. Sluit je ogen, en adem een paar keer rustig in en uit. [pauze]
Stel je een plek voor waar je je helemaal veilig voelt. Dat kan een plek zijn die echt bestaat. Of een plek die je zelf verzint. Een strand, een bos, een kamer, een tuin. [pauze]
Neem de tijd om daar aan te komen. Kijk om je heen. Wat zie je? Welke kleuren zijn er? Hoe valt het licht? [pauze]
Luister. Wat hoor je op jouw plek? Misschien is het stil. Misschien hoor je water, of vogels, of zachte muziek. [pauze]
Voel wat er onder je voeten is. Zand, gras, een zacht kleed. Voel de temperatuur. Precies goed. [pauze]
Is er een geur? Misschien zee, of bloemen, of iets lekkers. [pauze]
Zoek op deze plek een fijn plekje uit om te zitten of te liggen. Hier kan niemand je iets doen. Hier hoef je niets. [pauze]
Voel hoe je lichaam zich ontspant. Je schouders zakken. Je adem wordt rustig en diep. [pauze]
Als je wilt, mag er iemand bij je zijn. Iemand die je vertrouwt. Of een dier. Of je bent er helemaal alleen. Jij kiest. [pauze]
Geniet nog even van je plek. Neem alles goed in je op. [pauze]
Weet dat je hier altijd terug kunt komen. Wanneer je maar wilt. Gewoon door je ogen te sluiten en te ademen. [pauze]
Neem het gevoel van rust mee. Kom langzaam terug, in de ruimte waar je nu bent. Beweeg je vingers. En open je ogen als je er klaar voor bent.`,
  },
  {
    id: 'slaap-dag-loslaten', titel: 'De dag laten gaan', duur: '± 5 min', icoon: '📦', stilte: 15,
    uitleg: 'Terugkijken op je dag en alles rustig opbergen tot morgen.',
    tekst: `Ga lekker liggen en sluit je ogen. Adem een paar keer rustig in, en lang uit. [pauze]
De dag is voorbij. Er is veel gebeurd, of misschien juist weinig. Het is goed zoals het was. [pauze]
Ga in gedachten terug naar vanochtend. Hoe werd je wakker? Wat deed je als eerste? Je hoeft het alleen even te bekijken. [pauze]
Loop rustig verder door je dag. De middag. Wie heb je gezien? Wat heb je gedaan? [pauze]
En de avond. Het eten. De laatste uren. Tot nu, nu je hier ligt. [pauze]
Stel je naast je bed een mooie doos voor, met een deksel. [pauze]
Is er iets van vandaag dat nog door je hoofd gaat? Een klusje, een gesprek, een zorg? Leg het in de doos. [pauze]
Is er iets wat je morgen nog moet doen? Leg het ook in de doos. Het is morgen nog precies zo. [pauze]
Is er iets wat niet goed ging? Je mag het erin leggen. Morgen is er weer een nieuwe kans. [pauze]
Doe nu het deksel op de doos. Alles is veilig opgeborgen. Je hoeft er vannacht niet meer op te passen. [pauze]
Denk nu aan één ding van vandaag waar je blij om bent. Een glimlach. Een fijn moment. Een lekker bord eten. Houd dat nog even vast. [pauze]
Zeg in jezelf: dank je wel voor deze dag. [pauze]
Voel hoe je lichaam zwaar wordt in het bed. Je hoofd is leeg en rustig. [pauze]
Adem in. En adem uit. [pauze]
Er hoeft niets meer. De dag is klaar. En jij mag nu slapen. [pauze]
Slaap lekker.`,
  },
  {
    id: 'slaap-langzaam-ademen', titel: 'Langzaam ademen naar de slaap', duur: '± 4 min', icoon: '🌬️', stilte: 12,
    uitleg: 'Je uitademing steeds een beetje langer maken, zodat je lichaam vanzelf tot rust komt.',
    tekst: `Ga lekker liggen. Leg een hand op je buik, als dat fijn voelt. Sluit je ogen. [pauze]
Adem gewoon zoals je nu ademt. Voel hoe je buik omhoog komt. En weer zakt. [pauze]
We gaan je uitademing nu een beetje langer maken dan je inademing. Dat vertelt je lichaam dat het veilig is om te rusten. [pauze]
Adem in door je neus, en tel in jezelf tot vier. Een, twee, drie, vier. En adem langzaam uit door je mond. Een, twee, drie, vier, vijf, zes. [pauze]
Nog een keer. In, twee, drie, vier. En uit, twee, drie, vier, vijf, zes. [pauze]
Ga zo verder, in je eigen tempo. Lang uitademen, alsof je heel zachtjes een kaarsje laat flakkeren zonder het uit te blazen. [pauze]
Met elke uitademing zak je een beetje verder weg in het bed. [pauze]
Als het tellen moeite kost, laat het dan los. Voel alleen nog de lange, zachte uitademing. [pauze]
In. En lang uit. [pauze]
Je hartslag wordt rustiger. Je schouders worden zwaar. Je handen worden warm. [pauze]
In. En lang uit. [pauze]
Je hoeft niets meer te doen. Je adem gaat nu vanzelf. Rustig en diep. [pauze]
Laat je meedrijven op je adem. Steeds dieper. [pauze]
Slaap lekker.`,
  },
  {
    id: 'slaap-regen', titel: 'Regen op het dak', duur: '± 5 min', icoon: '🌧️', stilte: 15,
    uitleg: 'Warm en droog in een knus huisje, terwijl buiten de regen valt.',
    tekst: `Ga lekker liggen en sluit je ogen. Trek de deken goed om je heen. [pauze]
Stel je voor dat je in een klein houten huisje ligt. Midden in een bos. Het is avond, en het is donker buiten. [pauze]
In de kachel brandt een rustig vuurtje. Je ziet het zachte oranje licht op de muren. Het hout knispert af en toe. [pauze]
Je ligt in een groot, zacht bed. De lakens zijn schoon en ruiken fris. Je hoofd ligt diep in het kussen. [pauze]
En dan begint het te regenen. Eerst een paar druppels op het dak. Tik. Tik. Tik. [pauze]
Dan meer. Een zacht en gelijkmatig geluid. De regen valt op het dak, op de bladeren, op het pad voor de deur. [pauze]
Jij ligt binnen. Warm en droog. De regen kan jou niets doen. Hij maakt het binnen alleen nog knusser. [pauze]
Luister naar de regen. Hij heeft geen haast. Hij valt gewoon, en blijft vallen. [pauze]
Adem rustig mee. In. En uit. Bij elke uitademing word je zwaarder in het bed. [pauze]
De regen spoelt de dag weg. Alles wat gedaan moest worden, is gedaan. Of het kan morgen. [pauze]
Het vuurtje in de kachel wordt kleiner. Het licht wordt zachter. [pauze]
Je ogen zijn zwaar. Je armen zijn zwaar. Je benen zijn zwaar. [pauze]
De regen tikt zachtjes door. Tik. Tik. Tik. [pauze]
Je bent veilig. Je bent warm. Er hoeft niets meer. [pauze]
Laat je meenemen door het geluid van de regen. Steeds verder weg. [pauze]
Slaap lekker.`,
  },
  {
    id: 'slaap-wolk', titel: 'Drijven op een wolk', duur: '± 5 min', icoon: '☁️', stilte: 15,
    uitleg: 'Licht en gedragen wegdrijven op een zachte wolk.',
    tekst: `Ga lekker liggen en sluit je ogen. Adem een keer diep in. En laat het langzaam gaan. [pauze]
Stel je voor dat er een grote, zachte wolk naast je bed zweeft. Wit en dik, als een berg watten. [pauze]
Je stapt erop, en gaat liggen. De wolk vormt zich precies naar je lichaam. Hij is zachter dan elk bed. [pauze]
De wolk draagt je helemaal. Je hoeft jezelf niet meer vast te houden. Laat je hoofd los. Je schouders. Je rug. Je benen. [pauze]
Langzaam gaat de wolk omhoog. Door het raam naar buiten, de nachtlucht in. Het is niet koud. De wolk houdt je warm. [pauze]
Onder je zie je de lichtjes van de huizen. Ze worden kleiner, en kleiner. [pauze]
Boven je is de hemel vol sterren. Ze twinkelen rustig. De maan schijnt zacht op je wolk. [pauze]
De wolk drijft heel langzaam verder. Er is geen haast. Geen bestemming. Alleen drijven. [pauze]
Als er een gedachte komt, laat je die van de wolk afglijden. Hij zweeft weg, de nacht in. [pauze]
Voel hoe licht je wordt. En tegelijk zo zwaar en lui. [pauze]
Adem in. En adem uit. De wolk deint zachtjes mee met je adem. [pauze]
Je bent veilig. De wolk laat je niet vallen. [pauze]
Je drijft verder, en verder. Steeds dieper de rust in. [pauze]
Laat je ogen maar dicht. Laat alles maar gaan. [pauze]
Slaap lekker.`,
  },
  {
    id: 'slaap-dankbaar', titel: 'Dankbaar in slaap vallen', duur: '± 5 min', icoon: '🙏', stilte: 15,
    uitleg: 'Met een warm gevoel de dag afsluiten door stil te staan bij wat goed was.',
    tekst: `Ga lekker liggen en sluit je ogen. Laat je lichaam zwaar worden in het bed. [pauze]
Adem rustig in. En lang uit. Nog een keer. [pauze]
Leg een hand op je hart, als dat fijn voelt. Voel de warmte van je hand. [pauze]
Denk aan iets van vandaag waar je dankbaar voor bent. Het mag heel klein zijn. Een kop thee. Een zonnestraal. Een lach. [pauze]
Zie het nog even voor je. Voel hoe fijn dat was. En zeg in jezelf: dank je wel. [pauze]
Denk nu aan iemand die je dierbaar is. Iemand in je gezin, of een vriend. Zie zijn of haar gezicht voor je. [pauze]
Wat waardeer je aan deze persoon? Zeg in jezelf: dank je wel dat je er bent. [pauze]
Denk nu aan je eigen lichaam. Het heeft je vandaag de hele dag gedragen. Je benen liepen. Je handen werkten. Je hart klopte, zonder dat je erom vroeg. [pauze]
Zeg ook tegen jezelf: dank je wel. [pauze]
En denk aan dit bed. Het dak boven je hoofd. De deken die je warm houdt. [pauze]
Voel hoe het warme gevoel van dankbaarheid zich door je lichaam verspreidt. Van je hart naar je armen. Naar je buik. Naar je benen. [pauze]
Laat dat warme gevoel je meenemen. Je hoeft nu niets meer. [pauze]
Adem in. En adem uit. [pauze]
Slaap lekker.`,
  },
  {
    id: 'slaap-wakker-nacht', titel: 'Als je \'s nachts wakker ligt', duur: '± 5 min', icoon: '🕯️', stilte: 15,
    uitleg: 'Voor als je midden in de nacht wakker wordt en niet meer in slaap komt.',
    tekst: `Je bent wakker geworden. Dat is niet erg. Het gebeurt iedereen wel eens. [pauze]
Kijk niet op de klok. Hoe laat het is, maakt nu niet uit. Je ligt in je bed, en je lichaam rust. Ook als je niet slaapt, rust je. [pauze]
Ga lekker liggen. Draai je om als dat prettiger is. Leg je hoofd goed op het kussen. [pauze]
Adem rustig in door je neus. En laat de lucht heel langzaam weer gaan. [pauze]
Misschien zijn er gedachten die door je hoofd malen. Dingen van morgen, of van vandaag. Dat is normaal, midden in de nacht lijkt alles groter dan het is. [pauze]
Zeg in jezelf: dit is voor morgen. Nu hoef ik er niets mee. [pauze]
Breng je aandacht naar je voeten. Voel hoe ze onder de deken liggen. Laat ze warm en zwaar worden. [pauze]
Voel je benen. Ze rusten op het matras. Ze hoeven nergens heen. [pauze]
Voel je buik. Die gaat vanzelf op en neer met je adem. [pauze]
Voel je handen. Laat ze open en zacht liggen. [pauze]
Voel je gezicht. Laat je kaken een beetje los. Je voorhoofd wordt glad. [pauze]
Luister naar de stilte van de nacht. Misschien hoor je iemand ademen. Of de wind. Of helemaal niets. [pauze]
Iedereen in huis slaapt. De wereld rust. En jij mag ook rusten. [pauze]
Adem in. En lang uit. [pauze]
Je hoeft je best niet te doen om te slapen. De slaap komt vanzelf, als je hem niet zoekt. [pauze]
Lig maar stil. Warm. Zwaar. Veilig. [pauze]
En laat de slaap zachtjes terugkomen.`,
  },
  {
    id: 'boosheid-plek', titel: 'Boosheid een plek geven', duur: '± 6 min', icoon: '🔥', stilte: 10,
    uitleg: 'Op de grond liggen, je boosheid voelen, ontdekken waar hij vandaan komt en hem een plek geven.',
    tekst: `Ga op de grond liggen, op je rug. Leg een kleed of een kussen onder je als je wilt. Laat je armen naast je lichaam liggen. [pauze]
Voel hoe de grond je draagt. Stevig. Hij beweegt niet. Hij houdt je vast, wat er ook in je gebeurt. [pauze]
Er is boosheid in je. Dat is goed. Je hoeft hem niet weg te duwen, en je hoeft er ook niets mee te doen. Hij mag er gewoon even zijn. [pauze]
Adem diep in door je neus. En blaas de lucht hoorbaar uit door je mond. Zo hard als je wilt. Nog een keer. In. En uit, met geluid. [pauze]
Nog twee keer. Laat bij elke uitademing wat stoom ontsnappen. [pauze]
Ga nu met je aandacht door je lichaam. Waar voel je de boosheid? In je kaken? Je vuisten? Je borst, je buik, je schouders? Zoek de plek waar hij het sterkst is. [pauze]
Hoe voelt het daar? Heet of koud? Strak, of juist trillend? Groot of klein? Kijk er alleen naar, met nieuwsgierigheid. [pauze]
Leg een hand op die plek, als dat kan. Adem ernaartoe. Je zegt in jezelf: ik zie je. Je mag er zijn. [pauze]
Merk op dat de boosheid een beetje kan veranderen als je er zo naar kijkt. Misschien wordt hij even sterker. Misschien zakt hij al wat. Alles is goed. [pauze]
Vraag nu zachtjes aan je boosheid: waar kom je vandaan? Wat is er gebeurd? Wacht rustig af wat er opkomt. Een beeld, een woord, een moment van vandaag. [pauze]
Boosheid komt vaak op als er een grens over is gegaan. Of als je je niet gezien of niet gehoord voelt. Of als je moe bent, en het even te veel is. Wat past bij jou, nu? [pauze]
Kijk ook of er iets onder de boosheid ligt. Soms zit er verdriet. Of teleurstelling. Of je voelt je machteloos. Of een beetje bang. Je hoeft het niet op te lossen. Alleen even zien. [pauze]
En voel eens: ken je dit gevoel van vroeger? Is het een oud gevoel, dat nu weer even wakker wordt? Hoort het helemaal bij nu, of ook een beetje bij toen? [pauze]
Je boosheid wil je eigenlijk beschermen. Hij komt voor je op. Zeg in jezelf: dank je wel dat je voor me opkomt. Ik heb je gehoord. [pauze]
Stel je nu voor dat je de boosheid een plek geeft. Niet in je borst, of in je vuisten. Maar naast je, op de grond. Hij mag er blijven. Maar hij hoeft niet meer aan het stuur. [pauze]
Voel hoe er ruimte komt waar hij eerst zat. Adem in die ruimte. Rustig in. En lang uit. [pauze]
Laat je lichaam nu nog zwaarder worden op de grond. Je kaken worden zacht. Je handen gaan open. Je schouders zakken. [pauze]
Vraag jezelf: wat heb ik nu nodig? Rust? Even naar buiten? Iets zeggen tegen iemand, maar dan later, als ik rustig ben? Of gewoon een kop thee. [pauze]
Je hoeft het nu niet te doen. Alleen weten wat je nodig hebt is al genoeg. [pauze]
Adem nog een paar keer rustig in en uit. Voel de grond onder je. Je bent hier. Je bent veilig. [pauze]
Beweeg langzaam je vingers en je tenen. Rol op je zij, en blijf daar nog even liggen. Kom dan rustig overeind, in je eigen tempo.`,
  },
  {
    id: 'stoom-afblazen', titel: 'Even stoom afblazen', duur: '± 2 min', icoon: '💨',
    uitleg: 'Kort en krachtig, voor als je ergens op dit moment flink van baalt.',
    tekst: `Ga staan, met je voeten stevig op de grond. Iets uit elkaar. [pauze]
Adem diep in door je neus. Houd je adem heel even vast. En blaas alles hard uit door je mond. Nog een keer. [pauze]
Schud nu je handen los. Eerst zachtjes, dan harder. Schud je armen. Je schouders. Schud de spanning eruit. [pauze]
Stamp een paar keer met je voeten op de grond. Links. Rechts. Links. Rechts. Voel hoe stevig je staat. [pauze]
Sta nu stil. Adem in, en laat het lang uit. Voel hoe je hart klopt. Hoe je lichaam tintelt. [pauze]
Adem nog drie keer rustig. In. En lang uit. [pauze]
Zeg in jezelf: ik ben boos, en dat mag. Ik hoef er nu niets mee. [pauze]
Voel je voeten op de grond. Je bent weer hier. Als je wilt, kun je nu verder met de meditatie Boosheid een plek geven.`,
  },
  {
    id: 'niet-lekker-in-je-vel', titel: 'Als je niet lekker in je vel zit', duur: '± 3 min', icoon: '🫶', stilte: 8,
    uitleg: 'Opmerken wat er is, het toelaten, onderzoeken en goed voor jezelf zorgen.',
    tekst: `Ga zitten of liggen, zoals het nu het fijnst is. Sluit je ogen. Adem een paar keer rustig in en uit. [pauze]
Je zit niet zo lekker in je vel. Dat is oké. Het hoort bij het leven. We gaan er even rustig naar kijken, in vier stapjes. [pauze]
Het eerste stapje is: opmerken. Wat voel je nu? Geef het een naam, in jezelf. Moe. Geïrriteerd. Somber. Onrustig. Leeg. Of iets anders. [pauze]
Het tweede stapje is: toelaten. Zeg in jezelf: dit is er nu, en dat mag. Je hoeft er niet tegen te vechten. Je hoeft het ook niet beter te maken. [pauze]
Het derde stapje is: onderzoeken. Waar voel je het in je lichaam? Ga er met je aandacht naartoe. Is het zwaar, strak, druk? Adem er rustig naartoe. [pauze]
Vraag jezelf: wat speelt er? Is er iets gebeurd? Heb ik te weinig geslapen? Mis ik iets, of iemand? Laat het antwoord vanzelf komen. Of niet. Ook dat is goed. [pauze]
Vraag ook: wat heeft dit deel van mij nodig? Rust? Troost? Iemand om mee te praten? Beweging? Of gewoon dat ik het even zie? [pauze]
Het vierde stapje is: goed voor jezelf zorgen. Leg een hand op je hart, of op de plek waar je het voelt. Voel de warmte van je hand. [pauze]
Zeg in jezelf, alsof je het zegt tegen een goede vriend: het is even moeilijk. Dat is niet erg. Ik ben er voor je. [pauze]
Blijf even zo zitten. Hand op je hart. Rustig ademen. [pauze]
Bedenk één klein ding dat je vandaag voor jezelf kunt doen. Iets kleins. Een wandeling, een bad, vroeg naar bed, iemand bellen. [pauze]
Adem nog een keer diep in. En lang uit. Open je ogen als je er klaar voor bent. Je hoeft het niet alleen te doen.`,
  },
  {
    id: 'onrust-zakken', titel: 'Als je onrustig of gespannen bent', duur: '± 3 min', icoon: '🌀', stilte: 8,
    uitleg: 'Je lichaam laten landen als je hoofd en hart te snel gaan.',
    tekst: `Ga zitten of liggen. Voel waar je lichaam de stoel, het bed of de grond raakt. [pauze]
Er is onrust in je. Je hart gaat misschien wat sneller. Je gedachten rennen. Dat is je lichaam dat wil opletten. Nu mag het weer even rusten. [pauze]
Druk je voeten zachtjes in de grond. Voel hoe stevig die is. Duw nog even. En laat los. [pauze]
Leg een hand op je borst en een hand op je buik. Voel je adem onder je handen bewegen. [pauze]
Adem in door je neus, tot in je buik. En adem heel langzaam uit, alsof je door een rietje blaast. [pauze]
Nog een keer. Rustig in. En heel lang uit. Je uitademing is langer dan je inademing. [pauze]
Ga zo even door. Bij elke uitademing zakt er iets van de spanning weg. Naar beneden, door je benen, de grond in. [pauze]
Als je gedachten blijven rennen, is dat goed. Je hoeft ze niet te stoppen. Breng je aandacht gewoon steeds terug naar je handen. En je adem. [pauze]
Zeg in jezelf: ik ben hier. Ik ben veilig. Dit gaat voorbij. [pauze]
Voel hoe je hart misschien al wat rustiger klopt. Hoe je schouders zakken. [pauze]
Adem nog een paar keer rustig, in je eigen tempo. [pauze]
Open langzaam je ogen. Kijk rustig om je heen, en noem in jezelf drie dingen die je ziet. Je bent weer hier.`,
  },
  {
    id: 'verdriet-toelaten', titel: 'Als je verdriet hebt', duur: '± 3 min', icoon: '💧', stilte: 10,
    uitleg: 'Zacht zijn voor jezelf als je je verdrietig of somber voelt.',
    tekst: `Ga lekker zitten of liggen. Pak een deken als je wilt. Sluit je ogen. [pauze]
Er is verdriet in je. Groot of klein. Je weet misschien waarom, of misschien ook niet. Het mag er zijn. [pauze]
Adem rustig in. En laat het zacht weer gaan. Als er tranen komen, laat ze maar komen. Tranen helpen je lichaam om los te laten. [pauze]
Voel waar het verdriet zit. Misschien in je keel. Achter je ogen. In je borst. Leg daar zachtjes een hand. [pauze]
Stel je voor dat je het verdriet vasthoudt zoals je een klein kind zou vasthouden. Zacht. Zonder haast. Zonder dat het weg moet. [pauze]
Zeg in jezelf: het doet pijn. En dat is begrijpelijk. Ik ben bij je. [pauze]
Verdriet laat zien dat iets of iemand belangrijk voor je is. Dat je liefhebt. Dat je om iets geeft. [pauze]
Als je wilt, denk je aan wat je mist, of wat je kwijt bent. Kijk er alleen even naar. Met zachte ogen. [pauze]
Voel dat je niet alleen bent. Iedereen kent verdriet. Er zijn mensen die van je houden, ook nu. [pauze]
Adem rustig. Je hand blijft op je hart. Voel de warmte. [pauze]
Het verdriet mag blijven zo lang als het nodig heeft. Het komt en het gaat, zoals golven. [pauze]
Adem nog een keer diep in. En lang uit. Blijf nog even zitten of liggen, zo lang als je wilt. Wees lief voor jezelf, de rest van de dag.`,
  },
  {
    id: 'lang-tien-minuten', titel: 'Tien minuten rust', duur: '± 10 min', icoon: '🍃', stilte: 14,
    uitleg: 'Rustig landen in je adem en je lichaam, met lange stiltes.',
    tekst: `Ga gemakkelijk zitten of liggen. Zet je telefoon op stil en leg hem weg. De komende tien minuten zijn alleen voor jou. [pauze]
Sluit je ogen als dat prettig is. Of laat je blik zacht naar beneden rusten. [pauze]
Adem een keer diep in door je neus. En laat de adem langzaam gaan door je mond. Nog een keer. In. En lang uit. [pauze]
Laat je adem nu weer vanzelf gaan. Je hoeft hem niet te sturen. Kijk alleen hoe hij komt en gaat. [pauze]
Voel waar je de adem het duidelijkst merkt. Bij je neus. In je borst. Of in je buik. Kies die plek, en blijf daar met je aandacht. [pauze 20]
Misschien merk je dat je gedachten afdwalen. Naar vandaag, naar morgen, naar iets wat nog moet. Dat is gewoon wat een hoofd doet. Zie het, en kom vriendelijk terug bij je adem. [pauze 25]
Breng je aandacht nu naar je voeten. Voel hoe ze de grond raken, of het bed. Laat ze zwaar worden. [pauze]
Je benen. Laat je knieën los, en je bovenbenen. Alles mag een beetje zakken. [pauze]
Je buik. Laat hem zacht worden. Je hoeft hem niet in te houden. Hij gaat vanzelf op en neer. [pauze]
Je rug. Voel hoe je gedragen wordt door de stoel of het bed onder je. Je hoeft jezelf niet overeind te houden. [pauze]
Je schouders. Laat ze een stukje zakken, weg van je oren. En nog een stukje. [pauze]
Je armen en je handen. Laat ze open en zwaar rusten. [pauze]
Je nek. Je kaken. Laat je tanden een beetje los van elkaar. Je tong rust in je mond. [pauze]
Je ogen, en het plekje tussen je wenkbrauwen. Laat het glad worden. [pauze]
Voel nu je hele lichaam tegelijk. Zittend of liggend. Ademend. Hier. [pauze 30]
Luister nu naar de geluiden om je heen. Dichtbij. En verder weg. Je hoeft ze geen naam te geven. Ze komen en ze gaan, net als je adem. [pauze 40]
Ga terug naar je adem. Bij elke uitademing laat je een beetje meer los. [pauze]
Zeg in jezelf bij het inademen: ik ben hier. En bij het uitademen: het is goed. [pauze 30]
Blijf nu even in de stilte. Er hoeft niets te gebeuren. Je mag gewoon zijn. [pauze 90]
Merk hoe het nu met je is. Misschien wat rustiger. Misschien wat zwaarder. Alles is goed zoals het is. [pauze]
Adem een keer wat dieper in. Beweeg zachtjes je vingers en je tenen. [pauze 8]
Rek je uit als je daar zin in hebt. En open langzaam je ogen. Neem deze rust mee, de rest van je dag.`,
  },
  {
    id: 'lang-kwartier', titel: 'Een kwartier voor jezelf', duur: '± 15 min', icoon: '⛰️', stilte: 15,
    uitleg: 'Adem, lichaam en een rustige plek in de bergen, met veel ruimte voor stilte.',
    tekst: `Neem de tijd om goed te gaan zitten of liggen. Zorg dat je het warm genoeg hebt. Het komende kwartier hoef je nergens anders te zijn. [pauze]
Sluit je ogen. Adem een paar keer diep in. En lang en langzaam uit. Alsof je een zucht slaakt. [pauze]
Laat je adem nu zijn eigen ritme vinden. Rustig. Vanzelf. [pauze 20]
Merk op hoe het vandaag met je gaat. Ben je moe? Onrustig? Blij? Verdrietig? Je hoeft er niets mee. Zeg alleen tegen jezelf: zo is het nu. [pauze 20]
Breng je aandacht naar je adem in je buik. Leg er een hand op als je wilt. Voel hoe je buik rijst bij het inademen. En zakt bij het uitademen. [pauze 25]
Tel nu in stilte met je adem mee. Adem in, twee, drie, vier. En uit, twee, drie, vier, vijf, zes. [pauze]
Nog een keer. In, twee, drie, vier. Uit, twee, drie, vier, vijf, zes. [pauze]
Ga zo in je eigen tempo verder. Een korte inademing en een lange uitademing. Daar wordt je lichaam rustig van. [pauze 40]
Laat het tellen nu los. Adem gewoon. [pauze]
Ga met je aandacht langzaam door je lichaam, van boven naar beneden. Begin bij je kruin. Je voorhoofd. Je ogen. Laat ze zacht worden. [pauze]
Je wangen. Je mond. Je kaken. Laat alles los wat je vasthoudt. [pauze]
Je nek en je schouders. Daar zit vaak de spanning van de dag. Adem er naartoe. En laat bij het uitademen los. [pauze 15]
Je armen, tot in je vingertoppen. Warm en zwaar. [pauze]
Je borst. Je hart. Voel hoe het rustig klopt. Het werkt de hele dag voor je, zonder dat je erom vraagt. [pauze 15]
Je buik. Je onderrug. Je bekken. Laat alles zakken. [pauze]
Je benen. Je knieën. Je kuiten. Je voeten. Helemaal tot in je tenen. [pauze 20]
Stel je nu voor dat je op een rustig plekje in de bergen zit. Een warme steen of een bankje, ergens op een pad tussen de olijfbomen. [pauze]
De zon is zacht. Er waait een licht briesje. Ver beneden je ligt de zee, glinsterend en blauw. [pauze]
Je hoort een vogel. Misschien in de verte een hond, of een klok van een dorp. Verder is het stil. [pauze 20]
Hier hoef je niets. Niemand wil iets van je. Je zit alleen maar, en kijkt. [pauze 30]
Kijk naar de zee in de verte. Golven komen en gaan, de hele dag, zonder haast. Net als je adem. Net als je gedachten. [pauze 45]
Als er een gedachte komt, zie hem dan als een wolkje boven de zee. Het drijft voorbij. Je kijkt ernaar, en laat het gaan. [pauze 60]
Voel de warmte van de zon op je gezicht. En de rust van de bergen om je heen. Ze staan hier al heel lang. Rustig. Stevig. [pauze]
Misschien voel je die rust ook in jezelf. Stevig, zoals een berg. Wat er ook voorbijwaait. [pauze 60]
Blijf hier nu even in stilte. Gewoon zitten, en ademen. [pauze 90]
Langzaam laat je het beeld van de bergen los. Je weet dat je er altijd naar terug kunt. [pauze]
Voel weer de plek waar je nu echt zit of ligt. Het gewicht van je lichaam. De lucht op je huid. [pauze]
Adem een keer wat dieper in. Beweeg je vingers en je tenen. Draai je hoofd een beetje heen en weer. [pauze 8]
Dank jezelf dat je dit kwartier voor jezelf hebt genomen. Open langzaam je ogen, als je er klaar voor bent.`,
  },
  {
    id: 'slaap-lang-tien', titel: 'Tien minuten naar de slaap', duur: '± 10 min', icoon: '🌛', stilte: 15,
    uitleg: 'Langzaam wegzakken, met aftellen en lange stiltes. Je hoeft niet te luisteren tot het eind.',
    tekst: `Ga lekker liggen in je bed. Leg je telefoon weg, met het geluid zacht. Trek de deken over je heen. [pauze 10]
De dag is voorbij. Wat nog moet, kan morgen. Je mag nu alles even neerleggen. [pauze]
Adem rustig in door je neus. En langzaam weer uit. Laat bij elke uitademing een beetje van de dag uit je lichaam stromen. [pauze]
Voel het matras onder je. Het kussen onder je hoofd. Je hoeft jezelf nergens meer vast te houden. Het bed draagt je. [pauze]
Laat je voeten zwaar worden. Je benen. Ze zakken een beetje weg in het bed. [pauze]
Je heupen. Je buik. Je rug. Warm en zwaar. [pauze]
Je schouders. Je armen. Je handen. Ze liggen stil en zwaar naast je. [pauze]
Je nek. Je gezicht. Je ogen. Alles wordt zacht en stil. [pauze 25]
We gaan nu langzaam aftellen, van tien naar één. Bij elk getal zak je een beetje dieper weg. Je hoeft niets te doen. Alleen luisteren, en ademen. [pauze 10]
Tien. Je lichaam is zwaar. [pauze]
Negen. Je adem wordt langzamer. [pauze]
Acht. Gedachten mogen komen en gaan. Je hoeft ze niet te volgen. [pauze]
Zeven. Dieper. En rustiger. [pauze]
Zes. Je bent veilig. Er hoeft niets meer. [pauze 25]
Vijf. Je zakt verder weg, als een blad dat zachtjes naar de grond dwarrelt. [pauze 25]
Vier. Warm. En zwaar. [pauze 25]
Drie. Je bed is zacht, de nacht is stil. [pauze 30]
Twee. Laat alles los. [pauze 30]
Eén. [pauze 40]
Blijf nu zo liggen. Rustig ademend. Als je nog wakker bent, is dat niet erg. Voel alleen hoe je ademt, in, en uit. [pauze 45]
Elke uitademing brengt je een beetje dichter bij de slaap. [pauze 60]
Slaap lekker. [pauze 60]
Welterusten.`,
  },
  {
    id: 'slaap-lang-kwartier', titel: 'Een avondwandeling naar de slaap', duur: '± 15 min', icoon: '🌌', stilte: 20,
    uitleg: 'Een lange, rustige reis door een stil dorp in de bergen, onder de sterren, tot je in slaap valt.',
    tekst: `Ga goed liggen, zoals je altijd in slaap valt. Zorg dat je het warm hebt. Leg je telefoon weg. [pauze 10]
Adem een paar keer diep in. En lang uit. Bij elke uitademing zak je een beetje verder in het bed. [pauze]
Laat je adem nu vanzelf gaan. Rustig en langzaam. [pauze]
Voel je lichaam van onder naar boven zwaar worden. Je voeten. Je benen. Je heupen. [pauze]
Je buik, die zachtjes op en neer gaat. Je rug, die zwaar in het matras ligt. [pauze]
Je schouders zakken. Je armen. Je handen. [pauze]
Je gezicht wordt zacht. Je kaken laten los. Je ogen rusten. [pauze 25]
Stel je nu voor dat het een warme avond is. De zon is net onder. De lucht boven de bergen kleurt roze en daarna diepblauw. [pauze]
Je loopt langzaam door een stil wit dorp. De straatjes zijn smal, en de stenen onder je voeten zijn nog een beetje warm van de dag. [pauze]
Er staan bloempotten bij de deuren. Achter een raam brandt een lampje. Ergens klinkt zacht een stem, en dan is het weer stil. [pauze 25]
Je hebt geen haast. Elke stap is langzaam. Elke stap maakt je wat rustiger. [pauze 25]
Je loopt het dorp uit, over een smal pad tussen de olijfbomen. De bladeren ritselen zacht in de avondwind. [pauze]
Het ruikt naar aarde, naar kruiden, naar de warme avond. [pauze 25]
Je komt bij een open plek met zacht gras. Je gaat liggen en kijkt omhoog. [pauze]
De lucht is nu donker. Eén voor één verschijnen de sterren. Eerst een paar. Dan steeds meer. [pauze 30]
Ver beneden je, aan de kust, twinkelen de lichtjes. En daarachter ligt de zee, donker en stil. [pauze 30]
Je ligt hier helemaal veilig. De aarde draagt je, net zoals je bed je nu draagt. [pauze 30]
Bij elke uitademing word je zwaarder. Je zakt een beetje dieper in het zachte gras. [pauze 30]
Als er een gedachte komt, leg je hem bij een ster. Daar mag hij blijven tot morgen. Je hoeft hem nu niet vast te houden. [pauze 40]
De sterren zijn rustig. De nacht is rustig. Jij bent rustig. [pauze 40]
Hoor hoe stil het is. Alleen de wind in de bomen. En je eigen adem. In. En uit. [pauze 60]
Je ogen zijn zwaar. Je lichaam is zwaar. Alles mag nu slapen. [pauze 60]
Laat je meevoeren door de stilte van de nacht. Dieper. En dieper. [pauze 90]
Slaap lekker. [pauze 60]
Welterusten.`,
  },
  {
    id: 'lang-adem-golven', titel: 'Ademen als de zee', duur: '± 10 min', icoon: '🌊', stilte: 14,
    uitleg: 'Je adem laten gaan als golven op het strand, tot je hoofd stil wordt.',
    tekst: `Ga gemakkelijk zitten of liggen. Leg je handen op je buik of op je benen. De komende tien minuten hoef je niets anders te doen. [pauze]
Sluit je ogen. Adem een keer diep in. En laat de lucht langzaam ontsnappen. [pauze]
Stel je voor dat je aan het strand zit, aan het eind van de middag. Het zand is warm. De zee is rustig. [pauze]
Kijk naar de golven. Een golf komt aan. Hij rolt het strand op. En trekt zich weer terug. [pauze]
Laat je adem met de golven meegaan. Bij het inademen komt de golf naar je toe. Bij het uitademen trekt hij zich terug. [pauze 20]
In. De golf komt. Uit. De golf gaat. [pauze]
Je hoeft je adem niet te maken. Hij komt vanzelf, net als de zee. Jij kijkt alleen. [pauze 25]
Merk hoe de golven nooit haast hebben. Soms een grote golf, soms een kleine. Allemaal goed. [pauze 20]
Zo is het ook met je adem. Soms diep, soms ondiep. Je hoeft niets te verbeteren. [pauze 25]
Als er een gedachte komt, zie hem dan als een schelp die aanspoelt. Je ziet hem liggen. En de volgende golf neemt hem weer mee. [pauze 30]
Luister naar het ruisen. Het aanrollen. Het terugtrekken. Steeds weer. [pauze 30]
Voel hoe je lichaam meebeweegt. Je buik gaat omhoog als de golf komt. Je buik zakt als de golf gaat. [pauze 25]
Bij elke golf die terugtrekt, neemt de zee een beetje spanning mee. Uit je schouders. Uit je kaken. Uit je handen. [pauze 30]
Blijf nu een tijdje stil bij de golven. Adem in met de zee. En adem uit met de zee. [pauze 90]
De zon zakt een beetje. Het licht op het water wordt goud. Alles is rustig. [pauze 30]
Merk hoe stil het in je is geworden. Net zo stil als het water, ver weg aan de horizon. [pauze 45]
Langzaam laat je het strand los. Je weet dat de zee er altijd is, en dat je er altijd naar terug kunt. [pauze]
Voel weer de plek waar je zit of ligt. Adem een keer wat dieper in. Beweeg je vingers en je tenen. [pauze 8]
Open langzaam je ogen. Neem het ritme van de zee mee in de rest van je dag.`,
  },
  {
    id: 'lang-bodyscan', titel: 'Uitgebreide bodyscan', duur: '± 15 min', icoon: '🧘', stilte: 18,
    uitleg: 'Een lange, rustige reis door je hele lichaam, deel voor deel.',
    tekst: `Ga op je rug liggen, op bed, op de bank of op een matje. Leg je armen naast je lichaam, met je handpalmen open. Zorg dat je het warm hebt. [pauze]
Sluit je ogen. Adem een paar keer rustig in, en lang uit. Voel hoe je lichaam zwaar wordt. [pauze]
We gaan langzaam door je hele lichaam. Je hoeft niets te veranderen. Je kijkt alleen, met vriendelijke aandacht. Wat je voelt is goed. En als je niets voelt, is dat ook goed. [pauze 20]
Begin bij je linkervoet. Je grote teen. De andere tenen. De ruimte tussen je tenen. [pauze]
Je voetzool. Je hiel, die op de ondergrond rust. De bovenkant van je voet. Je enkel. [pauze 20]
Ga naar je linkeronderbeen. Je scheenbeen. Je kuit, die zwaar op de grond ligt. [pauze]
Je linkerknie. De voorkant, de achterkant, de zijkanten. [pauze]
Je linkerbovenbeen. Groot en sterk. Laat het zwaar worden. [pauze 20]
Ga nu naar je rechtervoet. Je tenen. Je voetzool. Je hiel. Je enkel. [pauze 20]
Je rechteronderbeen. Je scheen. Je kuit. [pauze]
Je rechterknie. En je rechterbovenbeen. Laat het meezakken. [pauze 20]
Voel nu allebei je benen tegelijk. Van je tenen tot je heupen. Zwaar en rustig. [pauze 25]
Breng je aandacht naar je bekken. Je billen, die het gewicht van je lichaam dragen. Je heupen. [pauze]
Je buik. Voel hoe hij zachtjes op en neer gaat. Bij het inademen een beetje omhoog. Bij het uitademen zakt hij weer. [pauze 25]
Je onderrug. Vaak zit daar wat spanning. Adem ernaartoe, en laat hem breed en zacht worden. [pauze 20]
Je bovenrug. Je schouderbladen. Laat ze wegzakken in de ondergrond. [pauze]
Je borst. Voel je hart kloppen, als dat lukt. Je ribben, die bij elke ademhaling wat uit elkaar gaan. [pauze 25]
Je linkerschouder. Je bovenarm. Je elleboog. Je onderarm. Je pols. Je hand, tot in je vingertoppen. [pauze 20]
Je rechterschouder. Je bovenarm. Je elleboog. Je onderarm. Je pols. Je hand, tot in je vingertoppen. [pauze 20]
Je nek. De achterkant, waar je hoofd op rust. De voorkant, je keel. Laat slikken als dat nodig is. [pauze]
Je kaken. Laat je tanden los van elkaar. Je tong rust in je mond. Je lippen zijn zacht. [pauze]
Je wangen. Je neus. Voel de koele lucht naar binnen gaan, en de warme lucht naar buiten. [pauze 20]
Je ogen. Laat ze zwaar in hun kassen rusten. Je oogleden. Je wenkbrauwen. Je voorhoofd, glad en breed. [pauze]
De achterkant van je hoofd. En je kruin, helemaal bovenop. [pauze 25]
Voel nu je hele lichaam tegelijk. Van je kruin tot je tenen. Eén geheel, dat ademt. [pauze 30]
Stel je voor dat je hele lichaam meeademt. Bij het inademen stroomt er rust naar binnen, tot in je tenen. Bij het uitademen stroomt alle spanning weg. [pauze 60]
Blijf zo liggen. Je hoeft nergens heen. [pauze 90]
Merk hoe je lichaam nu voelt, vergeleken met het begin. Misschien zwaarder. Misschien warmer. Misschien lichter. [pauze 20]
Dank je lichaam. Het draagt je, elke dag, zonder dat je erom vraagt. [pauze]
Adem een keer wat dieper in. Beweeg je vingers en je tenen. Rek je uit, als je wilt. [pauze 8]
Draai je rustig op je zij, en kom langzaam overeind wanneer je er klaar voor bent. Of blijf gewoon liggen, als het bedtijd is.`,
  },
  {
    id: 'lang-zware-dag', titel: 'Na een zware dag', duur: '± 12 min', icoon: '🫂', stilte: 14,
    uitleg: 'Als alles even te veel was: zacht voor jezelf zijn en het neerleggen.',
    tekst: `Ga zitten of liggen, op een plek waar je even niet gestoord wordt. Je hoeft nu niets meer te regelen. [pauze]
Sluit je ogen. Leg een hand op je hart, of op je buik. Voel de warmte van je eigen hand. [pauze]
Adem diep in. En zucht hoorbaar uit. Nog een keer, als dat goed voelt. [pauze]
Het was een zware dag. Dat mag je gewoon tegen jezelf zeggen. Het was veel. [pauze 20]
Merk op wat je nu voelt. Moe. Leeg. Boos. Verdrietig. Misschien alles door elkaar. Je hoeft het niet op te lossen. Kijk er alleen naar. [pauze 25]
Waar voel je het in je lichaam? Een zware borst. Een knoop in je buik. Gespannen schouders. Leg je aandacht daar, zacht, zonder iets te willen. [pauze 25]
Adem naar die plek toe. Stel je voor dat je adem er ruimte maakt. Een beetje maar. [pauze 25]
Zeg in jezelf, langzaam: dit is moeilijk. [pauze]
Moeilijke dagen horen bij het leven. Iedereen heeft ze. Je bent niet de enige. [pauze]
Mag ik nu vriendelijk zijn voor mezelf. [pauze 25]
Denk eens terug aan de dag. Je hoeft niet alles opnieuw te beleven. Kijk er alleen naar, als naar een film in de verte. [pauze 20]
Welk moment was het zwaarst? Zie het even. En adem rustig. [pauze 25]
Stel je voor dat een goede vriend jou die dag zag. Wat zou hij of zij tegen je zeggen? Misschien: je hebt je best gedaan. Misschien: kom maar even zitten. [pauze 30]
Zeg dat nu ook tegen jezelf. Met dezelfde zachte stem. [pauze 30]
Stel je nu voor dat je een grote, stevige doos voor je hebt. Leg alles wat zwaar was erin. De zorgen. De drukte. De woorden die pijn deden. [pauze 25]
Doe het deksel erop. De doos blijft bestaan, je kunt er morgen weer naar kijken. Maar nu hoef je hem niet te dragen. Zet hem een stukje bij je vandaan. [pauze 30]
Voel hoe je lichaam iets lichter wordt. Je schouders zakken. Je adem wordt wat ruimer. [pauze 30]
Zoek nu één klein ding van vandaag dat wel goed was. Een kop koffie. Een lach. Een moment buiten. Hoe klein ook. [pauze 30]
Laat dat kleine goede ding even bij je zijn. Het mag er ook zijn, naast al het zware. [pauze 45]
Blijf nog wat in de stilte. Je hand op je hart. Je adem rustig. Je hoeft niets. [pauze 60]
Zeg tot slot tegen jezelf: het is genoeg geweest voor vandaag. Ik mag nu rusten. [pauze]
Adem een keer diep in. En lang uit. Open langzaam je ogen. Wees de rest van de avond zacht voor jezelf.`,
  },
  {
    id: 'lang-hoofd-leeg', titel: 'Je hoofd leegmaken', duur: '± 10 min', icoon: '🍃', stilte: 16,
    uitleg: 'Gedachten opmerken, een naam geven en laten wegstromen met een bergbeek.',
    tekst: `Ga rustig zitten. Zet je voeten plat op de grond en laat je handen op je benen rusten. [pauze]
Sluit je ogen. Adem een paar keer diep in, en lang uit. [pauze]
Misschien is het druk in je hoofd. Lijstjes, zorgen, gesprekken die nog doorgaan. Dat is goed. We gaan er rustig naar kijken. [pauze 20]
Luister een tijdje naar wat er allemaal in je hoofd langskomt. Zonder er iets mee te doen. Alsof je naar een radio luistert die zacht aan staat. [pauze 25]
Geef nu elke gedachte een kort naampje. Is het iets wat nog moet? Zeg dan in jezelf: plannen. Ben je aan het piekeren? Zeg: zorgen. Denk je terug aan iets? Zeg: herinnering. [pauze 30]
Je hoeft de gedachte niet af te maken. Naampje geven, en weer terug naar je adem. [pauze 30]
Stel je nu voor dat je naast een bergbeek zit. Helder water stroomt over de stenen, naar beneden, richting het dal. [pauze]
Je hoort het water klateren. Je voelt de koelte die ervan afkomt. [pauze 20]
Leg elke gedachte die komt op het water. Kijk hoe de beek hem meeneemt, om de bocht, uit het zicht. [pauze 30]
Komt dezelfde gedachte terug? Leg hem dan gewoon opnieuw op het water. Zo vaak als nodig. [pauze 30]
Soms neem je ongemerkt een gedachte mee, en zit je er middenin. Dat geeft niet. Merk het op, en ga weer naast de beek zitten. [pauze 30]
Merk hoe het water nooit stilstaat. Het stroomt maar door. Jij mag blijven zitten. [pauze 60]
Misschien wordt het nu wat stiller in je hoofd. Er zitten meer ruimte en meer rust tussen de gedachten. [pauze 30]
Blijf in die ruimte. Alleen het water. Alleen je adem. [pauze 90]
Laat het beeld van de beek langzaam los. [pauze]
Als er nog iets is wat je echt niet mag vergeten, schrijf het straks op. Dan hoeft je hoofd het niet meer vast te houden. [pauze]
Adem een keer wat dieper in. Beweeg je handen en voeten. Open langzaam je ogen, met een wat leger hoofd.`,
  },
  {
    id: 'slaap-lang-lichaam', titel: 'Langzaam loslaten in bed', duur: '± 15 min', icoon: '🛌', stilte: 20,
    uitleg: 'Aanspannen en loslaten, rustig ademen en dan wegzakken. Voor als je lichaam nog aan staat.',
    tekst: `Ga lekker liggen in je bed. Op je rug, of zoals jij het fijnst ligt. Trek de deken over je heen. Leg je telefoon weg. [pauze 10]
Adem een paar keer diep in. En laat elke keer een lange zucht gaan. [pauze]
We gaan je lichaam stukje voor stukje laten weten dat de dag voorbij is. Eerst even aanspannen, dan helemaal loslaten. [pauze 10]
Begin bij je voeten. Krul je tenen, en span je voeten aan. Houd even vast. [pauze 5]
En laat los. Voel hoe je voeten warm en zwaar worden. [pauze]
Span nu je benen aan. Duw je knieën een beetje naar elkaar. Houd vast. [pauze 5]
En laat los. Je benen zakken weg in het matras. [pauze]
Span je billen en je buik aan. Even vasthouden. [pauze 5]
En loslaten. Je buik wordt zacht. Je heupen zakken. [pauze]
Maak vuisten van je handen, en span je armen aan. Vasthouden. [pauze 5]
En laat los. Je armen liggen zwaar naast je. Je vingers ontspannen. [pauze]
Trek je schouders op naar je oren. Hoog. Vasthouden. [pauze 5]
En laat ze vallen. Voel hoe ver ze zakken. [pauze]
Knijp je ogen dicht, en trek je gezicht samen. Even vasthouden. [pauze 5]
En laat los. Je gezicht wordt glad. Je kaken los. Je voorhoofd zacht. [pauze 25]
Je hele lichaam is nu losgelaten. Je hoeft geen spier meer te gebruiken. Het bed draagt alles. [pauze 25]
Breng je aandacht nu naar je adem. We gaan hem rustig wat langer maken. Adem in, terwijl ik tel. Een. Twee. Drie. Vier. [pauze 2]
En uit. Een. Twee. Drie. Vier. Vijf. Zes. [pauze 4]
Nog een keer. In. Twee. Drie. Vier. [pauze 2]
En uit. Twee. Drie. Vier. Vijf. Zes. [pauze 4]
Ga zo verder in je eigen tempo. Korter in, langer uit. Bij elke uitademing zak je wat dieper weg. [pauze 90]
Laat het tellen nu los. Je adem gaat vanzelf. Langzaam. En diep. [pauze 30]
Merk hoe warm je lichaam is. Hoe zwaar. Hoe stil. [pauze 30]
Als er nog gedachten komen over vandaag of morgen, zeg dan zacht in jezelf: later. Nu is het nacht. [pauze 60]
Je bent veilig. Je ligt goed. Je hebt vandaag genoeg gedaan. [pauze 90]
Laat je nu wegzakken. Steeds verder. In een zachte, diepe slaap. [pauze 120]
Slaap lekker. [pauze 90]
Welterusten.`,
  },
  {
    id: 'slaap-lang-strand', titel: 'Een avond aan het strand', duur: '± 15 min', icoon: '🏖️', stilte: 22,
    uitleg: 'Wegdromen bij de zee in de avond, met het ruisen van de golven, tot je slaapt.',
    tekst: `Ga goed liggen. Zorg dat je het warm hebt. Laat je hoofd zwaar in het kussen zakken. [pauze 10]
Adem rustig in. En lang uit. Nog een keer. Voel hoe je lichaam zwaarder wordt bij elke uitademing. [pauze]
Laat je voeten los. Je benen. Je heupen. Ze zakken weg in het bed. [pauze]
Je buik. Je rug. Je schouders. Alles wordt zwaar en warm. [pauze]
Je armen. Je handen. Je nek. Je gezicht. Zacht en stil. [pauze 25]
Stel je nu voor dat je aan het strand bent, aan het eind van een warme dag. De meeste mensen zijn al naar huis. [pauze]
Je loopt op blote voeten door het zand. Het is nog warm van de zon. Het geeft een beetje mee bij elke stap. [pauze 25]
Je loopt naar de rand van het water. De golven spoelen zachtjes over je voeten. Koel en fris. En dan weer weg. [pauze 25]
De zon zakt achter de bergen. De lucht wordt oranje, dan roze, dan zacht paars. [pauze 25]
Je vindt een fijn plekje in het zand. Je spreidt een grote zachte deken uit, en gaat liggen. [pauze]
Het zand vormt zich naar je lichaam. Je ligt precies goed. [pauze 25]
Luister naar de zee. Een golf rolt aan. En trekt zich weer terug. Een golf rolt aan. En trekt zich terug. [pauze 30]
Laat je adem met de golven meegaan. In, als de golf komt. Uit, als hij gaat. [pauze 30]
In de verte gaan langs de kust de lichtjes aan. Een vissersbootje dobbert op het water, met een klein lampje. [pauze 30]
Boven je verschijnt de eerste ster. En nog een. Langzaam wordt de lucht een donkere deken vol lichtjes. [pauze 40]
De lucht is zacht en warm. Een licht briesje strijkt over je gezicht. Het ruikt naar zout en zee. [pauze 40]
Elke golf neemt iets mee. Een gedachte. Een zorg. Een beetje van de dag. De zee neemt het mee, ver weg. [pauze 45]
Je wordt zwaarder. Je zakt dieper in het warme zand. [pauze 60]
Het ruisen van de zee wordt zachter. Verder weg. Als een slaapliedje. [pauze 90]
Laat je meevoeren. Op de golven. In de slaap. [pauze 90]
Slaap lekker. [pauze 60]
Welterusten.`,
  },
  {
    id: 'slaap-lang-nacht', titel: 'Weer in slaap komen', duur: '± 20 min', icoon: '🌘', stilte: 20,
    uitleg: 'Voor als je midden in de nacht wakker ligt en je hoofd gaat malen. Lang en rustig, met veel stilte.',
    tekst: `Je ligt wakker, midden in de nacht. Dat is vervelend, maar niet erg. Je hoeft nu niet te slapen. Je mag gewoon rusten. [pauze 10]
Kijk niet op de klok. De tijd doet er nu niet toe. [pauze]
Ga lekker liggen. Draai je om als dat nodig is. Trek de deken goed over je heen. [pauze 10]
Adem rustig in door je neus. En heel langzaam weer uit door je mond, alsof je door een rietje blaast. [pauze]
Nog een keer. Rustig in. En heel langzaam uit. [pauze]
Ook al slaap je niet, je lichaam rust nu wel uit. Liggen met je ogen dicht is ook rust. Dat is genoeg. [pauze 25]
Merk op wat er in je hoofd gebeurt. Misschien malen er gedachten rond. Over morgen. Over iets wat gebeurd is. [pauze]
's Nachts lijken problemen altijd groter dan overdag. Dat is normaal. Je hoeft ze nu niet op te lossen. Ze kunnen wachten tot het licht is. [pauze 25]
Stel je voor dat je ze in een la legt. Je doet de la zachtjes dicht. Morgen kun je hem weer openmaken. [pauze 30]
Breng je aandacht naar je voeten onder de deken. Voel hoe warm ze zijn. [pauze]
Laat die warmte langzaam omhoog stromen. Door je benen. Je heupen. Je buik. [pauze 25]
Je borst. Je schouders. Je armen, tot in je handen. [pauze 25]
Je nek. Je gezicht. Je ogen worden zwaar. [pauze 30]
Luister naar de stilte van de nacht. Misschien hoor je iemand naast je ademen. Of de wind om het huis. Of een hond, ver weg in het dal. [pauze 30]
Iedereen slaapt nu. Het dorp slaapt. De bergen slapen. Jij mag ook rusten. [pauze 45]
Stel je nu voor dat je in gedachten heel zachtjes door een stil huis loopt. Alle lampen zijn uit. Alleen het maanlicht valt door de ramen. [pauze 25]
Je loopt langs de kamers. Overal is het rustig. Iedereen ligt warm in bed. Alles is veilig en goed. [pauze 30]
Je loopt naar buiten, naar het terras. De nacht is koel en helder. Boven de bergen staat de maan, groot en zilver. [pauze 30]
Het dal is donker en stil. Hier en daar brandt nog een lichtje. Ver weg ligt de zee, met een zilveren streep van de maan. [pauze 40]
Je adem wordt net zo rustig als de nacht. Langzaam in. En nog langzamer uit. [pauze 45]
Je loopt weer naar binnen, terug naar je bed. Het is warm en zacht. Je kruipt onder de deken. [pauze 40]
Tel nu zachtjes je uitademingen, van honderd terug. Honderd. Negenennegentig. Achtennegentig. Ga in je eigen tempo verder. Raak je de tel kwijt, dan is dat juist goed. Begin gewoon ergens opnieuw. [pauze 90]
Laat het tellen los wanneer je wilt. Je adem gaat vanzelf. Langzaam. En rustig. [pauze 60]
Je lichaam is zwaar. Je ogen zijn zwaar. Je gedachten worden zachter, en vager, als mist in het dal. [pauze 60]
Je bent veilig. Het is nacht. Er hoeft niets. [pauze 90]
Laat je meezakken. Terug in de slaap. [pauze 120]
Welterusten.`,
  },
];

export const GROEPEN = [
  { naam: 'Langer: 10 en 15 minuten', ids: ['lang-tien-minuten', 'lang-kwartier'] },
  { naam: 'Even rust', ids: ['ochtend-landen', 'adempauze', 'vijf-zintuigen', 'adem-tellen', 'lang-adem-golven'] },
  { naam: 'Dieper ontspannen', ids: ['bodyscan', 'aanspannen-loslaten', 'vriendelijkheid', 'lang-bodyscan'] },
  { naam: 'Als het even niet gaat', ids: ['boosheid-plek', 'stoom-afblazen', 'niet-lekker-in-je-vel', 'onrust-zakken', 'verdriet-toelaten', 'lang-zware-dag'] },
  { naam: 'Bij een vol hoofd', ids: ['blaadjes-beek', 'veilige-plek', 'lang-hoofd-leeg'] },
  { naam: 'Slapen', ids: ['slaap-zwaar-worden', 'slaap-dag-loslaten', 'slaap-langzaam-ademen', 'slaap-aftellen', 'slaap-dankbaar', 'slaap-lang-lichaam'] },
  { naam: 'Langer slapen: 10 en 15 minuten', ids: ['slaap-lang-tien', 'slaap-lang-kwartier'] },
  { naam: 'Wegdromen', ids: ['slaap-pad-naar-zee', 'slaap-regen', 'slaap-wolk', 'slaap-lang-strand'] },
  { naam: 'Midden in de nacht', ids: ['slaap-wakker-nacht', 'slaap-lang-nacht'] },
];
