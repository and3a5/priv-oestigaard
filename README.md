# Sogge gård

Kart over jordene med offentlige kartdata, og en logg i en SQL-database. Vanlig HTML, CSS og JavaScript. Ingen byggesteg.

| Fil | Innhold |
| --- | --- |
| `data/gard.json` | Jordene, arealene og hvilke kartlag som har data hos dere. Hentet 26.12.2026 |
| `data/lag/` | Kartlagene, klippet til eiendommen |
| `skjema.js` | Hva som kan loggføres |
| `supabase/schema.sql` | Databasen og tilgangsreglene |
| `config.js` | Kobling til databasen. Tom betyr prøvemodus |

## Kjør lokalt

    python3 -m http.server 8000

Åpne http://localhost:8000.

## Koble til databasen

1. Lag et prosjekt på supabase.com, i en EU-region.
2. Kjør `supabase/schema.sql` i SQL Editor.
3. Legg inn familiens e-postadresser i tabellen `medlem`. Bare de får lese og skrive.
4. Lim URL og anon-nøkkel inn i `config.js`. Bruk aldri `service_role`-nøkkelen her.
5. Legg nettadressen til siden inn under Authentication, URL Configuration.

## Legge ut siden

Bruk GitHub Pages: Settings, Pages, Deploy from a branch, `main` og `/ (root)`. Privat repo krever betalt GitHub-konto. Alternativet er Cloudflare Pages, som også tar private repoer gratis.
Selve siden og kartet blir åpne for alle som har adressen, men loggen krever innlogging.

## Endre loggen

Nytt felt må inn både i `skjema.js` og som kolonne i databasen, med samme navn.
