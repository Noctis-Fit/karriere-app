/** Datenschutzerklärung der Store-Fassung. Die App zeigt sie in den Einstellungen, der Bau legt sie zusätzlich als datenschutz.html ab, weil Apple auch eine Adresse im Netz verlangt. */
import angaben from './angaben.json' with { type: 'json' };
/** Erst wenn in angaben.json alles ausgefüllt ist, darf die App veröffentlicht werden. */
export const VOLLSTAENDIG = Object.values(angaben).every(x => x.trim());
const wer = (fehlt: string) => VOLLSTAENDIG ? `${angaben.name}, ${angaben.anschrift}, ${angaben.email}` : fehlt, stand = (fehlt: string) => angaben.stand.trim() || fehlt;
export type Abschnitt = [titel: string, absaetze: string[]];
export const DATENSCHUTZ: Record<'de' | 'en', { titel: string; text: Abschnitt[] }> = {
  de: { titel: 'Datenschutzerklärung', text: [
    ['Verantwortlich', [wer('Entwurf: Name, Anschrift und E-Mail-Adresse werden vor der Veröffentlichung ergänzt.')]],
    ['Kurz gesagt', ['Das Spiel läuft auf deinem Gerät. Es gibt kein Konto, keine Werbung, keine Analysedienste und keine KI-Dienste. Der Anbieter erhält keine Daten aus dem Spiel.']],
    ['Was auf deinem Gerät gespeichert wird', ['Spielstände, gespeicherte Taktiken und Einstellungen, der Name deiner Spielfigur, Fotos und Videos, die du selbst für einen Beitrag im Spiel auswählst, und ein Fehlerprotokoll mit Zeitpunkt und Art eines Fehlers.', 'Netzwerke und Chats im Spiel sind simuliert. Deine Beiträge sieht niemand außer dir.']],
    ['Wann Daten dein Gerät verlassen', ['Nur wenn du es selbst auslöst: wenn du einen Spielstand als Datei sicherst oder teilst, etwa in iCloud Drive, oder das Fehlerprotokoll kopierst und weitergibst. Für iCloud gilt die Datenschutzerklärung von Apple. Nimmt das Gerät an der Datensicherung teil, können App-Daten auch darin enthalten sein.']],
    ['Berechtigungen', ['Das Spiel fragt nicht nach deinem Standort oder deinen Kontakten. Auf Fotos und Videos greift es nur zu, wenn du sie auswählst. Kamera und Mikrofon nutzt es nur, wenn du für einen Beitrag im Spiel selbst etwas aufnimmst.']],
    ['App Store', ['Beim Herunterladen verarbeitet Apple Daten in eigener Verantwortung. Stimmst du in den Einstellungen deines Geräts zu, stellt Apple Entwicklern Absturzberichte und Nutzungsstatistiken bereit.']],
    ['Löschen', ['Karrieren löschst du im jeweiligen Modus unter „Verwalten“. Löschst du die App, verschwinden auch ihre Daten auf dem Gerät. Dateien, die du selbst gesichert hast, löschst du dort, wo sie liegen.']],
    ['Deine Rechte', ['Nach der Datenschutz-Grundverordnung hast du Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Datenübertragbarkeit und kannst dich bei einer Aufsichtsbehörde beschweren. Da der Anbieter keine Daten aus dem Spiel erhält, liegen ihm dazu in der Regel keine vor.']],
    ['Stand', [stand('Entwurf')]]] },
  en: { titel: 'Privacy policy', text: [
    ['Responsible party', [wer('Draft: name, address and email will be added before release.')]],
    ['In short', ['The game runs on your device. There is no account, no advertising, no analytics and no AI service. The provider receives no data from the game.']],
    ['What is stored on your device', ['Saved games, saved tactics and settings, the name of your character, photos and videos you choose for a post in the game, and an error log with the time and type of an error.', 'Networks and chats in the game are simulated. Nobody but you sees your posts.']],
    ['When data leaves your device', ['Only when you trigger it: when you save or share a game as a file, for example to iCloud Drive, or copy the error log and pass it on. Apple’s privacy policy applies to iCloud. If your device is backed up, app data may be part of that backup.']],
    ['Permissions', ['The game does not ask for your location or contacts. It accesses photos and videos only when you choose them. It uses the camera and microphone only when you record something yourself for a post in the game.']],
    ['App Store', ['When you download the app, Apple processes data under its own responsibility. If you agree in your device settings, Apple provides developers with crash reports and usage statistics.']],
    ['Deletion', ['Delete a career in its mode under “Manage”. Deleting the app also removes its data from the device. Files you saved yourself have to be deleted where you stored them.']],
    ['Your rights', ['Under the GDPR you have the right to access, rectification, erasure, restriction, objection and data portability, and you can complain to a supervisory authority. As the provider receives no data from the game, it usually holds none.']],
    ['Last updated', [stand('Draft')]]] },
};
const html = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const datenschutzseite = () => `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Datenschutzerklärung</title><style>body{margin:0;background:#060708;color:#f2f2f2;font:17px/1.55 system-ui,sans-serif}main{max-width:680px;margin:auto;padding:32px 20px 60px}h2{font-size:1.1rem;color:#d9b45b;margin-top:1.8em}article+article{margin-top:64px}</style></head><body><main>${(['de', 'en'] as const).map(s => `<article lang="${s}"><h1>${DATENSCHUTZ[s].titel}</h1>${DATENSCHUTZ[s].text.map(([t, l]) => `<h2>${html(t)}</h2>${l.map(x => `<p>${html(x)}</p>`).join('')}`).join('')}</article>`).join('')}</main></body></html>
`;
