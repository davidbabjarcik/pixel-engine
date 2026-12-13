# Zmeny

## 1.7.6
- Podpis naspodku aplikácie, pultu aj stránky na povolenie zariadenia: „Made by DejvoLD © rok · verzia“.

## 1.7.5
- Logo aplikácie: ikona v prehliadači, na ploche iPadu a pri odkaze vo Windows.
- `odkaz-na-plochu.bat` (Windows) vytvorí na ploche odkaz Pixel Engine s logom.
- Nová karta **Návod**: ako prepojiť sieť, LED nody, Titan, pixely priamo z Titanu, K10 a iné hlavy, Capture
  a iPad. Pri krokoch ukazuje tvoje aktuálne nastavenie a odkazy vedú na príslušnú kartu.

## 1.7.4
- Čistejší vzhľad aplikácie na počítači: časti stránky nie sú v kartách, ale oddelené čiarou; stav hore a verzia
  bez rámčekov; bodky stavu bez žiary; skupiny predvolieb ako bežné tlačidlá; kroky bez čísel;
  v textoch bez bodiek medzi slovami a šípok.

## 1.7.3
- Keď zvolená sieťová karta zmizne (napr. odpojený hotspot), výstup aj vstup idú automaticky cez všetky karty
  a hore sa zobrazí upozornenie. Po pripojení karty sa vráti sama.
- Upozornenie, keď je zdroj všetkých svetiel Titan, ale z Titanu nič neprichádza (svetlá sú tmavé).

## 1.7.2
- Karta Svetlá: náhľad s nástrojmi zostáva hore aj pri posúvaní stránky, zmeny v zozname a rozložení vidno hneď.
- Úprava rozloženia sa vypne pri prechode na inú kartu.
- Oprava: Sieť, Titan a ďalšie časti boli po preskladaní mimo obalu stránky (širšie, náhľad sa nedržal hore).

## 1.7.1
- „Výstup … chyby“ svieti len pri chybách odoslania za posledných 10 sekúnd, nie naveky po jednej starej chybe.
  Po prejdení myšou ukáže dôvod (napr. zlé sieťové rozhranie alebo IP).

## 1.7.0
- Aplikácia na počítači je preskladaná do štyroch kariet:
  - **Show**: menší náhľad, predvoľby v skupinách (Zima a Vianoce, Chase a kométy, Vlny a dúha, Iskry a hviezdy,
    Bloky a pulz, Ambient a oheň, Strobo a W, Vlastné) s vyhľadávaním, kanály a blinder hneď vedľa.
  - **Svetlá**: postup v krokoch 1 Pridať svetlá (rýchlo alebo v tvare), 2 Zoznam svetiel, 3 Rozloženie.
    Nástroje na úpravu rozloženia sú len tu, vlastné typy svetiel sú zbalené v Pokročilých.
  - **Sieť**: výstup na nody, kópia pre Capture, iPady a záloha. Zriedka používané voľby sú zbalené.
  - **Titan**: vstup z Titanu, posun universe a personality na stiahnutie.

## 1.6.2
- Upozornenie hore v aplikácii, keď Titan posiela na tie isté universy ako Pixel Engine (Capture ich zmieša)
  alebo keď je riadiaci universe zároveň universe fixtures. Pri ňom je návod, ako to nastaviť.

## 1.6.1
- **Kópia výstupu** (Nastavenia): kópia všetkých universov na ďalšie IP, napr. počítač s Capture alebo iným
  vizualizérom, aj keď výstup ide unicastom na nodu alebo sieť neprepúšťa multicast.
- README: ako nastaviť Capture na tom istom aj inom počítači.
- „Typ pixelu“ a „Poradie farieb“ v Nastaveniach sa ukážu len vtedy, keď máš obyčajné lišty (pri PXE, K10 a pod. ich netreba).

## 1.6.0
- Nový typ svetla **960 LED Moving Head Strobe (52 DMX)**: 12 RGB polí ako mriežka 6 × 2 a biely pás v strede
  s 12 segmentmi na vlastných kanáloch. Tilt (kanály 1–3) posiela Titan, Pixel Engine robí polia a biely pás.
- Efekty idú na tomto svetle po stĺpcoch, náhľad ho kreslí ako polia s bielym pásom.

## 1.5.3
- **K10 v efektoch po kruhoch**: K10 má pre efekty 3 bunky (stred, vnútorný a vonkajší kruh), takže chase, bloky,
  skener a vlny vyzerajú na hlave ako kruhy a cez viac hláv pokračujú. Iskry a trblietanie ostávajú po LED.
  „Otočiť dáta“ pri K10 otočí poradie kruhov (zvonku dnu).

