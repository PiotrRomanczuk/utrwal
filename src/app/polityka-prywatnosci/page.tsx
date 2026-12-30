import type { Metadata } from "next";
import { JsonLd } from "@/components/ui/json-ld";
import { SiteFooter } from "@/features/landing/footer";
import { breadcrumbSchema } from "@/features/landing/schema";
import { PUBLIC_PAGES, publicMetadata } from "@/features/landing/seo";
import { SiteHeader } from "@/features/landing/header";
import { site } from "@/features/landing/site";

export const metadata: Metadata = publicMetadata(PUBLIC_PAGES.privacy);

const SECTIONS = [
  {
    title: "Kto przetwarza dane",
    text: `Administratorem danych jest ${site.teacherName}, kontakt: ${site.email}, tel. ${site.phoneDisplay}.`,
  },
  {
    title: "Jakie dane zapisuję",
    text: "O uczniu: tylko imię, klasę i poziom. Do tego notatki z lekcji, zadania domowe i odpowiedzi w ćwiczeniach. Nie zapisuję nazwiska, adresu, maila ani zdjęć ucznia (lista mailowa poniżej jest osobna). Uczeń nie zakłada konta.",
  },
  {
    title: "Po co",
    text: "Żeby prowadzić lekcje: przygotować notatkę i ćwiczenia, dobrać powtórki do błędów i informować rodzica o postępach. Dane nie służą do reklam i nie są nikomu sprzedawane ani przekazywane.",
  },
  {
    title: "Jak długo",
    text: "Notatki i wyniki ćwiczeń przechowuję do końca współpracy, a potem usuwam na prośbę rodzica. Dziennik aktywności (np. kiedy uczeń otworzył lekcję) jest kasowany automatycznie po 12 miesiącach.",
  },
  {
    title: "Gdzie",
    text: "Dane są na moim własnym serwerze w Polsce, a kopie zapasowe na dysku sieciowym w tym samym miejscu. Strona ucznia otwiera się tylko przez osobisty link, który mogę w każdej chwili unieważnić. Strony uczniów nie są indeksowane przez wyszukiwarki.",
  },
  {
    title: "Lista mailowa",
    text: "Jeśli zostawisz e-mail na stronie głównej albo po teście poziomu, zapisuję tylko adres, datę zgody, formularz, przez który się zapisujesz, wynik testu (poziom, jeśli go robiłeś) i nazwę kampanii z linku, którym wszedłeś na stronę (np. „instagram”, jeśli link miał takie oznaczenie). Wysyłam na ten adres materiały do nauki angielskiego, nic więcej, na podstawie Twojej zgody (art. 6 ust. 1 lit. a RODO). Zapisać może się osoba, która ma co najmniej 16 lat, albo rodzic. Po zapisie dostajesz mail z linkiem potwierdzającym; dopiero po jego kliknięciu przychodzą kolejne maile, a niepotwierdzony adres usuwam po 7 dniach. Zgodę możesz wycofać w każdej chwili linkiem w każdym mailu (albo przyciskiem „Wypisz” w programie pocztowym) lub pisząc do mnie; adres jest wtedy od razu usuwany z listy razem z historią wysyłek. Maile wysyła w moim imieniu firma Resend (podmiot przetwarzający): dostaje adres i treść maila tylko po to, żeby go dostarczyć. Nie śledzę otwarć maili; liczę tylko wejścia na stronę z linków w mailu. Lista nie jest połączona z kontami uczniów.",
  },
  {
    title: "Statystyki strony",
    text: "Strony publiczne (strona główna, test poziomu, czasowniki, lekcje, ta polityka) liczą odwiedziny przez Cloudflare Web Analytics, bez plików cookies i bez identyfikowania osób. Do tego strona sama liczy kilka zdarzeń: rozpoczęcie i ukończenie testu (z poziomem), zapis na listę, udostępnienie testu oraz wejście z linku oznaczonego kampanią (np. z bio na Instagramie). W bazie są wtedy tylko dzienne sumy, np. „27 października: 12 ukończonych testów na poziomie A2, z Instagrama”, bez adresu IP, plików cookies ani czegokolwiek, co wskazuje na osobę.",
  },
  {
    title: "Pliki cookies i zgoda",
    text: "Tylko jeśli klikniesz „Akceptuję”, na stronach publicznych włączają się dwa narzędzia zapisujące pliki cookies: Google Analytics 4 (Google Ireland Ltd: skąd przychodzą wejścia, które podstrony są czytane, np. rozpoczęcie testu, wynik, zapis na listę, kliknięcie telefonu) i Microsoft Clarity (Microsoft Ireland Operations Ltd: nagrania przebiegu wizyty i mapy kliknięć, bez treści wpisywanych w formularze). Podstawą jest Twoja zgoda (art. 6 ust. 1 lit. a RODO). Nie służą one do reklam. Dane mogą trafiać do USA, w ramach mechanizmów przewidzianych w RODO (EU-US Data Privacy Framework). Jeśli klikniesz „Odrzucam”, nic z tego się nie ładuje, a strona działa tak samo. Zgodę możesz w każdej chwili zmienić lub wycofać przyciskiem „Ustawienia cookies” w stopce strony. Twój wybór jest zapisany tylko w Twojej przeglądarce. Oddzielnie, bez cookies, strona pamięta na czas wizyty, skąd na nią wszedłeś, żeby przy zgodzie dołączyć to do statystyk.",
  },
  {
    title: "Strony uczniów",
    text: "Na stronach uczniów (osobisty link), w panelu nauczyciela oraz na stronach potwierdzenia i wypisu z listy nie ma żadnych statystyk, plików cookies analitycznych, nagrań ani banera, także po wyrażeniu zgody na stronie głównej. Przejście na taką stronę kończy działanie narzędzi z poprzedniego punktu.",
  },
  {
    title: "Twoje prawa",
    text: "Możesz poprosić o wgląd w dane, ich poprawienie lub usunięcie, a także złożyć skargę do Prezesa UODO. Wystarczy napisać na adres podany wyżej.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema(PUBLIC_PAGES.privacy)} />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-12">
        <h1 className="font-display text-h1 font-extrabold">Polityka prywatności</h1>
        {SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-2">
            <h2 className="font-display text-h3 font-bold">{section.title}</h2>
            <p className="text-ink-2 text-pretty">{section.text}</p>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
