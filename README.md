# Tandem · demo-compliance-app

Aplicație demonstrativă pentru trierea tichetelor de suport. Modelul propune o echipă, dar nu repartizează niciun tichet fără confirmarea operatorului.

## Demo local

Deschide [index.html](index.html) într-un browser modern. Nu ai nevoie de server, instalare sau cheie API.

1. Selectează tichetul **#1048**. Verifică termenii și scorurile care au dus la sugestia *Facturare*.
2. Alege o altă echipă și apasă **Confirmă repartizarea**. Verifică decizia în **Istoric**.
3. În **Repartizate**, folosește **Reia verificarea** pentru a anula decizia.
4. Încearcă **#1043**: mesajul e prea vag pentru o sugestie. Echipa trebuie aleasă manual.
5. Dezactivează sugestiile din **Model local** sau adaugă propriul exemplu prin **Tichet nou**.

Folosește doar date fictive. Tichetele și istoricul există numai în memoria paginii și se resetează la reîncărcare. Jurnalul păstrează ID-ul tichetului, ora, echipa, sugestia și versiunea modelului, fără numele clientului sau mesaj. Aplicația nu trimite tichete către un serviciu extern.

## Clasificare

[NB-RO 1.0](triage.js) este un clasificator Naive Bayes cu netezire Laplace. Folosește 32 de mesaje sintetice scrise pentru acest demo, câte 8 pentru fiecare echipă. Textul este normalizat fără diacritice, iar fiecare termen contează o singură dată în mesaj. Modelul nu învață din deciziile operatorului.

Nu se propune o echipă dacă nu există termeni cunoscuți, primul scor este sub 38% sau diferența dintre primele două scoruri este sub 12 puncte procentuale. Scorurile sunt relative, nu măsurători ale acurateței. Exemplele sunt prea puține pentru a considera modelul validat pe tichete reale.

Teste fără dependențe externe, cu Node.js 20 sau mai nou:

```sh
node --test
```

## Verificarea PR-urilor cu Gemini

[Workflow-ul aplicației](.github/workflows/compliance.yml) apelează auditorul central la un commit fix. Gemini este folosit de GitHub Actions, **nu** de interfața Tandem.

1. În GitHub, adaugă `GEMINI_API_KEY` în **Settings → Secrets and variables → Actions → New repository secret**. Nu pune cheia în cod.
2. În **Actions → PR compliance → Run workflow**, verifică accesul la Gemini fără a trimite fișiere. Această verificare consumă cotă API.
3. Deschide un PR intern pentru auditul modificărilor. Verifică sumarul și rapoartele din **Artifacts**. Auditul trimite către Gemini fragmente selectate din diff, nu tichetele introduse în browser. Nu publica date reale sau credențiale în PR.

Neconformitățile susținute de citări verificate pe linii modificate duc la eșecul verificării. Cazurile incerte sunt raportate separat. O eroare tehnică nu este un audit reușit. Pentru a condiționa merge-ul, marchează verificarea **AI Compliance** drept obligatorie în regulile pentru `main`.
