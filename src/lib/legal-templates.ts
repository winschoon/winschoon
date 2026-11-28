export type LegalTemplate = { slug: string; title: string; body: (shop: string, email: string) => string };

export const LEGAL_TEMPLATES: LegalTemplate[] = [
  {
    slug: "retourbeleid",
    title: "Retourbeleid",
    body: (shop, email) => `Retourbeleid van ${shop}

Herroepingsrecht (14 dagen bedenktijd)
Je hebt het recht om binnen 14 dagen na ontvangst van je bestelling zonder opgave van redenen de koop te herroepen (artikel 6:230o BW). Meld dit via ${email} of met het modelformulier voor herroeping.

Terugsturen
Stuur het product binnen 14 dagen na je melding terug, onbeschadigd en zo mogelijk in de originele verpakking. De kosten van het terugsturen zijn voor jou, tenzij anders vermeld.

Terugbetaling
Wij betalen het volledige aankoopbedrag inclusief de standaard verzendkosten binnen 14 dagen na ontvangst van je herroeping terug. We mogen wachten met terugbetalen tot we het product hebben ontvangen.

Uitzonderingen
Het herroepingsrecht geldt niet voor onder meer: digitale inhoud die direct na aankoop met jouw uitdrukkelijke toestemming wordt geleverd (je ziet dan af van het herroepingsrecht), producten die volgens jouw specificaties zijn gemaakt, en snel bederfelijke producten.

Contact: ${email}`,
  },
  {
    slug: "algemene-voorwaarden",
    title: "Algemene voorwaarden",
    body: (shop, email) => `Algemene voorwaarden van ${shop}

Artikel 1 - Toepasselijkheid
Deze voorwaarden gelden voor elk aanbod van ${shop} en elke overeenkomst op afstand tussen ${shop} en de consument.

Artikel 2 - Het aanbod
Het aanbod bevat een volledige en nauwkeurige omschrijving van de producten. Kennelijke vergissingen of fouten binden ons niet.

Artikel 3 - De overeenkomst
De overeenkomst komt tot stand op het moment dat de consument het aanbod aanvaardt. Wij bevestigen de bestelling per e-mail.

Artikel 4 - Prijzen
Alle prijzen zijn in euro en inclusief btw. Eventuele verzendkosten worden vooraf vermeld.

Artikel 5 - Herroepingsrecht
De consument heeft 14 dagen bedenktijd volgens ons retourbeleid en de wet (afdeling 6.5.2B BW).

Artikel 6 - Levering
Wij leveren uiterlijk binnen 30 dagen, tenzij een andere termijn is afgesproken.

Artikel 7 - Conformiteit en garantie
Producten voldoen aan de overeenkomst en de redelijke verwachtingen (wettelijke garantie, artikel 7:17 BW).

Artikel 8 - Klachten
Klachten kunnen worden gemeld via ${email}. Wij reageren binnen 14 dagen. De Europese ODR-website is gesloten. Een geschil kan worden voorgelegd aan de bevoegde Nederlandse rechter of een toepasselijke erkende geschillencommissie.

Artikel 9 - Toepasselijk recht
Op deze overeenkomsten is Nederlands recht van toepassing.`,
  },
  {
    slug: "privacyverklaring",
    title: "Privacyverklaring",
    body: (shop, email) => `Privacyverklaring van ${shop}

${shop} verwerkt persoonsgegevens volgens de Algemene verordening gegevensbescherming (AVG).

Welke gegevens
Naam, e-mailadres, adres en bestelgegevens die je zelf aan ons geeft.

Waarom
Om je bestelling te verwerken en te leveren, om contact met je op te nemen en om te voldoen aan wettelijke verplichtingen (zoals de fiscale bewaarplicht van 7 jaar).

Delen met derden
Alleen met partijen die nodig zijn voor levering en betaling. Wij verkopen je gegevens nooit.

Bewaren
Niet langer dan nodig, behalve waar de wet een langere bewaartermijn vereist.

Jouw rechten
Je hebt recht op inzage, correctie, verwijdering, beperking, bezwaar en overdraagbaarheid van je gegevens. Stuur je verzoek naar ${email}. Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens.

Cookies
Wij gebruiken alleen functionele cookies die nodig zijn om de winkel te laten werken.

Contact: ${email}`,
  },
];

export const SETUP_PAGES: LegalTemplate[] = [
  { slug: "betalen", title: "Betalen", body: (shop, email) => `Betalen bij ${shop}\n\nNa je bestelling ontvang je een bevestiging met de betaalinstructies. Je bestelling wordt verwerkt zodra de betaling is ontvangen. Vragen over betalen? Mail ${email}.` },
  { slug: "hulp", title: "Hulp & contact", body: (shop, email) => `Hulp bij ${shop}\n\nHeb je een vraag over je bestelling, levering of retour? Stuur een e-mail naar ${email}. We reageren zo snel mogelijk. Meer algemene hulp vind je op WINSCHOON Hulp.` },
];
