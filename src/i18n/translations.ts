import type { Language, PlayerBadgeId } from '../types';

export interface RuleCard {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
}

export interface TranslationDict {
  appName: string;
  appSubtitle: string;
  header: {
    backToRooms: string;
    rulesAria: string;
    themeToLight: string;
    themeToDark: string;
    langToggle: string;
    roomMenu: string;
  };
  start: {
    headline: string;
    subline: string;
    createTab: string;
    joinTab: string;
    roomCodeLabel: string;
    roomCodePlaceholder: string;
    pinLabel: string;
    pinOptionalLabel: string;
    pinPlaceholder: string;
    pinHintCreate: string;
    pinHintJoin: string;
    pinHintUnified: string;
    continueButton: string;
    checking: string;
    confirmCreateWithPin: (code: string, pin: string) => string;
    confirmCreateNeedPin: (code: string) => string;
    confirmCreateButton: string;
    confirmCreateCancel: string;
    createButton: string;
    joinButton: string;
    creating: string;
    joining: string;
    recentRoomsTitle: string;
    writeAccess: string;
    spectatorAccess: string;
    removeRecent: string;
    demoBannerTitle: string;
    demoBannerDesc: string;
    demoOpenButton: string;
    errorInvalidCode: string;
    errorInvalidPin: string;
    errorRoomExists: string;
    errorRoomNotFound: string;
    errorWrongPin: string;
    errorGeneric: string;
    localModeNote: string;
    localModeNotConfigured: string;
    localModeAuthBlocked: string;
    localModeAuthDisabled: string;
    highlightsTitle: string;
    highlights: Array<{ title: string; desc: string }>;
  };
  room: {
    spectatorBanner: string;
    unlockWriteButton: string;
    shareLink: string;
    linkCopied: string;
    showPin: string;
    hidePin: string;
    pinLabel: string;
    syncSynced: string;
    syncPending: string;
    syncOffline: string;
    syncLocalDemo: string;
    timeframeToday: string;
    timeframeWeek: string;
    timeframeAll: string;
    tabLeaderboard: string;
    tabHistory: string;
    logMatchCta: string;
    leaderboardTitle: string;
    historyTitle: string;
    matchesCount: (n: number) => string;
    playersCount: (n: number) => string;
    emptyLeaderboardTitle: string;
    emptyLeaderboardDesc: string;
    emptyHistoryTitle: string;
    emptyHistoryDesc: string;
    noMatchesInTimeframe: string;
    noMatchesYet: string;
    unranked: string;
    winShort: string;
    lossShort: string;
    ballsLeft: (n: number) => string;
    eightBallFoulShort: string;
    pendingTag: string;
    editMatch: string;
    deleteMatch: string;
    confirmDeleteMatch: string;
    cancelDelete: string;
    savedToastTitle: (winner: string, delta: number) => string;
    savedToastSub: (loser: string) => string;
    rematchButton: string;
    dismiss: string;
    spectatorLockedHint: string;
    statsTitle: string;
    statsEmptyHint: string;
    statsAvgBallsLeft: string;
    statsFoulWins: string;
    statsSolidsShare: (pct: number, count: number) => string;
    statsStripesShare: (pct: number, count: number) => string;
    statsFoulValue: (count: number, pct: number) => string;
  };
  globalStats: {
    title: string;
    subtitle: string;
    matchesTracked: (formattedCount: string, rawCount: number) => string;
    emptyHint: string;
    solidsPct: (pct: number) => string;
    stripesPct: (pct: number) => string;
  };
  balls: {
    solids: string;
    solidsRange: string;
    stripes: string;
    stripesRange: string;
    loserGets: (color: string) => string;
  };
  matchModal: {
    newTitle: string;
    editTitle: string;
    rematchBadge: string;
    winnerLabel: string;
    loserLabel: string;
    addPlayerPlaceholder: string;
    addPlayerButton: string;
    avatarOptionalLabel: string;
    avatarNoneLabel: string;
    avatarCustomPlaceholder: string;
    winnerColorLabel: string;
    colorOpenHint: string;
    loserBallsLeftLabel: string;
    foulToggleTitle: string;
    foulToggleDesc: string;
    playedAtLabel: string;
    eloPreview: (winner: string, delta: number) => string;
    saveButton: string;
    savingButton: string;
    updateButton: string;
    cancelButton: string;
    validationSamePlayer: string;
    validationSelectPlayers: string;
    validationSelectColor: string;
    validationPlayerName: string;
  };
  playerDetail: {
    title: string;
    eloLabel: string;
    recordLabel: string;
    winRateLabel: string;
    avgBallsLossLabel: string;
    noLossesYet: string;
    colorSplitTitle: string;
    colorLine: (pct: number, wins: number, games: number) => string;
    noColorGames: string;
    rivalsTitle: string;
    nemesisLabel: string;
    favoriteVictimLabel: string;
    rivalsNeedMore: string;
    badgesTitle: string;
    noBadgesYet: string;
    close: string;
    badgeInfo: Record<PlayerBadgeId, { label: string; desc: string }>;
  };
  unlockModal: {
    title: string;
    desc: string;
    pinLabel: string;
    submit: string;
    verifying: string;
    cancel: string;
    wrongPin: string;
  };
  roomMenu: {
    title: string;
    playersSection: string;
    renamePlaceholder: string;
    saveRename: string;
    addPlayerButton: string;
    avatarLabel: string;
    avatarNone: string;
    avatarCustomPlaceholder: string;
    backupSection: string;
    exportJson: string;
    importJson: string;
    importSuccess: (players: number, matches: number) => string;
    importError: string;
    accessSection: string;
    lockWriteAccess: string;
    unlockWriteAccess: string;
    leaveRoom: string;
    pwaSection: string;
    installApp: string;
    installIosButton: string;
    iosGuideTitle: string;
    iosGuideStep1: string;
    iosGuideStep2: string;
    close: string;
  };
  pwaUpdate: {
    title: string;
    action: string;
    dismiss: string;
  };
  rulesModal: {
    title: string;
    subtitle: string;
    close: string;
    cards: RuleCard[];
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  de: {
    appName: 'Rack8',
    appSubtitle: '8-Ball Billard-Tracker',
    header: {
      backToRooms: 'Alle Räume',
      rulesAria: '8-Ball Regelwerk öffnen',
      themeToLight: 'Zum hellen Modus wechseln',
      themeToDark: 'Zum dunklen Modus wechseln',
      langToggle: 'Sprache wechseln',
      roomMenu: 'Raum-Menü öffnen',
    },
    start: {
      headline: '8-Ball Scoreboard',
      subline: 'Eure Ergebnisse, Elo-Rangliste und Statistiken für die Billardrunde.',
      createTab: 'Neuen Raum erstellen',
      joinTab: 'Raum beitreten',
      roomCodeLabel: 'Raum-Code',
      roomCodePlaceholder: 'z. B. BREAK-08',
      pinLabel: 'PIN (4-stellig)',
      pinOptionalLabel: '4-stellige PIN (optional für Zuschauer)',
      pinPlaceholder: '••••',
      pinHintCreate: 'Mit dieser PIN dürfen Mitspieler am Tisch Spiele eintragen und bearbeiten.',
      pinHintJoin: 'Ohne PIN landest du im schreibgeschützten Zuschauer-Modus.',
      pinHintUnified:
        'Zum Mitspielen eingeben oder neu festlegen. Ohne PIN nur Ansicht.',
      continueButton: 'Raum öffnen',
      checking: 'Wird geprüft…',
      confirmCreateWithPin: (code, pin) =>
        `Raum ${code} existiert noch nicht – jetzt mit PIN ${pin} neu erstellen?`,
      confirmCreateNeedPin: (code) =>
        `Raum ${code} existiert noch nicht – trage oben noch eine 4-stellige PIN ein, um ihn neu zu erstellen.`,
      confirmCreateButton: 'Jetzt erstellen & öffnen',
      confirmCreateCancel: 'Abbrechen',
      createButton: 'Raum erstellen',
      joinButton: 'Raum öffnen',
      creating: 'Wird erstellt…',
      joining: 'Wird geladen…',
      recentRoomsTitle: 'Zuletzt besuchte Räume',
      writeAccess: 'Schreibrechte',
      spectatorAccess: 'Zuschauer',
      removeRecent: 'Aus Verlauf entfernen',
      demoBannerTitle: 'Direkt am Tisch ausprobieren',
      demoBannerDesc: 'Öffne den vorbereiteten Demo-Raum BREAK-08 mit Beispielspielen zum Ausprobieren.',
      demoOpenButton: 'Demo BREAK-08 öffnen',
      errorInvalidCode: 'Bitte gib einen gültigen Raum-Code ein (2–24 Zeichen, A–Z, 0–9, Bindestrich).',
      errorInvalidPin: 'Bitte gib genau 4 Ziffern als PIN ein.',
      errorRoomExists: 'Dieser Raum-Code existiert bereits. Tritt ihm stattdessen bei.',
      errorRoomNotFound: 'Raum wurde nicht gefunden. Prüfe den Code oder erstelle ihn neu.',
      errorWrongPin: 'Die eingegebene PIN passt nicht zu diesem Raum.',
      errorGeneric: 'Aktion konnte nicht ausgeführt werden. Bitte erneut versuchen.',
      localModeNote: 'Läuft im lokalen Offline-Modus (LocalStorage).',
      localModeNotConfigured:
        'Kein Cloud-Sync aktiv: Firebase-Konfiguration fehlt in diesem Build (nur lokaler Speicher).',
      localModeAuthBlocked:
        'Cloud-Sync blockiert: Bitte Domain & API-Key-Einschränkung in Firebase / Google Cloud prüfen.',
      localModeAuthDisabled:
        'Cloud-Sync nicht aktiv: Anonymous Auth ist im Firebase-Projekt nicht aktiviert.',
      highlightsTitle: 'So funktioniert’s',
      highlights: [
        {
          title: 'Link teilen, direkt loslegen',
          desc: 'Kein Account nötig. Per Einladungslink tragen alle am Tisch Spiele ein – ohne PIN bleibt der Raum zum Zuschauen.',
        },
        {
          title: 'Wer hat die Nase vorn?',
          desc: 'Verfolge eure Elo-Rangliste, finde deinen Angstgegner und sieh, ob dir Volle oder Halbe besser liegen.',
        },
        {
          title: 'Klappt auch im Keller ohne Netz',
          desc: 'Spiele einfach offline eintragen. Sobald wieder Empfang da ist, gleicht sich alles automatisch ab.',
        },
      ],
    },
    room: {
      spectatorBanner: 'Zuschauer-Modus — Rangliste und Statistiken sind lesbar.',
      unlockWriteButton: 'Schreibrechte entsperren',
      shareLink: 'Link teilen',
      linkCopied: 'Link kopiert',
      showPin: 'PIN anzeigen',
      hidePin: 'PIN verbergen',
      pinLabel: 'PIN',
      syncSynced: 'Synchronisiert',
      syncPending: 'Lokal gespeichert · Sync ausstehend',
      syncOffline: 'Offline · Lokal gespeichert',
      syncLocalDemo: 'Lokal gespeichert',
      timeframeToday: 'Heute',
      timeframeWeek: 'Letzte 7 Tage',
      timeframeAll: 'Ewig',
      tabLeaderboard: 'Rangliste',
      tabHistory: 'Verlauf',
      logMatchCta: 'Spiel eintragen',
      leaderboardTitle: 'Rangliste',
      historyTitle: 'Spielverlauf',
      matchesCount: (n) => (n === 1 ? '1 Spiel' : `${n} Spiele`),
      playersCount: (n) => (n === 1 ? '1 Spieler' : `${n} Spieler`),
      emptyLeaderboardTitle: 'Noch keine Spieler im Raum',
      emptyLeaderboardDesc: 'Trage das erste Spiel ein, um Spieler und Elo-Wertung zu starten.',
      emptyHistoryTitle: 'Noch keine Spiele erfasst',
      emptyHistoryDesc: 'Starte das erste Rack mit einem Tipp auf „Spiel eintragen“.',
      noMatchesInTimeframe: 'Keine Spiele in diesem Zeitraum.',
      noMatchesYet: 'Noch kein Spiel',
      unranked: 'Unplatziert',
      winShort: 'S',
      lossShort: 'N',
      ballsLeft: (n) => (n === 1 ? '1 Kugel übrig' : `${n} Kugeln übrig`),
      eightBallFoulShort: '8-Ball-Foul',
      pendingTag: 'Lokal',
      editMatch: 'Bearbeiten',
      deleteMatch: 'Löschen',
      confirmDeleteMatch: 'Wirklich löschen?',
      cancelDelete: 'Abbrechen',
      savedToastTitle: (winner, delta) => `${winner} +${delta} Elo`,
      savedToastSub: (loser) => `gegen ${loser} gespeichert`,
      rematchButton: 'Revanche',
      dismiss: 'Schließen',
      spectatorLockedHint: 'Nur mit Raum-PIN bearbeitbar',
      statsTitle: 'Raum-Statistik',
      statsEmptyHint: 'Noch keine Partien in diesem Zeitraum.',
      statsAvgBallsLeft: 'Ø Restkugeln Verlierer',
      statsFoulWins: '8-Ball-Foul-Siege',
      statsSolidsShare: (pct, count) => `Volle ${pct} % (${count})`,
      statsStripesShare: (pct, count) => `Halbe ${pct} % (${count})`,
      statsFoulValue: (count, pct) => `${count} (${pct} %)`,
    },
    globalStats: {
      title: 'Weltweit getrackt',
      subtitle: 'Alle bisherigen Partien im Überblick',
      matchesTracked: (formattedCount, rawCount) =>
        rawCount === 1 ? `${formattedCount} Spiel` : `${formattedCount} Spiele`,
      emptyHint: 'Noch keine Online-Spiele gezählt',
      solidsPct: (pct) => `Volle ${pct} %`,
      stripesPct: (pct) => `Halbe ${pct} %`,
    },
    balls: {
      solids: 'Volle',
      solidsRange: '1–7',
      stripes: 'Halbe',
      stripesRange: '9–15',
      loserGets: (color) => `Verlierer automatisch: ${color}`,
    },
    matchModal: {
      newTitle: 'Spiel eintragen',
      editTitle: 'Spiel bearbeiten',
      rematchBadge: 'Revanche · Farbe offen',
      winnerLabel: 'Gewinner',
      loserLabel: 'Verlierer',
      addPlayerPlaceholder: 'Neuer Spielername…',
      addPlayerButton: 'Anlegen',
      avatarOptionalLabel: 'Emoji-Avatar (optional)',
      avatarNoneLabel: 'Kein Emoji',
      avatarCustomPlaceholder: 'Eigenes Emoji',
      winnerColorLabel: 'Farbe des Gewinners',
      colorOpenHint: 'Erst nach dem Anstoß festgelegt — bitte wählen',
      loserBallsLeftLabel: 'Restkugeln des Verlierers',
      foulToggleTitle: 'Sieg durch gegnerisches 8-Ball-Foul',
      foulToggleDesc: '8 zu früh gelocht oder Weiße mit versenkt (halbe Elo-Punkte)',
      playedAtLabel: 'Zeitpunkt',
      eloPreview: (winner, delta) => `Elo-Vorschau: ${winner} +${delta} / Verlierer −${delta}`,
      saveButton: 'Spiel speichern',
      savingButton: 'Speichert…',
      updateButton: 'Änderungen speichern',
      cancelButton: 'Abbrechen',
      validationSamePlayer: 'Gewinner und Verlierer müssen zwei verschiedene Spieler sein.',
      validationSelectPlayers: 'Bitte wähle Gewinner und Verlierer aus.',
      validationSelectColor: 'Bitte wähle Volle (1–7) oder Halbe (9–15) für den Gewinner.',
      validationPlayerName: 'Spielername muss 1–32 Zeichen lang sein.',
    },
    playerDetail: {
      title: 'Spieler-Statistik',
      eloLabel: 'Elo',
      recordLabel: 'Bilanz',
      winRateLabel: 'Siegquote',
      avgBallsLossLabel: 'Ø Restkugeln (N)',
      noLossesYet: 'Keine Niederlage',
      colorSplitTitle: 'Siegquote nach Kugelfarbe',
      colorLine: (pct, wins, games) => `${pct} % (${wins}/${games})`,
      noColorGames: 'Noch keine Spiele',
      rivalsTitle: 'Direkte Duelle (ab 3 Spielen)',
      nemesisLabel: 'Angstgegner',
      favoriteVictimLabel: 'Lieblingsopfer',
      rivalsNeedMore: 'Mindestens 3 Duelle gegen denselben Gegner erforderlich.',
      badgesTitle: 'Auszeichnungen',
      noBadgesYet: 'Spiele weitere Racks, um Auszeichnungen freizuschalten.',
      close: 'Schließen',
      badgeInfo: {
        solids_king: {
          label: 'Volle-König',
          desc: 'Mind. 65 % Siegquote mit Vollen (1–7)',
        },
        stripes_king: {
          label: 'Halbe-König',
          desc: 'Mind. 65 % Siegquote mit Halben (9–15)',
        },
        lucky_charm: {
          label: 'Glückspilz',
          desc: 'Mehrfach durch gegnerisches 8-Ball-Foul gewonnen',
        },
        table_cleaner: {
          label: 'Abräumer',
          desc: 'Mind. 2 dominante Siege mit 5+ Restkugeln beim Gegner',
        },
        hot_streak: {
          label: 'Lauf',
          desc: 'Aktuell mindestens 3 Siege in Serie',
        },
      },
    },
    unlockModal: {
      title: 'Schreibrechte entsperren',
      desc: 'Gib die 4-stellige Raum-PIN ein, um Spiele einzutragen und zu bearbeiten.',
      pinLabel: 'Raum-PIN',
      submit: 'Entsperren',
      verifying: 'Prüfe PIN…',
      cancel: 'Abbrechen',
      wrongPin: 'Falsche PIN. Bitte erneut versuchen.',
    },
    roomMenu: {
      title: 'Raum-Menü',
      playersSection: 'Spieler verwalten',
      renamePlaceholder: 'Name…',
      saveRename: 'Speichern',
      addPlayerButton: 'Spieler hinzufügen',
      avatarLabel: 'Emoji-Avatar (optional)',
      avatarNone: 'Kein Emoji / Standard',
      avatarCustomPlaceholder: 'Eigenes Emoji…',
      backupSection: 'JSON-Backup',
      exportJson: 'JSON exportieren',
      importJson: 'JSON importieren',
      importSuccess: (players, matches) => `Importiert: ${players} Spieler, ${matches} Spiele.`,
      importError: 'Ungültige JSON-Backup-Datei.',
      accessSection: 'Raum-Zugriff',
      lockWriteAccess: 'In Zuschauer-Modus sperren',
      unlockWriteAccess: 'Mit PIN entsperren',
      leaveRoom: 'Raum verlassen',
      pwaSection: 'App installieren',
      installApp: 'Als App installieren',
      installIosButton: 'Auf iPhone/iPad installieren',
      iosGuideTitle: 'Auf Home-Bildschirm hinzufügen',
      iosGuideStep1: '1. Tippe in Safari unten auf das Teilen-Symbol.',
      iosGuideStep2: '2. Wähle „Zum Home-Bildschirm“ aus.',
      close: 'Schließen',
    },
    pwaUpdate: {
      title: 'Neue Version verfügbar',
      action: 'Aktualisieren',
      dismiss: 'Später',
    },
    rulesModal: {
      title: '8-Ball Regelwerk',
      subtitle: 'Kompakte Referenz für typische Streitfragen am Tisch',
      close: 'Schließen',
      cards: [
        {
          id: 'break',
          title: '1. Anstoß (Break)',
          summary: 'Gültiger Eröffnungsstoß und Sonderfall 8 beim Break',
          bullets: [
            'Mindestens 4 Objektkugeln müssen eine Bande berühren oder mindestens eine Kugel muss korrekt fallen.',
            'Fällt die 8 direkt beim Anstoß (ohne Foul), darf der anstoßende Spieler wählen: neu aufbauen oder die 8 auf dem Fußpunkt wieder einsetzen und weiterspielen.',
            'Fällt die 8 beim Anstoß zusammen mit der Weißen, darf der Gegner neu aufbauen oder die 8 aufsetzen lassen und mit Ball in Hand im Kopffeld weiterspielen.',
          ],
        },
        {
          id: 'open-table',
          title: '2. Offener Tisch & Farbwahl',
          summary: 'Volle (1–7) oder Halbe (9–15) werden erst nach dem Break bestimmt',
          bullets: [
            'Nach dem Anstoß bleibt der Tisch immer offen — unabhängig davon, ob beim Break Volle oder Halbe gefallen sind.',
            'Bei offenem Tisch darf jede Kugel (außer der 8 als erste Kugel) angespielt werden, um eine angesagte Kugel zu lochen.',
            'Erst der erste regulär angesagte und versenkte Objektball nach dem Anstoß legt fest, wer Volle (1–7) und wer Halbe (9–15) spielt.',
          ],
        },
        {
          id: 'fouls',
          title: '3. Fouls & Ball in Hand',
          summary: 'Wann es Foul ist und wo die Weiße platziert wird',
          bullets: [
            'Ein Foul liegt vor, wenn: keine eigene Kugel zuerst berührt wird, nach der Karambolage keine Kugel eine Bande berührt oder fällt, die Weiße fällt oder eine Kugel vom Tisch springt.',
            'Folge eines regulären Fouls: Der Gegner erhält „Ball in Hand“ und darf die Weiße überall auf dem gesamten Tisch frei platzieren.',
            'Ausnahme Anstoß-Foul: Nach einem Foul beim Break gibt es Ball in Hand nur hinter der Kopflinie (im Kopffeld).',
          ],
        },
        {
          id: 'eight-ball',
          title: '4. Die 8 versenken (Sieg & Niederlage)',
          summary: 'Ansagepflicht und sofortiger Spielverlust',
          bullets: [
            'Erst wenn alle 7 eigenen Kugeln (Volle oder Halbe) vom Tisch sind, darf die 8 in eine vorher klar angesagte Tasche gelocht werden.',
            'Sofortiger Spielverlust tritt ein bei: 8 zu früh versenkt, 8 in die falsche Tasche gelocht, oder 8 vom Tisch gesprungen.',
            'Sofortiger Spielverlust ebenfalls bei Foul während des Lochversuchs der 8 (z. B. Weiße fällt zusammen mit der 8). Fällt die 8 dabei nicht, ist es nur ein normales Foul (Ball in Hand).',
          ],
        },
      ],
    },
  },
  en: {
    appName: 'Rack8',
    appSubtitle: '8-Ball Pool Tracker',
    header: {
      backToRooms: 'All Rooms',
      rulesAria: 'Open 8-Ball rules',
      themeToLight: 'Switch to light mode',
      themeToDark: 'Switch to dark mode',
      langToggle: 'Switch language',
      roomMenu: 'Open room menu',
    },
    start: {
      headline: '8-Ball Scoreboard',
      subline: 'Match results, Elo rankings, and stats for your pool crew.',
      createTab: 'Create new room',
      joinTab: 'Join room',
      roomCodeLabel: 'Room code',
      roomCodePlaceholder: 'e.g. BREAK-08',
      pinLabel: 'PIN (4 digits)',
      pinOptionalLabel: '4-digit PIN (optional for spectator)',
      pinPlaceholder: '••••',
      pinHintCreate: 'Players with this PIN can log, edit, and delete matches in this room.',
      pinHintJoin: 'Leave PIN blank to open in read-only spectator mode.',
      pinHintUnified:
        'Enter to edit, or set a new one. Leave blank to view only.',
      continueButton: 'Open room',
      checking: 'Checking…',
      confirmCreateWithPin: (code, pin) =>
        `Room ${code} doesn’t exist yet — create it now with PIN ${pin}?`,
      confirmCreateNeedPin: (code) =>
        `Room ${code} doesn’t exist yet — enter a 4-digit PIN above to create it.`,
      confirmCreateButton: 'Create & open now',
      confirmCreateCancel: 'Cancel',
      createButton: 'Create room',
      joinButton: 'Open room',
      creating: 'Creating…',
      joining: 'Loading…',
      recentRoomsTitle: 'Recently visited rooms',
      writeAccess: 'Write access',
      spectatorAccess: 'Spectator',
      removeRecent: 'Remove from recent rooms',
      demoBannerTitle: 'Try it right away',
      demoBannerDesc: 'Open the pre-seeded demo room BREAK-08 with sample matches to try out.',
      demoOpenButton: 'Open demo BREAK-08',
      errorInvalidCode: 'Enter a valid room code (2–24 chars, A–Z, 0–9, hyphen).',
      errorInvalidPin: 'Please enter an exact 4-digit PIN.',
      errorRoomExists: 'This room code already exists. Join it instead.',
      errorRoomNotFound: 'Room not found. Check the code or create a new one.',
      errorWrongPin: 'The entered PIN does not match this room.',
      errorGeneric: 'Action failed. Please try again.',
      localModeNote: 'Running in local offline mode (LocalStorage).',
      localModeNotConfigured:
        'Cloud sync inactive: Firebase configuration is missing in this build (local storage only).',
      localModeAuthBlocked:
        'Cloud sync blocked: Please check authorized domains and API key restrictions in Firebase / Google Cloud.',
      localModeAuthDisabled:
        'Cloud sync inactive: Anonymous Auth is not enabled in the Firebase project.',
      highlightsTitle: 'How it works',
      highlights: [
        {
          title: 'Share link, start playing',
          desc: 'No account needed. Anyone with the invite link can log matches – without the PIN, the room stays view-only.',
        },
        {
          title: 'See who owns the table',
          desc: 'Track your Elo ranking, spot your nemesis, and see whether you win more with solids or stripes.',
        },
        {
          title: 'Works even without signal',
          desc: 'Log matches offline in basement pool halls – everything syncs automatically once you’re back online.',
        },
      ],
    },
    room: {
      spectatorBanner: 'Spectator mode — leaderboard and stats are read-only.',
      unlockWriteButton: 'Unlock write access',
      shareLink: 'Share link',
      linkCopied: 'Link copied',
      showPin: 'Show PIN',
      hidePin: 'Hide PIN',
      pinLabel: 'PIN',
      syncSynced: 'Synced',
      syncPending: 'Saved locally · Sync pending',
      syncOffline: 'Offline · Saved locally',
      syncLocalDemo: 'Saved locally',
      timeframeToday: 'Today',
      timeframeWeek: 'Last 7 days',
      timeframeAll: 'All time',
      tabLeaderboard: 'Leaderboard',
      tabHistory: 'History',
      logMatchCta: 'Log match',
      leaderboardTitle: 'Leaderboard',
      historyTitle: 'Match history',
      matchesCount: (n) => (n === 1 ? '1 match' : `${n} matches`),
      playersCount: (n) => (n === 1 ? '1 player' : `${n} players`),
      emptyLeaderboardTitle: 'No players in this room yet',
      emptyLeaderboardDesc: 'Log the first match to add players and start the Elo ladder.',
      emptyHistoryTitle: 'No matches logged yet',
      emptyHistoryDesc: 'Tap "Log match" to record your first rack.',
      noMatchesInTimeframe: 'No matches in this timeframe.',
      noMatchesYet: 'No matches yet',
      unranked: 'Unranked',
      winShort: 'W',
      lossShort: 'L',
      ballsLeft: (n) => (n === 1 ? '1 ball left' : `${n} balls left`),
      eightBallFoulShort: '8-ball foul',
      pendingTag: 'Local',
      editMatch: 'Edit',
      deleteMatch: 'Delete',
      confirmDeleteMatch: 'Confirm delete?',
      cancelDelete: 'Cancel',
      savedToastTitle: (winner, delta) => `${winner} +${delta} Elo`,
      savedToastSub: (loser) => `vs ${loser} saved`,
      rematchButton: 'Rematch',
      dismiss: 'Dismiss',
      spectatorLockedHint: 'Requires room PIN to edit',
      statsTitle: 'Room stats',
      statsEmptyHint: 'No matches in this timeframe yet.',
      statsAvgBallsLeft: 'Avg loser balls left',
      statsFoulWins: '8-ball foul wins',
      statsSolidsShare: (pct, count) => `Solids ${pct}% (${count})`,
      statsStripesShare: (pct, count) => `Stripes ${pct}% (${count})`,
      statsFoulValue: (count, pct) => `${count} (${pct}%)`,
    },
    globalStats: {
      title: 'Tracked worldwide',
      subtitle: 'All recorded matches at a glance',
      matchesTracked: (formattedCount, rawCount) =>
        rawCount === 1 ? `${formattedCount} match` : `${formattedCount} matches`,
      emptyHint: 'No online matches tracked yet',
      solidsPct: (pct) => `Solids ${pct}%`,
      stripesPct: (pct) => `Stripes ${pct}%`,
    },
    balls: {
      solids: 'Solids',
      solidsRange: '1–7',
      stripes: 'Stripes',
      stripesRange: '9–15',
      loserGets: (color) => `Loser automatically: ${color}`,
    },
    matchModal: {
      newTitle: 'Log match',
      editTitle: 'Edit match',
      rematchBadge: 'Rematch · Open table',
      winnerLabel: 'Winner',
      loserLabel: 'Loser',
      addPlayerPlaceholder: 'New player name…',
      addPlayerButton: 'Add',
      avatarOptionalLabel: 'Emoji avatar (optional)',
      avatarNoneLabel: 'No emoji',
      avatarCustomPlaceholder: 'Custom emoji',
      winnerColorLabel: 'Winner ball group',
      colorOpenHint: 'Decided after the break — choose winner group',
      loserBallsLeftLabel: 'Loser balls remaining',
      foulToggleTitle: 'Win via opponent 8-ball foul',
      foulToggleDesc: 'Early 8-ball or scratch on the 8 (halved Elo points)',
      playedAtLabel: 'Timestamp',
      eloPreview: (winner, delta) => `Elo preview: ${winner} +${delta} / Loser −${delta}`,
      saveButton: 'Save match',
      savingButton: 'Saving…',
      updateButton: 'Save changes',
      cancelButton: 'Cancel',
      validationSamePlayer: 'Winner and loser must be two different players.',
      validationSelectPlayers: 'Please select both winner and loser.',
      validationSelectColor: 'Please select Solids (1–7) or Stripes (9–15) for the winner.',
      validationPlayerName: 'Player name must be 1–32 characters.',
    },
    playerDetail: {
      title: 'Player stats',
      eloLabel: 'Elo',
      recordLabel: 'Record',
      winRateLabel: 'Winrate',
      avgBallsLossLabel: 'Avg balls left (L)',
      noLossesYet: 'No losses yet',
      colorSplitTitle: 'Winrate by ball group',
      colorLine: (pct, wins, games) => `${pct}% (${wins}/${games})`,
      noColorGames: 'No matches yet',
      rivalsTitle: 'Head-to-head (min. 3 matches)',
      nemesisLabel: 'Nemesis',
      favoriteVictimLabel: 'Favorite opponent',
      rivalsNeedMore: 'Play at least 3 head-to-head matches against an opponent to unlock.',
      badgesTitle: 'Badges',
      noBadgesYet: 'Play more racks to earn badges.',
      close: 'Close',
      badgeInfo: {
        solids_king: {
          label: 'Solids King',
          desc: 'At least 65% winrate with Solids (1–7)',
        },
        stripes_king: {
          label: 'Stripes King',
          desc: 'At least 65% winrate with Stripes (9–15)',
        },
        lucky_charm: {
          label: 'Lucky Charm',
          desc: 'Multiple wins via opponent 8-ball fouls',
        },
        table_cleaner: {
          label: 'Table Cleaner',
          desc: 'At least 2 dominant wins with 5+ opponent balls left',
        },
        hot_streak: {
          label: 'On Fire',
          desc: 'Currently on a 3+ win streak',
        },
      },
    },
    unlockModal: {
      title: 'Unlock write access',
      desc: 'Enter the 4-digit room PIN to log and edit matches.',
      pinLabel: 'Room PIN',
      submit: 'Unlock',
      verifying: 'Checking PIN…',
      cancel: 'Cancel',
      wrongPin: 'Incorrect PIN. Please try again.',
    },
    roomMenu: {
      title: 'Room menu',
      playersSection: 'Manage players',
      renamePlaceholder: 'Name…',
      saveRename: 'Save',
      addPlayerButton: 'Add player',
      avatarLabel: 'Emoji avatar (optional)',
      avatarNone: 'No emoji / Default',
      avatarCustomPlaceholder: 'Custom emoji…',
      backupSection: 'JSON backup',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      importSuccess: (players, matches) => `Imported ${players} players and ${matches} matches.`,
      importError: 'Invalid JSON backup file.',
      accessSection: 'Room access',
      lockWriteAccess: 'Lock to spectator mode',
      unlockWriteAccess: 'Unlock with PIN',
      leaveRoom: 'Leave room',
      pwaSection: 'Install app',
      installApp: 'Install app',
      installIosButton: 'Install on iPhone/iPad',
      iosGuideTitle: 'Add to Home Screen',
      iosGuideStep1: '1. Tap the Share button in the Safari toolbar.',
      iosGuideStep2: '2. Scroll down and tap "Add to Home Screen".',
      close: 'Close',
    },
    pwaUpdate: {
      title: 'New version available',
      action: 'Update',
      dismiss: 'Later',
    },
    rulesModal: {
      title: '8-Ball Rules',
      subtitle: 'Quick reference for common table disputes',
      close: 'Close',
      cards: [
        {
          id: 'break',
          title: '1. The Break',
          summary: 'Legal break requirements & 8-ball on the break',
          bullets: [
            'At least 4 object balls must contact a rail or at least one object ball must be pocketed.',
            'If the 8-ball is pocketed on a legal break without a foul, the breaker may choose to re-rack or spot the 8-ball on the foot spot and continue.',
            'If the 8-ball is pocketed along with a scratch, the opponent chooses to re-rack or spot the 8-ball with ball in hand behind the head string.',
          ],
        },
        {
          id: 'open-table',
          title: '2. Open Table & Choosing Groups',
          summary: 'Solids (1–7) and Stripes (9–15) stay open after the break',
          bullets: [
            'The table is always open immediately after the break, regardless of which balls fell on the break.',
            'While open, any ball (except hitting the 8-ball first) may be struck to pocket a called object ball.',
            'Groups are locked only when a player legally pockets a called object ball after the break.',
          ],
        },
        {
          id: 'fouls',
          title: '3. Fouls & Ball in Hand',
          summary: 'What constitutes a foul and cue ball placement',
          bullets: [
            'A foul occurs when failing to hit your own group first, failing to drive any ball to a rail (or pocket a ball) after contact, scratching the cue ball, or jumping a ball off the table.',
            'Penalty for a standard foul: Opponent receives ball in hand anywhere on the entire table.',
            'Break foul exception: After a break foul, ball in hand is restricted to behind the head string (kitchen).',
          ],
        },
        {
          id: 'eight-ball',
          title: '4. Pocketing the 8-Ball (Win & Loss)',
          summary: 'Called pocket and instant loss conditions',
          bullets: [
            'Only after clearing all 7 of your own balls may you shoot the 8-ball into a clearly called pocket.',
            'Instant loss occurs if you pocket the 8-ball early, pocket it in the wrong pocket, or jump the 8-ball off the table.',
            'Instant loss also occurs if you commit a foul (e.g., scratch) on the same shot that pockets the 8-ball. Scratching while the 8-ball stays on the table is only a normal foul (ball in hand).',
          ],
        },
      ],
    },
  },
};

export function detectInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('rack8_lang');
    if (saved === 'de' || saved === 'en') return saved;
    const browserLang = (navigator.language || 'de').toLowerCase();
    return browserLang.startsWith('en') ? 'en' : 'de';
  } catch {
    return 'de';
  }
}

export function formatMatchDate(timestampMs: number, lang: Language): string {
  const locale = lang === 'de' ? 'de-DE' : 'en-US';
  const date = new Date(timestampMs);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    const timeStr = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return lang === 'de' ? `Heute, ${timeStr}` : `Today, ${timeStr}`;
  }

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
