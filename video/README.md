---
created: 2026-10-15
updated: 2026-10-28
---

# Rolki (Remotion)

Krótkie pionowe wideo (TikTok, Instagram Reels, YouTube Shorts) generowane z treści programu. Osobny pakiet: aplikacja nie ładuje narzędzi wideo.

## Uruchomienie

```bash
cd video && npm install
npm run studio                 # podgląd i dopracowywanie szablonów w przeglądarce
npm run render:samples         # wszystkie próbki z content/samples.json → out/<id>.mp4
npm run render:plan            # rolki z planu treści w bazie → out/plan/
npm run render:plan -- --all --out ../out/social-plan   # cały plan do paczki (zwykle przez npm run social:export w katalogu głównym)
npx tsx scripts/render-samples.ts --draft   # szybki podgląd: 540×960, niższa jakość (~0,1 MB)
npx tsx scripts/render-samples.ts --dark --only=tea   # wersja ciemna, jedna próbka
npx remotion still src/index.ts Countdown out/c.png --frame=90   # jedna klatka (tu 3,0 s)
```

## Co jest

**Tempo (2026-10-26, od 2026-10-28 per render):** `TEMPO` w `src/motion.ts` (domyślnie 1.5, albo `tempo` z input props liczone z BPM dźwięku) mnoży każdy moment i czas trwania animacji. Czasy w tabeli niżej są w sekundach specyfikacji (siatka 0,5 s); w gotowym filmie są **1,5× dłuższe** (np. „Źle / dobrze” 7,5 s + końcówka 3,5 s → 16,5 s). Powód: tekst ma stać na tyle długo, żeby uczeń zdążył go przeczytać i zrozumieć, a dłuższe rolki to dłuższy czas oglądania. 2× było za długie, 1× za szybkie. Krok siatki = 0,75 s: utwory 80 BPM (albo 160 BPM) trafiają w bit, przy 120 BPM zmiany wypadają między bitami.

| Plik | Co |
| --- | --- |
| `src/templates/WrongRight.tsx` | „Źle / dobrze”, 7,5 s + końcówka: błędne zdanie stoi od 0 s, przekreślenie 1,5 s, zamiana 3,0 s, podkreślenie 4,0 s, reguła 5,5 s |
| `src/templates/Quiz.tsx` | „Quiz 3 sekundy”, 9,5 s + końcówka: pytanie + A/B/C od 0 s, odliczanie 2–5 s, odpowiedź 5 s, CTA 6 s, adres 7,5 s |
| `src/templates/WordOfDay.tsx` | „Słowo dnia”, 6,5 s + końcówka: słowo + IPA stoją od 0 s, tłumaczenie 1,0 s, zdanie słowo po słowie od 2,0 s co 0,25 s, zakreślacz 4,0 s, adres 5,5 s. Długie słowa (>10 liter) zmniejszane (`wordSize`) |
| `src/templates/ThreeWords.tsx` | „3 słowa w 9 sekund”, 9 s + końcówka: trzy karty słów z twardym cięciem 0 / 2,5 / 5,0 s, karta CTA z adresem 7,5 s |
| `src/templates/Countdown.tsx` | „Odliczanie”, 6,5 s + końcówka: liczba dni (Bricolage 320) stoi jako N+3, od 1,0 s tyka co 0,5 s do N, zadanie na dziś 3,0 s, adres 5,0 s |
| `src/end-card.tsx` | Końcówka z logo, 3,5 s, doklejana do każdej rolki (`withEndCard` w `Root.tsx`), kierunek A „Zakreślacz” z Claude Design „Angielski z Piotrem - logo”. Na tej samej kartce i linii marginesu: 0–0,5 s treść rolki gaśnie, 0,5–1 s logo się pojawia, 1–1,5 s zakreślacz pod „z”, 1,5 s `@angielskizpiotrem` + „Obserwuj”, 2,5–3 s logo gaśnie, 3–3,4 s pojawia się pierwsza klatka rolki (`Freeze`). **Ostatnia klatka = pierwsza** i wejście w końcówkę bez skoku (oba sprawdzone bajt w bajt), więc pętla na IG/TikToku nie ma szwu |
| `src/reel-frame.tsx` | Rama 9:16: strefy UI platform puste (góra 220, dół 320, prawo 120 px), linia marginesu, temat, marka; `SiteBadge` (plakietka z adresem), `wordSize` |
| `src/index.css` | Tokeny marki (te same co slajdy, `src/features/social/slide-tokens.ts`), tryb ciemny `.theme-dark` |
| `content/samples.json` | 5 par „źle / dobrze” z sekcji `commonErrors` tematów A1, 5 własnych pytań quizowych, 3 słowa dnia, 2 zestawy „3 słowa”, 2 odliczania (215 i 9 dni, jak w specyfikacji) |

Zasady ruchu (siatka 0,5 s, bez dźwięku w pliku — modny utwór dodaje się w aplikacji, ostatnia klatka = pierwsza).

## Liczby (2026-10-15, MacBook M1)

Render: ~6 s na rolkę (2026-10-26: nowe szablony 5–8 s, 0,1–0,25 MB) (8–10 s wideo, 1080×1920, 30 fps, H.264), 0,3–0,5 MB. 10 rolek ≈ 1 min z pakowaniem projektu.

## Licencja

Remotion: darmowy dla osób prywatnych i firm do 3 osób, także komercyjnie (licencja własnościowa, nie open source). Powyżej 3 osób — licencja firmowa (automatyzacja liczona od renderów).

## Testy treści (nie silnika)

Silnik jest jeden; testujemy formaty i treść. Mierzymy na każdej platformie po 48 h: wyświetlenia, średni czas oglądania / % obejrzenia, obejrzenia do końca, zapisania, udostępnienia, komentarze, nowi obserwujący. Na start po 5 rolek z każdego formatu, publikowane naprzemiennie o tej samej porze; zwycięski format dostaje więcej slotów, przegrany wypada po 10 publikacjach bez poprawy.
