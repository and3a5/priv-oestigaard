// Hva som loggføres. Én tabell per type i databasen, med samme feltnavn som i supabase/schema.sql.
// krav:'lov' = påkrevd i offentlig journal. t: tekst, tall, valg, dato, tid, lang
const VEKST = ['Bygg 6-rads','Bygg 2-rads','Havre','Vårhvete','Eng til slått','Gjenlegg','Grønnfôr','Beite','Annet'];
const EPPO = {'Bygg 6-rads':'HORVX','Bygg 2-rads':'HORVX','Havre':'AVESA','Vårhvete':'TRZAS'};
const HVORFOR = {n:'hvorfor', l:'Hvorfor akkurat da, og hva skjer hvis man venter?', t:'lang'};
window.SKJEMA = {
  saaing:{navn:'Såing', felt:[
    {n:'dato',l:'Sådato',t:'dato',p:1},{n:'vekst',l:'Vekst',t:'valg',v:VEKST,p:1},{n:'sort',l:'Sort',t:'tekst',h:'Tidlig sort er viktig her. F.eks. Brage'},
    {n:'forgrode',l:'Hva sto her i fjor',t:'valg',v:VEKST},{n:'saamengde',l:'Såmengde, kg/daa',t:'tall'},
    {n:'jordarbeid',l:'Jordarbeiding før såing',t:'valg',v:['Pløyd høst','Pløyd vår','Bare harvet','Direktesådd']},
    {n:'laglighet',l:'Jorda da han sådde',t:'valg',v:['Smuldret fint','Litt rå','For våt','For tørr']},HVORFOR]},
  gjodsling:{navn:'Gjødsling og kalking', info:'Journal er lovpålagt fra 2026: type, mengde, areal, tidspunkt og kg nitrogen og fosfor.', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1,krav:'lov'},{n:'vare',l:'Type gjødsel eller kalk',t:'tekst',p:1,krav:'lov',h:'Navnet på sekken'},
    {n:'areal',l:'Areal gjødslet, dekar',t:'tall',p:1,krav:'lov',fra:'daa'},{n:'mengde',l:'Mengde, kg/daa',t:'tall',p:1,krav:'lov'},
    {n:'n_pst',l:'Nitrogen (N), %',t:'tall',p:1,krav:'lov',h:'Står på sekken'},{n:'p_pst',l:'Fosfor (P), %',t:'tall',p:1,krav:'lov',h:'Storfegjødsel ca. 0,05'},
    {n:'metode',l:'Når i sesongen',t:'valg',v:['Ved såing','Delgjødsling ved busking','Etter 1. slått','Etter 2. slått','Kalking']},HVORFOR]},
  sproyting:{navn:'Sprøyting', info:'Oppbevares i minst tre år. Elektronisk innsending innen 30 dager er varslet fra 2027. Denne siden sender ikke inn.', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1,krav:'lov'},{n:'klokka',l:'Klokkeslett',t:'tid',krav:'lov'},
    {n:'middel',l:'Plantevernmiddel',t:'tekst',p:1,krav:'lov'},{n:'dose',l:'Dose per dekar, med enhet',t:'tekst',p:1,krav:'lov',h:'F.eks. 40 ml'},
    {n:'areal',l:'Areal sprøytet, dekar',t:'tall',p:1,krav:'lov',fra:'daa'},{n:'vekst',l:'Vekst',t:'valg',v:VEKST,p:1,krav:'lov'},
    {n:'bbch',l:'Vekststadium (BBCH)',t:'valg',v:['12 To blad','21 Busking starter','30 Strekning starter','37 Flaggblad synlig','49 Snerp synlig','55 Skyting','65 Blomstring','85 Deigmoden'],krav:'lov'},
    {n:'skadegjorer',l:'Mot hva',t:'tekst',p:1,krav:'lov',h:'F.eks. byggbrunflekk, grå øyeflekk, dylle'},
    {n:'vind',l:'Vind, m/s',t:'tall'},{n:'vannavstand',l:'Avstand til bekk eller elv, m',t:'tall'},{n:'utfort_av',l:'Sprøytet av',t:'tekst'},
    {n:'virkning',l:'Virket det?',t:'valg',v:['Godt','Delvis','Dårlig','Ikke vurdert ennå']},HVORFOR]},
  hosting:{navn:'Høsting', info:'Avling per jorde finnes ingen andre steder. Tell tanker hvis dere ikke har vekt.', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1},{n:'slag',l:'Hva',t:'valg',v:['Tresking','1. slått','2. slått','3. slått'],p:1},
    {n:'areal',l:'Areal høstet, dekar',t:'tall',p:1,fra:'daa'},{n:'kg',l:'Korn fra jordet, kg rått',t:'tall'},{n:'vann',l:'Vann ved tresking, %',t:'tall'},
    {n:'baller',l:'Rundballer, antall',t:'tall'},{n:'legde',l:'Legde, % av jordet',t:'tall'},
    {n:'kjoreforhold',l:'Kjøreforhold',t:'valg',v:['Tørt, jorda bar godt','Litt spor','Dype spor']},HVORFOR]},
  levering:{navn:'Levering til mølla', felles:true, info:'Ta tallene fra leveringsseddelen. De trengs hvis dere må søke tilskudd for svikt i avlingen.', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1},{n:'vekst',l:'Korn',t:'valg',v:VEKST.slice(0,4),p:1},{n:'mottaker',l:'Mottaker',t:'tekst'},{n:'seddel',l:'Seddelnummer',t:'tekst'},
    {n:'kg',l:'Levert, kg rått',t:'tall',p:1},{n:'vann',l:'Vann, %',t:'tall',p:1},{n:'hl_vekt',l:'Hektolitervekt, kg',t:'tall'},
    {n:'pris',l:'Pris, kr/kg',t:'tall'},{n:'torketrekk',l:'Trekk for tørking, kr',t:'tall'},{n:'oppgjor',l:'Utbetalt, kr',t:'tall'}]},
  jordprove:{navn:'Jordprøve', info:'Kan normalt ikke være eldre enn åtte år.', felt:[
    {n:'dato',l:'Dato tatt',t:'dato',p:1,krav:'lov'},{n:'jordart',l:'Jordart',t:'tekst',p:1,krav:'lov',h:'F.eks. siltig mellomsand'},{n:'mold',l:'Moldinnhold, %',t:'tall',krav:'lov'},
    {n:'ph',l:'pH',t:'tall',p:1,krav:'lov'},{n:'p_al',l:'P-AL',t:'tall',p:1,krav:'lov'},{n:'k_al',l:'K-AL',t:'tall'},{n:'mg_al',l:'Mg-AL',t:'tall'},{n:'sted',l:'Hvor på jordet',t:'tekst',krav:'lov',h:'Koordinater kreves fra 2030'}]},
  jordarbeid:{navn:'Jordarbeid og grøfting', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1},{n:'tiltak',l:'Tiltak',t:'valg',v:['Pløying','Harving','Tromling','Grøfting','Steinplukking','Sådd fangvekst'],p:1},
    {n:'detalj',l:'Hvor og hvor dypt',t:'tekst'},{n:'kostnad',l:'Kostnad, kr',t:'tall'},HVORFOR]},
  observasjon:{navn:'Observasjon', felt:[
    {n:'dato',l:'Dato',t:'dato',p:1},{n:'tema',l:'Hva',t:'valg',v:['Vått','Tørkesvak flekk','Pakket jord','Ugras','Floghavre','Sjukdom','Legde','Skade av hjort','Frost eller isbrann','Skyting','Modent','Annet'],p:1},
    {n:'tekst',l:'Beskriv',t:'lang',p:1},HVORFOR]},
};
window.EPPO = EPPO;
