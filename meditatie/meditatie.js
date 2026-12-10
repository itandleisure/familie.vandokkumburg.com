// Meditatie: ingesproken meditaties, met dezelfde speler als Innerlijke reis (../systemisch/speler.js).
// Later kan hier bijvoorbeeld yoga bij. Teksten in inhoud.js; mp3's in geluid/ via de workflow Oefeningen inspreken.
import { icoon } from '../iconen.js';
import { toonOefeningen } from '../systemisch/speler.js';
import { OEFENINGEN, GROEPEN } from './inhoud.js';

document.getElementById('kopIcoon').innerHTML = icoon('meditatie') || '🧘';
toonOefeningen(document.getElementById('oefeningen'), OEFENINGEN, GROEPEN);
