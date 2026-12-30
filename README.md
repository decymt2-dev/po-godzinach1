# Po godzinach 1.1

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/decymt2-dev/po-godzinach1)

Powyższy przycisk tworzy własny serwer. Do gry użyj adresu działającej usługi onrender.com.

Osobny parking dla 10 graczy na każdej mapie. Dziewięć modeli, po jednym aucie na gracza, widok 3D i zapasowy widok z góry. Kod klienta i grafika są w www. Folder Modele zawiera dodatkowe eksporty GLB z wersji 0.4. Gra buduje uproszczone modele w models.js.

## Serwer

Render Blueprint korzysta z render.yaml w katalogu głównym. Jeden proces obsługuje wspólny świat w pamięci. Przy ustawionym PORT aplikacja udostępnia grę pod głównym adresem usługi. Każdy z adresem może wejść, bez konta ani hasła. Używaj pseudonimu. Stan jazdy znika po restarcie i uśpieniu. Mapy są publiczne i zapisują się w Supabase jako nowe kopie. Wybierz mapę, naciśnij Edytuj, nadaj nazwę i rozstaw do 160 obiektów. Bariery i opony mają kolizje. Pachołki i linie są znacznikami. Przycisk Kopiuj link kieruje do danej mapy. W trybie lokalnym bez PORT polecenie go run main.go uruchamia serwer LAN na porcie 8765 i wypisuje adresy.

## Tory i skoki

Plansza ma 200 × 160 metrów. Na Lotnisku najedź na skocznię od strony wskazanej strzałką i przeleć nad kontenerem. Na Rondzie i Terminalu kieruj się do oznaczonych bramek. Czas startuje przy pierwszym przejeździe przez metę. Przejedź przez wszystkie bramki w kolejności i wróć na metę. Rekord dotyczy bieżącej sesji. W edytorze wybierz start i przynajmniej jedną bramkę albo pomiń oba elementy dla swobodnej jazdy.

## Sterowanie

Przed jazdą wybierz lakier z próbek lub dotknij paska koloru, aby otworzyć paletę. Fabryczny przywraca domyślny kolor wybranego auta. Noc włącza światła na starcie. Pora dnia jest indywidualna i trafia do linku, a gracze na tej samej mapie pozostają razem. L przełącza światła, V przełącza awaryjne. Każdy wybiera model przed grą, również ten sam co znajomi.

Na telefonie graj poziomo. Przeciągnij palcem po parkingu, aby obrócić kamerę. Podejdź do auta i wybierz WSIĄDŹ. GAZ działa podczas przytrzymania. AUTO utrzymuje gaz po dotknięciu. RĘCZNY zachowuje AUTO i pozwala zarzucić tyłem. STOP, cofanie albo ponowne dotknięcie AUTO wyłączają gaz. STOP hamuje bez cofania. COFAJ włącza jazdę do tyłu. Wysiadaj po zatrzymaniu.

Na komputerze użyj WASD, Shift do biegu, Q i R do obracania widoku, E do wsiadania i wysiadania. Spacja to ręczny, B to hamulec, J i K to cios i kopnięcie, F to gest.

## Testy

Uruchom go test -v. Test tworzy lokalny serwer HTTP i sprawdza graczy, zajętość samochodów, drift, hamowanie, walkę i wygaśnięcie sesji. Testy są lokalne. Po wdrożeniu sprawdź połączenie z dwóch niezależnych urządzeń.

## 0.7 – Marki, garaż i ranking

Marki to odrębna mapa miejska bez edycji. Dane © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright. Zmodyfikowana baza w www/marki.json jest dostępna na tej samej licencji. Drogi są uproszczonymi liniami w metrach, zabudowa to przybliżone bryły. Sygnalizacja działa według cyklu gry. Mapa służy wyłącznie do gry.

Tuning zapisuje się w przeglądarce dla każdego modelu i jest widoczny w pokoju. Zawieszenie zmienia wysokość nadwozia wizualnie. Ranking pokazuje 20 najlepszych sesji na mapie, po jednej na nick. Nicki są publiczne i nie są przypisane do kont. Serwer wylicza wynik i wysyła poprawione rekordy do Supabase co 5 sekund. Zapis wymaga zmiennej DRIFT_WRITE_KEY i funkcji drift_submit. Klucz należy wyłącznie do serwera.