## 1.5.2
- Nový efekt **Po častiach** (sada 2, 80–95): časti preblikujú jedna po druhej, so smerom od stredu od stredu po kraj.
  Predvoľba „Zlatá od stredu stojaca“ je teraz **„Zlatá od stredu po častiach“**.

## 1.5.1
- Nový efekt **Napĺňanie v pohybe** (sada 2, 64–79): plynulo sa naplní a stiahne v tempe. Predvoľby „Zlatá od stredu
  (napĺňanie)“ a „Napĺňanie zlatá na modrej“ sa teraz hýbu; stojace verzie sú ako „Napĺňanie stojace“ a „Zlatá od stredu stojaca“.
- Odstránené predvoľby Advent (efekt Adventné sviece a sviece popri efekte ostávajú). Spolu 96 predvolieb.

## 1.5.0
- **Adventné sviece popri efekte**: kanál 29 (počet sviec 0–4) a kanál 30 (jas sviec). Sviece jemne svietia cez
  akýkoľvek efekt a ostávajú aj pri zmene predvoľby. Na mobilnom pulte v záložke Auto a tempo.
- Personality má 30 kanálov, fixtúry pre pulty sú pregenerované.

## 1.4.0
- **Efekty pre vianočný koncert** (nová sada 2 cez kanál 28 Efekt sada, personality má 28 kanálov):
  **Trblietanie** (pokojné sneženie a hviezdna obloha), **Prechod** (stojaci prechod dvoch farieb),
  **Napĺňanie** (časť po časti, aj od stredu do strán) a **Adventné sviece** (1–4 sviece s chvejúcim sa plameňom).
- 29 nových predvolieb podľa plánu koncertu: riedke a husté sneženie, hviezdna obloha, stojace prechody, vlny farebných
  dvojíc, beh od stredu (aj s iskrami), napĺňanie a adventné sviece. Spolu 100 predvolieb.
- **Clay Paky K10 ako kruh**: v náhľade a pri priestorovom mapovaní sú LED na skutočných miestach (stred, 6, 12).
- Staré palety v Titane ostávajú platné (sada 1 = kanál 28 na 0); fixtúry pre pulty sú pregenerované na 28 kanálov.

## 1.3.0
- **Clay Paky B-EYE K10** a K10 Easy v pixel móde (Extended 78/77 DMX a Extended RGBW 97/96 DMX): 19 LED od stredu von.
  Pan, tilt, zoom a ostatné riadiace kanály posiela Titan, Pixel Engine robí pixely (Strobe a Dimmer svetla drží otvorené).

## 1.2.1
- **Viac nôd a vlastné porty**: IP nody môže byť aj `IP:port` (napr. `10.0.0.51:5569`), pri sACN aj Art-Net.
  V rýchlom patchi pribudlo **Pridať k existujúcim**, takže 8 kusov nastavíš na jednu nodu a ďalších 8 na druhú.
- **Rozložiť časť fixtures** po rozložení samo ponúkne ďalší rozsah (po `1-8` navrhne `9-16`).
- V predvoľbách na počítači je **zvýraznená práve zvolená predvoľba**, aj keď ju zmeníš z mobilu alebo z Titanu.
  Pri Titane Pixel Engine porovná prijaté hodnoty s predvoľbami (bez tempa, dimmera a mastrov); na pulte ukáže „Titan: názov“.

## 1.2.0
- **Kanál 27 Zdroj** v riadiacej fixtúre: prepne všetky svetlá naraz na Efekt, Titan alebo Mix priamo z Titanu
  (0–63 = podľa Patchu). Fixtúry pre pulty sú pregenerované na 27 kanálov.
- **Prepínač zdroja na ovládacom pulte** (aj na mobile v záložke Auto a tempo): podľa Patchu / všetko Efekt /
  všetko Titan / všetko Mix.
- **Vianočné efekty**: nové efekty **Sneženie** a **Girlanda** a 14 vianočných predvolieb (sneženie, girlandy,
  cukrová palička, červeno-zelená vlna, zlaté hviezdičky, mrazivé iskry, sviečky…). Spolu 71 predvolieb.
- **Rozložiť časť fixtures** na stránke Patch: napr. 1–8 do čiary a 9–16 po 2 na stojanoch striedavo vyššie a nižšie.

