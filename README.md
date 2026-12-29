# Po godzinach 0.2

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/decymt2-dev/po-godzinach1)

Powyższy przycisk tworzy własny serwer. Do gry użyj adresu działającej usługi onrender.com.

Wspólny parking dla 10 graczy. Trzy auta, widok 3D i zapasowy widok z góry. Kod klienta i grafika są w www. Folder Modele zawiera dodatkowe eksporty GLB. Gra buduje uproszczone modele w models.js.

## Serwer

Render Blueprint korzysta z render.yaml w katalogu głównym. Jeden proces obsługuje wspólny świat w pamięci. Przy ustawionym PORT aplikacja udostępnia grę pod głównym adresem usługi. Każdy z adresem może wejść, bez konta ani hasła. Używaj pseudonimu. Stan znika po restarcie i uśpieniu. W trybie lokalnym bez PORT polecenie go run main.go uruchamia serwer LAN na porcie 8765 i wypisuje adresy.

## Sterowanie

Na telefonie graj poziomo. Przeciągnij palcem po parkingu, aby obrócić kamerę. Podejdź do auta i wybierz WSIĄDŹ. GAZ działa podczas przytrzymania. AUTO utrzymuje gaz po dotknięciu. RĘCZNY wyłącza AUTO. Przy skręcie pierwsze 0,42 s ręcznego ułatwia wejście w poślizg. STOP hamuje bez cofania. COFAJ włącza jazdę do tyłu. Wysiadaj po zatrzymaniu.

Na komputerze użyj WASD, Shift do biegu, Q i R do obracania widoku, E do wsiadania i wysiadania. Spacja to ręczny, B to hamulec, J i K to cios i kopnięcie, F to gest.

## Testy

Uruchom go test -v. Test tworzy lokalny serwer HTTP i sprawdza graczy, zajętość samochodów, drift, hamowanie, walkę i wygaśnięcie sesji. Testy są lokalne. Po wdrożeniu sprawdź połączenie z dwóch niezależnych urządzeń.
