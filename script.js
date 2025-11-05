// --- Elementer i DOM ---
const kalender = document.getElementById('kalender');
const ukeTittel = document.getElementById('ukeTittel');
const forrigeUkeBtn = document.getElementById('forrigeUke');
const nesteUkeBtn = document.getElementById('nesteUke');

const popup = document.getElementById('popup');
const popupTid = document.getElementById('popupTid');
const navnInput = document.getElementById('navnInput');
const lagreBtn = document.getElementById('lagreBtn');
const slettBtn = document.getElementById('slettBtn');
const avbrytBtn = document.getElementById('avbrytBtn');
const popupTittel = document.getElementById('popupTittel');

// --- Tilstand ---
let valgtDato = new Date();
let valgtSlot = null;

// --- Konstanter ---
const DAGNAVN = ['Søndag', 'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag'];
const DATO_FMT = new Intl.DateTimeFormat('no-NO', { day: '2-digit', month: '2-digit' });

// Generer tidsintervaller i minutter for å unngå flyttallsfeil
// 06:00 til 24:00, steg = 150 min (2,5 timer)
function genererTidsintervaller() {
  const slots = [];
  const startDagMin = 6 * 60;   // 360
  const sluttDagMin = 24 * 60;  // 1440
  const steg = 150;             // 2,5 t

  for (let start = startDagMin; start + steg <= sluttDagMin; start += steg) {
    const slutt = start + steg;
    slots.push(`${minutterTilTid(start)} - ${minutterTilTid(slutt)}`);
  }
  return slots;
}

function minutterTilTid(minutter) {
  const h = Math.floor(minutter / 60);
  const m = minutter % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${hh}:${mm}`;
}

const tidsintervaller = genererTidsintervaller();

// Finn mandag i uken for en gitt dato
function finnMandag(dato) {
  const d = new Date(dato);
  const dag = d.getDay(); // 0 = søn, 1 = man, ...
  const diff = (dag === 0 ? -6 : 1) - dag; // flytt til mandag
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Hent / lagre bookinger i localStorage
function hentBookinger() {
  try {
    return JSON.parse(localStorage.getItem('bookinger')) || {};
  } catch (_) {
    return {};
  }
}

function lagreBookinger(bookinger) {
  localStorage.setItem('bookinger', JSON.stringify(bookinger));
}

// Tegn en uke i kalenderen
function visUke(dato) {
  kalender.innerHTML = '';

  const mandag = finnMandag(dato);
  const ukeDager = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mandag);
    d.setDate(mandag.getDate() + i);
    return d;
  });

  // Overskrift (f.eks. 20.10 – 26.10)
  const startDato = ukeDager[0];
  const sluttDato = ukeDager[6];
  ukeTittel.textContent = `${DATO_FMT.format(startDato)} – ${DATO_FMT.format(sluttDato)}`;

  const bookinger = hentBookinger();

  ukeDager.forEach((dag) => {
    const dagDiv = document.createElement('div');
    dagDiv.classList.add('dag');

    const navn = DAGNAVN[dag.getDay()];
    const datoStr = dag.toISOString().split('T')[0]; // YYYY-MM-DD

    dagDiv.innerHTML = `<h3>${navn}</h3><p>${DATO_FMT.format(dag)}</p>`;

    tidsintervaller.forEach((slot) => {
      const slotDiv = document.createElement('div');
      slotDiv.classList.add('tidsboks');
      const key = `${datoStr}_${slot}`;

      if (bookinger[key]) {
        slotDiv.classList.add('booket');
        slotDiv.textContent = `${slot}\n${bookinger[key]}`;
        slotDiv.addEventListener('click', () => apnePopup(datoStr, slot, bookinger[key]));
      } else {
        slotDiv.textContent = slot;
        slotDiv.addEventListener('click', () => apnePopup(datoStr, slot));
      }

      dagDiv.appendChild(slotDiv);
    });

    kalender.appendChild(dagDiv);
  });
}

// Åpne / lukke popup
function apnePopup(dato, slot, eksisterendeNavn = null) {
  valgtSlot = { dato, slot };
  popupTid.textContent = `${dato} kl. ${slot}`;
  popup.classList.remove('skjult');

  if (eksisterendeNavn) {
    navnInput.value = eksisterendeNavn;
    popupTittel.textContent = 'Rediger booking';
    slettBtn.classList.remove('skjult');
  } else {
    navnInput.value = '';
    popupTittel.textContent = 'Book tid';
    slettBtn.classList.add('skjult');
  }
}

function lukkPopup() {
  popup.classList.add('skjult');
}

// Lagre booking
lagreBtn.addEventListener('click', () => {
  const navn = navnInput.value.trim();
  if (!navn) {
    alert('Vennligst skriv inn et navn.');
    return;
  }

  const bookinger = hentBookinger();
  const key = `${valgtSlot.dato}_${valgtSlot.slot}`;
  bookinger[key] = navn;
  lagreBookinger(bookinger);

  lukkPopup();
  visUke(valgtDato);
});

// Slett booking
slettBtn.addEventListener('click', () => {
  const bookinger = hentBookinger();
  const key = `${valgtSlot.dato}_${valgtSlot.slot}`;

  if (bookinger[key]) {
    delete bookinger[key];
    lagreBookinger(bookinger);
  }

  lukkPopup();
  visUke(valgtDato);
});

avbrytBtn.addEventListener('click', lukkPopup);

// Bla mellom uker
forrigeUkeBtn.addEventListener('click', () => {
  valgtDato.setDate(valgtDato.getDate() - 7);
  visUke(valgtDato);
});

nesteUkeBtn.addEventListener('click', () => {
  valgtDato.setDate(valgtDato.getDate() + 7);
  visUke(valgtDato);
});

// Start
visUke(valgtDato);