## 1.1.0
- **30 nových predvolieb** (spolu 57): techno chase, skener, majáky, vlny (západ slnka, oceán, limetka),
  rýchla dúha, dúha v blokoch, zlaté a ružové iskry, uhlíky, meteory, šachovnica, plazma oceán a láva,
  studené prelínanie, ambient teplá biela, W strobo všetko, ľadový dážď, pulzy a ďalšie.
  Pôvodné predvoľby majú rovnaké poradie, takže obľúbené a zoznam Auto ostávajú.
- **Náhľad pri zdroji Titan a Mix** ukazuje to, čo naozaj ide na nodu (pixely z Titanu, pri Mixe zmiešané).

## 1.0.0
- **Tempo z mikrofónu alebo MIDI clock**: na ovládacom pulte vyber **tempo: mikrofón** (rozpozná údery basu
  a ich tempo) alebo **tempo: MIDI clock** (napr. z DJ softvéru alebo controllera). Tempo platí, aj keď
  ovláda Titan. Funguje v Chrome alebo Edge na počítači s aplikáciou (http://localhost:8787/live).
  Tap tempo prepne späť na ručné.
- Zmena tempa už neposúva fázu efektu (plynulý prechod bez skoku).

## 0.19.0
- **Efekt pre každú skupinu**: v tabuľke Fixtures stĺpec **Efekt** vyberie pre svetlo (a jeho spojenú skupinu)
  vlastnú predvoľbu. Dimmer, mastre farieb a tempo ostávajú spoločné z hlavného ovládania.
- **Titan cez Pixel Engine**: stĺpec **Zdroj** = **Efekt** (Pixel Engine), **Titan** (pixely, ktoré Titan pošle
  na počítač, idú ďalej na nodu) alebo **Mix** (svetlejšie z oboch, HTP). Titan posiela universe svetla
  (+ voliteľný posun v Nastaveniach) na IP počítača. Bez signálu z Titanu 3 s je svetlo tmavé.

## 0.18.0
- **Obľúbené predvoľby** na ovládacom pulte (aj na mobile): **Upraviť ★** a ťuknutím ich vyberieš, sú vždy prvé
  a filter **★ Obľúbené** ukáže len ich. Ukladajú sa v aplikácii, takže ich vidí každé zariadenie (aj v zálohe).

## 0.17.0
- **Art-Net výstup**: v Nastaveniach zvolíš **Protokol výstupu** sACN alebo Art-Net a číslovanie
  (universe 1 = Art-Net 0 alebo 1). Bez IP nody ide broadcast.
- **Nastavenia** majú vlastnú kartičku hore (Prehľad / Patch / Nastavenia), spolu s ovládaním z mobilu,
  zálohou a fixtúrami pre pulty.

## 0.16.0
- **Záloha a obnova**: v Nastaveniach **Stiahnuť zálohu** uloží jeden súbor s patchom, rozloženiami, vlastnými typmi,
  nastaveniami a vlastnými predvoľbami. **Obnoviť zo zálohy** ho načíta (len na počítači s aplikáciou).
  Port a sieťová karta ostávajú podľa počítača, na ktorom obnovuješ.

## 0.15.0
- **Patch stránka**: hore prepínač **Prehľad / Patch**. Na Patchi je **Rýchly patch** (typ, počet kusov, prvý universe
  a adresa, kusov na universe, rozloženie → nastaví všetky naraz), tabuľka **Fixtures** (predtým Lišty),
  Zostava svetiel, uložené rozloženia a vlastné typy.
- Rýchly patch preskočí universe, na ktorom prijímaš ovládanie z Titanu.
- Oprava: svetlo patchnuté na universe vstupu z Titanu už nerozhodí ovládanie (aplikácia ignoruje vlastný sACN
  výstup) a tabuľka Fixtures na takýto konflikt upozorní.

## 0.14.1
- Fixtúra pre **FreeStyler** (.fxt) a rozsahy pre **MagicQ** (MagicQ importuje GDTF).
- Keď port 8787 drží iný program (aj staršia kópia Pixel Engine), aplikácia prejde na ďalší voľný port a neskončí.

## 0.14.0
- **Vlastné typy svetiel** bez programovania: v Nastaveniach zadáš názov, počet pixelov, farby v poradí kanálov
  (RGB, GRB, RGBW…), kanál prvého pixelu, počet kanálov spolu a pevné kanály (napr. dimmer `1=255`).
  Typ potom vyberieš v tabuľke Lišty aj v Zostave svetiel.

## 0.13.0
- **Hotové fixtúry pre pulty**: Avolites Titan (.d4), grandMA2 (.xml), grandMA3 a ďalšie (GDTF), QLC+ (.qxf)
  a tabuľka kanálov (.csv) pre Sunlite, Freestyler a iné. Stiahneš ich v Nastaveniach pri Personality pre Titan
  alebo v priečinku `fixtures/`.

## 0.12.0
- **Zostava svetiel**: zadáš typ, **počet** a **tvar** (mriežka, vejár, hviezda, jedna čiara, had) a koľko svetiel je
  v jednom lúči alebo stĺpci. Napríklad 16× PXE 480 po 2 = vejár s 8 lúčmi. Aplikácia ich rozmiestni,
  pridelí universe a adresy (2 PXE na universe) a skupiny. Ťuknutím na svetlo v mriežke ho otočíš o 180°,
  hromadne aj každý druhý rad alebo stĺpec.
- **Uložené rozloženia**: aktuálne rozloženie uložíš pod menom a kedykoľvek ho načítaš. Vejár 8 líšt je ako ukážka.

## 0.11.0
- **Nájsť** a **Test** pri každom svetle v tabuľke Lišty. Ostatné svetlá zhasnú.
  Nájsť vybrané svetlo rozbliká. Test ukáže pixel 1 v dátach červený, posledný modrý a zelený bod idúci
  v smere dát, takže hneď vidíš, či sedí adresa a **Otočiť dáta**. Po minúte sa vypne samo.

## 0.10.0
- **Stála adresa**: predvolený port je **8787** (namiesto 8080, ktorý často používajú iné programy).
  Uložené nastavenie s 8080 sa pri prvom štarte prevedie samo. Ikonu na ploche mobilu treba raz pridať nanovo
  s novou adresou, potom sa už meniť nebude.

## 0.9.0
- **Ovládací pult na mobile**: na úzkej obrazovke (do 600 px) sú Blinder, Strobo a W strobo stále dole na dosah palca,
  pod nimi záložky **Predvoľby**, **Fadery a farby** a **Auto a tempo**. Predvoľby sú v troch stĺpcoch,
  hore je názov práve bežiacej predvoľby, tempo s Tap a Blackout. Vybraná záložka sa pamätá.
  iPad a počítač majú pult ako doteraz.

## 0.8.1
- **Oprava ovládania z mobilu**: ak port 8080 už používa iný program (napr. služba National Instruments
  „NI Application Web Server“), Pixel Engine to zistí a spustí sa na ďalšom voľnom porte (8081, …).
  Doteraz sa na Windows potichu spustil len pre tento počítač a mobil sa pripájal k tomu inému programu.
  Správnu adresu vypíše okno pri štarte a ukáže QR kód, prehliadač sa otvorí na správnom porte.

## 0.8.0
- Nový typ fixture **PXE 480 (256 DMX)** od Ding Yang: v tabuľke Lišty vyber v stĺpci **Typ**.
  Zaberá 256 kanálov (RGB 1–64 = kanály 1–192, White 1–64 = kanály 193–256), počet pixelov je pevne 64.
  Efekt beží po 64 bielych segmentoch, horný aj spodný rad RGB ukazuje rovnakú farbu nad segmentmi,
  biela robí W strobo, blinder, iskry a W z farby. Náhľad ho kreslí v troch radoch ako Cell Layout v Titane.
- Nový typ **Wash Aura RGB (94 DMX)** od Light4Me: 30 RGB buniek v jednom rade na kanáloch 1–90,
  kanály 91–94 ostávajú na 0 (ako z Titan personality). Biela časť efektu sa primieša do RGB.
- Typ sa vyberá pre každú lištu zvlášť, takže lišty, PXE a Wash Aura môžu bežať naraz a spájať sa do skupín.

## 0.7.0
- Nastavenia, predvoľby, posledný stav a povolené zariadenia sa ukladajú na **stále miesto v počítači**
  (Mac: `~/Library/Application Support/Pixel Engine`, Windows: `%APPDATA%\Pixel Engine`), takže ich nájde
  aj nová verzia rozbalená do iného priečinka. Staré súbory z priečinka aplikácie sa pri prvom štarte skopírujú.
  Cestu vypíše okno pri štarte.

## 0.6.0
- **Živé náhľady predvolieb**: každé tlačidlo predvoľby (aj vlastnej) ukazuje malú animáciu efektu,
  v nastaveniach aj na ovládacom pulte. Kreslí ich ten istý engine ako výstup.
- Žiadosť iného zariadenia o prístup sa dá povoliť aj priamo na **ovládacom pulte** na počítači
  (doteraz len v nastaveniach).
- README: postup, keď sa mobil nevie pripojiť (Wi‑Fi, firewall na Macu a Windows).

## 0.5.0
- Nový efekt **Kométa**: hlava vo farbe 1 (napr. oranžová), chvost plynulo prechádza do farby 2 (napr. červená)
  a ďalej sa rozpadá na blikajúce segmenty. Dĺžka chvosta = Veľkosť, posun medzi lištami = Fáza.
- Nové predvoľby: Kométa oranžová, Kométa vejár, Kométa ľad.
- **Zmena personality** kanála Efekt: Náhodné farby sú teraz 192–207, Kométa 208–255.
  Ak máš v Titane uložené Náhodné farby nad 207, prepíš ich hodnotu na 192.

## 0.4.0
- **Ovládací pult (Live)** na `/live` pre použitie bez Titanu, optimalizovaný pre iPad: predvoľby ako veľké tlačidlá,
  fadery, rýchle farby, Blinder / Strobo / W strobo kým držíš, Blackout.
- **Prelínanie** medzi predvoľbami (0–8 s), skutočné prelínanie výstupu.
- **Auto**: striedanie vybraných predvolieb každých 1–32 taktov, po poradí alebo náhodne.
- **Tap tempo** a **zámok tempa** (predvoľby potom nemenia tempo).
- Posledný stav sa pamätá aj po reštarte (`state.json`).
- Držané tlačidlá sa po strate spojenia samy pustia.
- Kód: spoločné jadro `core.js` pre aplikáciu aj webový náhľad.

## 0.3.0
- **Ovládanie z iPadu / mobilu po sieti** s povoľovaním: nové zariadenie požiada o prístup,
  na počítači sa zobrazí lišta s tlačidlami Povoliť / Zamietnuť. Povolené zariadenia sa pamätajú (`devices.json`).
- Panel **Ovládanie z iPadu alebo mobilu** s adresou a **QR kódom**, zoznam čakajúcich a povolených zariadení, odobratie jedným klikom.
- Zariadenia sa dajú spravovať len na počítači, kde aplikácia beží. iPad nemôže vypnúť povoľovanie.
- Podpora „Pridať na plochu“ v Safari (ikona, celá obrazovka).
- QR kódy: knižnica qrcode-generator (Kazuhiko Arase, MIT).

## 0.2.2
- **Webový náhľad** (`node tools/build-demo.js` → `dist/demo.html`): celé rozhranie a engine v jednej stránke,
  beží aj na mobile bez aplikácie a bez siete.
- Na mobile sa dá stránka posúvať prstom aj cez náhľad (ťahanie líšt len v režime úprav).
- Mazanie vlastnej predvoľby: druhé ťuknutie na „Zmazať?“ namiesto systémového okna.
- Kód: konfigurácia v `config.js`, vstavané predvoľby v `presets-builtin.js`.

## 0.2.1
- Prenosné balíky pre **Windows** (`start.bat`) a **Mac** (`start.command`, Apple Silicon aj Intel)
  s pribaleným Node.js 26 LTS, netreba nič inštalovať.
- `tools/package.sh` zostaví oba balíky.
- Návod na inštaláciu pre Windows (firewall, profil siete, spánok).

## 0.2.0
- **Rozloženie líšt:** voľné umiestnenie, ťahanie myšou, otáčanie, otočenie smeru dát, rýchle tvary
  (pod sebou, zvislo, čiara, had, dva stĺpce, vejár, hviezda).
- **Spájanie líšt** po 2/3/4 alebo všetky do jednej línie (skupiny).
- **Mapovanie efektu** po skupinách alebo priestorovo (vodorovne, zvislo, od stredu).
- **Viac nôd:** každá lišta môže mať vlastnú IP nody, universe a štartovaciu adresu.
- Nové efekty **Padajúca hviezda** (biela hlava, farebné trblietavé častice) a **Hviezdny dážď**, ďalej **Pulz** a **Náhodné farby**.
- 24 vstavaných predvolieb, **vlastné predvoľby** (uloženie a mazanie, `presets.json`).
- Verzia v hlavičke aplikácie a v `/api/info`.
- **Zmena personality:** kanál 7 Efekt má teraz 16 hodnôt na efekt (0–15 Chase, 16–31 Vlna, …),
  miesto na ďalšie efekty bez ďalších zmien. Kanál 10 je fáza medzi skupinami.
- Oprava: predvoľba bez signálu z Titanu už nezhasne výstup.

## 0.1.0
- Prvá verzia: 9 efektov, 26-kanálová riadiaca fixture pre Titan.
- Vstup sACN / Art-Net, výstup sACN 8 universov, RGBW / RGB.
- Mastre R G B W, blinder, W strobo (sync a random).
- Webové rozhranie s náhľadom, manuálny režim, predvoľby.