## 0.8 – sklepy w Markach i trzy odświeżone auta

- Camry XV70 z nowym przodem, Auris Touring Sports po liftingu i Passat B6 z nowymi lampami oraz grillem. Wszystkie auta mają przednie tablice.
- Drogi i parkingi korzystają ze wspólnych danych dla serwera i klienta. Serwer ogranicza położenie środka samochodu, zostawiając ruch wzdłuż krawędzi. Piesi mogą zejść z drogi.
- ALDI, Biedronka, Netto i Lidl mają osobne fasady i oznaczenia na dużej mapie. Na Telimeny pojawiły się m.in. drzewa, latarnie, przejścia i połączenie z Romantyczną.
- Układ ulic i lokalizacje sklepów na podstawie © OpenStreetMap contributors (ODbL 1.0). Budynki, place, wjazdy i detale ulic są uproszczone na potrzeby gry. Plik www/marki.json zawiera pola lots w kolejności [x, z, kąt w stopniach, półszerokość, połowa długości, głębokość sklepu].

## 0.9 – dojazd do Warszawy

Na mapie Marki turkusowa linia prowadzi od ALDI przez Ząbki do Zabranieckiej. Dotknięcie radaru otwiera plan miasta, kolejne pokazuje całą drogę. Za Markami od razu widać całą trasę. Pozostały dystans jest liczony wzdłuż zaznaczonej drogi. Meta jest umowna, a nowa zabudowa dekoracyjna. Geometria ulic pochodzi z OpenStreetMap (ODbL), poza Markami wczytany jest tylko wybrany korytarz przejazdu. Gra nie służy do nawigacji drogowej.

TestDriveToWarsaw sprawdza tor środka auta na całej trasie co najwyżej metr. Dodatkowe detale nadwozi otrzymały Auris, Passat B6, Leon I, BMW E36 i Audi A4 B6.

## 1.0 – Do pracy

Wsiądź na parkingu przy ALDI i jedź turkusową linią. Stoper włącza się na Szpitalnej, gdy przekroczysz pierwszy punkt około 70 m od początku linii. Dalej serwer sprawdza punkty co 180 m. Wysiadanie przerywa próbę. Ostatni zakręt prowadzi do bramy po lewej stronie ulicy i na parking przy Zabranieckiej 37. Układ placu jest przybliżony. Żółte kwadraty oznaczają dwie fikcyjne stacje. Zatrzymaj się na turkusowym polu, aby uzupełnić paliwo. Po wyczerpaniu paliwa silnik traci moc.

Wybór pogody dotyczy własnego auta przy dołączaniu. Deszcz obniża przyczepność. Ten sam pokój i ranking obejmują obie pogody. Widok kierowcy jest dostępny w WebGL. Dźwięki są generowane lokalnie po kliknięciu przycisku w aucie.

64 samochody ruchu ulicznego jadą po ustalonych torach na podstawie zegara serwera. Ich pozycje są obliczane po obu stronach, a graczom wyświetlają się tylko pojazdy do 155 m. Uproszczone kolizje spowalniają gracza. Ruch nie interpretuje sygnalizacji ani pierwszeństwa.

Czasy dla sprint37 są zapisywane tym samym serwerowym mechanizmem co drift, z wartością 100000000 minus czas w milisekundach, by większa wartość zawsze oznaczała lepszy wynik. W interfejsie widać minuty, sekundy i milisekundy.

## 1.1 – Birżańska i klawiatura

Wybierz WASD lub strzałki w polu Sterowanie. Ustawienie dotyczy chodzenia i jazdy. Spacja nadal obsługuje ręczny, B hamulec, E wsiadanie. Układ jest zapamiętywany lokalnie. Układ dotykowy działa niezależnie.

Nowe drogi z OpenStreetMap w pliku www/streets.json używają słownika nazw z www/marki.json. Różowa linia pokazuje odgałęzienie do Kauflandu przez Naczelnikowską. Turkusowa nadal prowadzi do pracy. Przebieg i kierunki są uproszczone. Nie wszystkie ulice boczne mają kontynuację. Obrysy sklepów i stanowiska parkingowe dopasowano do gry. Uproszczone oznaczenia magazynu są dekoracją. Testy serwera sprawdzają oba dojazdy.
