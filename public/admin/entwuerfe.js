// Entwuerfe – Beitraege und Stories, die im Baukasten angefangen und
// gespeichert wurden.
//
// Die Seite verwaltet nur: umbenennen, verdoppeln, loeschen. Weitergebaut
// wird im Baukasten selbst (/admin/content?entwurf=…), der den Entwurf mit
// allem wiederherstellt, was eingestellt war. Posten geht bewusst nicht von
// hier aus: ein Entwurf ist nicht fertig, und zugeschnitten wird erst im
// Baukasten – genau so, wie es die Vorschau dort zeigt.
//
// Ausnahme sind Videos: die sind fertig, am Baukasten gibt es fuer sie nichts
// zu tun. Sie oeffnen sich hier in einem eigenen Fenster – ansehen, Text
// anpassen, einplanen oder aufs Telefon holen.

(function () {
  'use strict';

  const { schuetzen, kachel, zahl, frage } = window.admin;
  const liste = document.getElementById('ew-liste');
  if (!liste) return;

  let alle = [];

  // Ein Video-Entwurf ist [Video, Titelbild].
  const istVideo = u => /\.mp4$/.test(String(u || ''));

  // ─── Filter und Sortierung ───
  // Beides bleibt gemerkt – wer nur Stories vorbereitet, soll nicht jedes Mal
  // neu umschalten muessen.
  const SORTIERUNGEN = {
    geaendert: (a, b) => String(b.geaendert).localeCompare(String(a.geaendert)),
    angelegt:  (a, b) => String(b.angelegt).localeCompare(String(a.angelegt)),
    alt:       (a, b) => String(a.angelegt).localeCompare(String(b.angelegt)),
    name:      (a, b) => String(a.titel || '').localeCompare(String(b.titel || ''), 'de')
  };
  let filter = '';
  let sortierung = 'geaendert';
  try {
    const f = localStorage.getItem('ew-filter');
    if (f === 'beitrag' || f === 'story') filter = f;
    const s = localStorage.getItem('ew-sortierung');
    if (SORTIERUNGEN[s]) sortierung = s;
  } catch { /* egal */ }

  const reiter = [...document.querySelectorAll('[data-filter]')];
  const reiterZeichnen = () => reiter.forEach(k =>
    k.setAttribute('aria-selected', String(k.dataset.filter === filter)));
  reiter.forEach(k => k.addEventListener('click', () => {
    filter = k.dataset.filter;
    try { localStorage.setItem('ew-filter', filter); } catch { /* egal */ }
    reiterZeichnen();
    zeichnen();
  }));
  reiterZeichnen();

  const sortierFeld = document.getElementById('ew-sortierung');
  if (sortierFeld) {
    sortierFeld.value = sortierung;
    sortierFeld.addEventListener('change', () => {
      sortierung = SORTIERUNGEN[sortierFeld.value] ? sortierFeld.value : 'geaendert';
      try { localStorage.setItem('ew-sortierung', sortierung); } catch { /* egal */ }
      zeichnen();
    });
  }

  // ─── Laden ───

  async function laden() {
    let d = null;
    try {
      const a = await fetch('/api/studio/entwuerfe', { credentials: 'same-origin' });
      if (a.status === 401) { location.href = '/admin'; return; }
      d = await a.json();
    } catch { /* faellt unten in die Fehlermeldung */ }

    if (!d || !d.ok) {
      liste.innerHTML = `<div class="gd-fehler"><b>Die Entwürfe ließen sich nicht laden.</b>
        <span>${schuetzen((d && d.fehler) || 'Bitte die Seite neu laden.')}</span></div>`;
      return;
    }
    alle = d.entwuerfe || [];
    zahlenZeichnen();
    zeichnen();
  }

  function zahlenZeichnen() {
    const ziel = document.getElementById('ew-zahlen');
    if (!ziel) return;
    const beitraege = alle.filter(e => e.format !== 'story').length;
    const stories = alle.length - beitraege;
    const verwendet = alle.filter(e => e.verwendet).length;
    const juengster = alle.map(e => alsDatum(e.geaendert)).filter(Boolean).sort((a, b) => b - a)[0];
    ziel.innerHTML =
      kachel('Entwürfe', zahl(alle.length), juengster ? 'zuletzt ' + wannKurz(juengster) : '') +
      kachel('Beiträge', zahl(beitraege), '') +
      kachel('Stories', zahl(stories), '') +
      kachel('Schon verwendet', zahl(verwendet), verwendet ? 'gepostet oder eingeplant' : '');
  }

  // ─── Liste ───

  function zeichnen() {
    const sichtbar = alle.filter(e => !filter || e.format === filter)
      .sort(SORTIERUNGEN[sortierung]);
    const anzahl = document.getElementById('ew-anzahl');
    if (anzahl) anzahl.textContent = sichtbar.length ? String(sichtbar.length) : '';

    if (!alle.length) {
      liste.innerHTML = `<div class="ew-leer">
        <b>Noch keine Entwürfe.</b>
        <span>Im Baukasten unter Content erstellen auf „Entwurf“ (Diskette) drücken –
          dann steht der Beitrag hier und lässt sich später weiterbauen.</span>
        <a class="btn-klein" href="/admin/content">Zu Content erstellen</a>
      </div>`;
      return;
    }
    if (!sichtbar.length) {
      liste.innerHTML = `<p class="mon-leer">Keine ${filter === 'story' ? 'Stories' : 'Beiträge'}
        unter den Entwürfen.</p>`;
      return;
    }

    liste.innerHTML = sichtbar.map(karte).join('');
    verdrahten();
  }

  function karte(e) {
    const story = e.format === 'story';
    const z = e.zustand || {};
    const dateien = Array.isArray(e.bilder) ? e.bilder : [];
    const video = istVideo(dateien[0]);
    const bilder = dateien.filter(u => !istVideo(u));
    // Herkunft: aus Content planen uebernommen, sonst das Thema der Galerie.
    const woher = video ? 'Video' : z.ausPlan ? 'Aus Content planen'
      : (z.themaTitel ? `Galerie · ${z.themaTitel}` : 'Aus der Galerie');
    const text = String(e.text || '').split(/\n\s*\n(?=#)/)[0].trim();
    const titelZeile = String(z.zeile || '').split('\n').map(x => x.trim()).find(Boolean);

    const bilderHtml = bilder.length
      ? bilder.slice(0, 3).map((u, i) =>
          `<img src="${schuetzen(klein(u))}" alt="" loading="lazy" style="z-index:${3 - i}" />`).join('')
        + (bilder.length > 3 ? `<span class="plan-mehr">+${bilder.length - 3}</span>` : '')
        + (video ? '<span class="ew-spielen" aria-hidden="true"></span>' : '')
      : `<span class="ew-ohne-bild">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
               stroke-width="1.6" aria-hidden="true">
            <rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="10" r="1.8"/>
            <path d="M3.5 17l5-4.5 3.5 3 3-2.5 5.5 4.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>noch kein Bild</span>`;

    return `<article class="plan-karte ew-karte" data-id="${e.id}">
      <button type="button" class="plan-bilder ew-bilder${video ? ' ew-hoch' : ''}" data-oeffnen
              title="${video ? 'Video ansehen' : 'Im Baukasten öffnen'}"
              aria-label="${schuetzen(e.titel || 'Entwurf')} ${video ? 'ansehen' : 'im Baukasten öffnen'}">
        ${bilderHtml}
      </button>
      <div class="plan-mitte">
        <p class="plan-kopfzeile">
          <span class="ew-format${story ? ' story' : ''}">${video ? 'Reel' : story ? 'Story' : 'Beitrag'}</span>
          <span class="plan-stand">${schuetzen(woher)}</span>
          <span class="plan-wann-fest">· bearbeitet ${schuetzen(wannKurz(alsDatum(e.geaendert)))}</span>
          ${e.verwendet ? `<span class="ew-marke" title="${schuetzen(schoen(alsDatum(e.verwendet_am)))}">
            ${e.verwendet === 'geplant' ? 'eingeplant' : 'gepostet'} ${schuetzen(wannKurz(alsDatum(e.verwendet_am)))}</span>` : ''}
          ${e.im_plan ? `<a class="ew-marke ew-im-plan" href="/admin/planen" title="${e.im_plan.an ? 'Der Redaktionsplan läuft' : 'Der Redaktionsplan ist ausgeschaltet'}">
            im Plan · ${schuetzen(alsDatum(e.im_plan.zeitpunkt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }))}</a>` : ''}
        </p>
        <label class="ew-name-zeile">
          <input type="text" class="ew-name" value="${schuetzen(e.titel || '')}" maxlength="120"
                 aria-label="Name des Entwurfs" placeholder="Name des Entwurfs" />
          <span class="ew-name-stand" aria-live="polite"></span>
        </label>
        ${text
          ? `<p class="ew-text">${schuetzen(text)}</p>`
          : `<p class="ew-text ew-text-leer">${story ? 'Story ohne Beschreibung' : 'Noch ohne Beschreibung'}</p>`}
        <p class="ew-fakten">
          <span>${video ? (z.sekunden ? `${zahl(z.sekunden)} Sekunden, ohne Ton` : 'Video')
            : bilder.length === 1 ? '1 Bild' : `${zahl(bilder.length)} Bilder`}</span>
          ${video && vorschlag(e) ? `<span>Vorschlag: ${schuetzen(schoen(vorschlag(e)))}</span>` : ''}
          ${titelZeile ? `<span>Titel im Bild: „${schuetzen(titelZeile)}“</span>` : ''}
          ${z.warGeplant ? `<span>war geplant für ${schuetzen(schoen(alsDatum(z.warGeplant)))}</span>` : ''}
        </p>
        <div class="plan-knoepfe">
          <button type="button" class="plan-sofort" data-oeffnen>${video ? 'Ansehen und planen' : 'Weiterbearbeiten'}</button>
          <button type="button" data-kopie>Kopie anlegen</button>
          <button type="button" class="plan-weg" data-weg>Löschen</button>
        </div>
      </div>
    </article>`;
  }

  function verdrahten() {
    liste.querySelectorAll('.ew-karte').forEach(k => {
      const id = Number(k.dataset.id);

      k.querySelectorAll('[data-oeffnen]').forEach(b => b.addEventListener('click', () => {
        const e = alle.find(x => x.id === id);
        if (e && istVideo((e.bilder || [])[0])) videoOeffnen(e);
        else location.href = '/admin/content?entwurf=' + id;
      }));

      // Ein Bild kann inzwischen geloescht sein. Dann statt
      // eines zerbrochenen Bildes nur der Hinweis – der Entwurf selbst bleibt.
      k.querySelectorAll('.ew-bilder img').forEach(img => img.addEventListener('error', () => {
        img.remove();
        const kasten = k.querySelector('.ew-bilder');
        if (kasten && !kasten.querySelector('img') && !kasten.querySelector('.ew-ohne-bild')) {
          kasten.insertAdjacentHTML('afterbegin',
            '<span class="ew-ohne-bild">Bild nicht mehr verfügbar</span>');
        }
      }, { once: true }));

      // Umbenennen: gespeichert wird beim Verlassen des Felds oder mit Enter.
      const name = k.querySelector('.ew-name');
      const stand = k.querySelector('.ew-name-stand');
      let bisher = name.value;
      let laeuft = false;
      const umbenennen = async () => {
        const neu = name.value.trim();
        if (neu === bisher || laeuft) return;
        if (!neu) { name.value = bisher; return; }
        laeuft = true;
        stand.textContent = 'wird gespeichert …';
        const d = await senden('PUT', { id, titel: neu }, k);
        laeuft = false;
        if (d) {
          bisher = neu;
          const e = alle.find(x => x.id === id);
          if (e) Object.assign(e, d.entwurf);
          stand.textContent = 'gespeichert ✓';
          setTimeout(() => { stand.textContent = ''; }, 2000);
        } else {
          name.value = bisher;
          stand.textContent = '';
        }
      };
      name.addEventListener('keydown', ev => {
        // Enter speichert selbst: nicht jeder Browser meldet nach blur() noch
        // ein change, wenn das Fenster gerade nicht im Vordergrund ist.
        if (ev.key === 'Enter') { ev.preventDefault(); umbenennen(); name.blur(); }
        if (ev.key === 'Escape') { name.value = bisher; name.blur(); }
      });
      // Beides: change kommt beim Bestaetigen, blur auch dann, wenn der Browser
      // das Feld verlaesst, ohne change zu melden.
      name.addEventListener('change', umbenennen);
      name.addEventListener('blur', umbenennen);

      k.querySelector('[data-kopie]').addEventListener('click', async ev => {
        const knopf = ev.currentTarget;
        knopf.disabled = true;
        const d = await senden('POST', { id, aktion: 'kopie' }, k);
        knopf.disabled = false;
        if (d) laden();
      });

      k.querySelector('[data-weg]').addEventListener('click', async () => {
        const e = alle.find(x => x.id === id);
        const ja = await frage({
          titel: 'Diesen Entwurf löschen?',
          text: e && e.im_plan
            ? `„${e.titel || 'Entwurf'}“ steht im Redaktionsplan und wird auch dort entfernt.`
            : e && istVideo((e.bilder || [])[0])
            ? `„${e.titel || 'Entwurf'}“ wird samt Video gelöscht. Ist es eingeplant, bleibt die Planung bestehen.`
            : `„${(e && e.titel) || 'Entwurf'}“ wird gelöscht. Die Bilder in der Galerie `
              + 'bleiben erhalten – weg ist nur der Entwurf.',
          knopf: 'Ja, löschen'
        });
        if (!ja) return;
        try {
          const a = await fetch('/api/studio/entwuerfe?id=' + id,
            { method: 'DELETE', credentials: 'same-origin' });
          const d = await a.json();
          if (!d || !d.ok) throw new Error((d && d.fehler) || 'HTTP ' + a.status);
        } catch (err) { melden(k, err.message); return; }
        laden();
      });
    });
  }

  // ─── Video-Entwurf ───

  // Der hinterlegte Termin, solange er noch vor uns liegt.
  function vorschlag(e) {
    const d = alsDatum((e.zustand || {}).vorschlag);
    return d && d > new Date() ? d : null;
  }

  function videoOeffnen(e) {
    if (document.querySelector('.vp-schleier')) return;
    const [film, titelbild] = e.bilder;
    let termin = vorschlag(e);
    if (!termin) { termin = new Date(); termin.setDate(termin.getDate() + 1); termin.setHours(18, 0, 0, 0); }
    const dateiname = 'aiy-' + (String(e.titel || 'video').toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'video') + '.mp4';

    const schleier = document.createElement('div');
    schleier.className = 'vp-schleier';
    schleier.innerHTML = `<div class="ew-film" role="dialog" aria-modal="true" aria-labelledby="ew-film-titel">
      <video src="${schuetzen(film)}" ${titelbild ? `poster="${schuetzen(titelbild)}"` : ''}
             controls playsinline loop preload="metadata"></video>
      <div class="ew-film-seite">
        <b id="ew-film-titel">${schuetzen(e.titel || 'Video')}</b>
        <label class="vp-feld"><span>Beschreibung</span>
          <textarea class="ew-film-text" maxlength="2200">${schuetzen(e.text || '')}</textarea></label>
        <label class="vp-feld"><span>Geht raus am</span>
          <input type="datetime-local" class="vp-wann" value="${ortszeit(termin)}" min="${ortszeit(new Date())}" /></label>
        <p class="ew-film-stand" aria-live="polite"></p>
        <div class="vp-knoepfe">
          <button type="button" class="vp-ja" data-planen>Einplanen</button>
          <button type="button" class="vp-nein" data-jetzt>Jetzt posten</button>
          <button type="button" class="vp-nein" data-holen>Video und Text aufs Gerät</button>
          <button type="button" class="vp-nein" data-zu>Schließen</button>
        </div>
      </div>
    </div>`;
    document.body.append(schleier);
    document.documentElement.classList.add('vp-offen');

    const text = schleier.querySelector('.ew-film-text');
    const stand = schleier.querySelector('.ew-film-stand');
    const knoepfe = [...schleier.querySelectorAll('.vp-knoepfe button')];
    const melde = (satz, fehler) => { stand.innerHTML = satz; stand.classList.toggle('schlecht', !!fehler); };

    // Der Text gehoert zum Entwurf: gespeichert wird beim Verlassen des Felds
    // und vor jedem Schritt, damit keine Aenderung verloren geht.
    let sicherung = Promise.resolve(true);
    const textSichern = () => {
      if (text.value === e.text) return sicherung;
      const neu = text.value;
      sicherung = holen('/api/studio/entwuerfe', 'PUT', {
        id: e.id, format: e.format, quelle: e.quelle, titel: e.titel, text: neu,
        bilder: e.bilder, zustand: e.zustand
      }).then(d => { Object.assign(e, d.entwurf); return true; },
        err => { melde(schuetzen(err.message), true); return false; });
      return sicherung;
    };
    text.addEventListener('blur', textSichern);

    const zu = async () => {
      document.removeEventListener('keydown', taste);
      await textSichern();
      schleier.remove();
      document.documentElement.classList.remove('vp-offen');
      laden();
    };
    const taste = ev => { if (ev.key === 'Escape' && !document.querySelector('.frage-schicht')) zu(); };
    document.addEventListener('keydown', taste);
    schleier.addEventListener('mousedown', ev => { if (ev.target === schleier) zu(); });
    schleier.querySelector('[data-zu]').addEventListener('click', zu);

    async function einreihen(wann, fertig) {
      knoepfe.forEach(k => { k.disabled = true; });
      melde('');
      if (await textSichern()) {
        try {
          await holen('/api/studio/warteschlange', 'POST',
            { zeitpunkt: wann.toISOString(), format: 'beitrag', text: text.value, bilder: e.bilder });
          // Nur ein Vermerk am Entwurf – eingeplant ist der Beitrag auch ohne ihn.
          await holen('/api/studio/entwuerfe', 'POST',
            { id: e.id, aktion: 'verwendet', wie: 'geplant' }).catch(() => {});
          melde(`${fertig} <a href="/admin/planen">Zu Content planen</a>`);
          knoepfe.slice(2).forEach(k => { k.disabled = false; });
          return;
        } catch (err) { melde(schuetzen(err.message), true); }
      }
      knoepfe.forEach(k => { k.disabled = false; });
    }

    schleier.querySelector('[data-planen]').addEventListener('click', () => {
      const wann = new Date(schleier.querySelector('.vp-wann').value);
      if (isNaN(wann.getTime())) { schleier.querySelector('.vp-wann').focus(); return; }
      einreihen(wann, `Eingeplant für ${schuetzen(schoen(wann))}.`);
    });
    schleier.querySelector('[data-jetzt]').addEventListener('click', async () => {
      const ja = await frage({
        titel: 'Jetzt veröffentlichen?',
        text: 'Das Video geht öffentlich auf @aiy.web raus. Bis es dort steht, dauert es einige Minuten.',
        knopf: 'Ja, posten'
      });
      if (ja) einreihen(new Date(), 'Geht in den nächsten Minuten raus.');
    });

    // Musik gibt es nur in der Instagram-App. Dafuer muss das Video aufs
    // Telefon: dort oeffnet sich das Teilen-Menue, am Rechner wird geladen.
    let geholt = null;
    schleier.querySelector('[data-holen]').addEventListener('click', async ev => {
      const knopf = ev.currentTarget;
      knopf.disabled = true;
      try {
        navigator.clipboard?.writeText(text.value).catch(() => {});
        if (!geholt) {
          melde('Video wird geladen …');
          const a = await fetch(film);
          if (!a.ok) throw new Error('Das Video ließ sich nicht laden.');
          geholt = new File([await a.blob()], dateiname, { type: 'video/mp4' });
        }
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [geholt] })) {
          await navigator.share({ files: [geholt] });
        } else {
          const u = URL.createObjectURL(geholt);
          const a = document.createElement('a');
          a.href = u; a.download = dateiname; a.click();
          setTimeout(() => URL.revokeObjectURL(u), 10000);
        }
        melde('Der Text liegt in der Zwischenablage.');
      } catch (err) {
        // Hat das Laden zu lange gedauert, verlangt das Telefon einen neuen Tipp.
        if (err.name === 'NotAllowedError') melde('Video ist geladen. Bitte noch einmal tippen.');
        else if (err.name === 'AbortError') melde('');
        else melde(schuetzen(err.message), true);
      }
      knopf.disabled = false;
    });
  }

  async function holen(weg, methode, daten) {
    const a = await fetch(weg, {
      method: methode, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(daten)
    });
    const d = await a.json().catch(() => null);
    if (!d || !d.ok) throw new Error((d && d.fehler) || 'HTTP ' + a.status);
    return d;
  }

  function ortszeit(d) {
    const n = x => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}T${n(d.getHours())}:${n(d.getMinutes())}`;
  }

  async function senden(methode, daten, karte) {
    try {
      return await holen('/api/studio/entwuerfe', methode, daten);
    } catch (err) {
      melden(karte, err.message);
      return null;
    }
  }

  // Der Fehler gehoert an die Karte, um die es geht.
  function melden(karte, satz) {
    if (!karte) return;
    let zeile = karte.querySelector('.plan-fehler');
    if (!zeile) {
      zeile = document.createElement('p');
      zeile.className = 'plan-fehler';
      karte.querySelector('.plan-kopfzeile').after(zeile);
    }
    zeile.textContent = satz;
  }

  // ─── Kleinkram ───

  const klein = u => String(u);

  function alsDatum(wert) {
    if (!wert) return null;
    const d = new Date(String(wert).includes('T') ? wert : String(wert).replace(' ', 'T') + 'Z');
    return Number.isFinite(d.getTime()) ? d : null;
  }

  // "heute, 10:14" / "gestern, 18:02" / "am 12.09." – kurz genug fuer die
  // Kopfzeile einer Karte.
  function wannKurz(d) {
    if (!d) return '';
    const uhr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const heute = new Date();
    const gestern = new Date(); gestern.setDate(heute.getDate() - 1);
    if (d.toDateString() === heute.toDateString()) return `heute, ${uhr}`;
    if (d.toDateString() === gestern.toDateString()) return `gestern, ${uhr}`;
    return 'am ' + d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit',
      year: d.getFullYear() === heute.getFullYear() ? undefined : 'numeric' });
  }

  function schoen(d) {
    if (!d) return '';
    return d.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit',
      year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }

  laden();
})();
