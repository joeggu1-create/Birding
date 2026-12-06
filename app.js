import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, onSnapshot, getDocs, getDocsFromCache } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getStorage, ref as sref, uploadBytesResumable, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";
import { firebaseConfig } from "./config.js?v=29";

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb), st = getStorage(fb);
// Offline: Firestore speichert alle Daten zusätzlich auf dem Gerät und überträgt Änderungen, sobald wieder Netz da ist.
let fs; try { fs = initializeFirestore(fb, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) } catch (e) { fs = getFirestore(fb) }
const online = () => navigator.onLine !== false;
const bg = p => p.catch(e => { console.warn(e); toast('Speichern auf dem Server fehlgeschlagen') });

/* ---------- Helfer ---------- */
const ICON = {"gear": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z\"/></svg>", "pin": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 22s7-7.1 7-12a7 7 0 1 0-14 0c0 4.9 7 12 7 12z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg>", "ext": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17L17 7M9 7h8v8\"/></svg>", "check": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>", "star": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z\"/></svg>"};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80) || 'art';
const str = v => typeof v === 'string' ? v : '';
const STAR = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';
const BIRD = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 40c7-1 11-6 14-12 3-7 10-11 17-9l8-4-2 7c2 10-6 20-18 21l-7 7-1-7c-4 0-8-1-11-3z"/></svg>';
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const today = () => new Date().toLocaleDateString('sv-SE');

const VW = [["Ringelgans","Branta bernicla",6],["Rothalsgans","Branta ruficollis",6],["Kanadagans","Branta canadensis",6],["Weisswangengans","Branta leucopsis",6],["Schneegans","Anser caerulescens",6],["Graugans","Anser anser",6],["Kurzschnabelgans","Anser brachyrhynchus",6],["Wald-/Tundrasaatgans","Anser fabalis/serrirostris",6],["Blässgans","Anser albifrons",6],["Zwerggans","Anser erythropus",6],["Höckerschwan","Cygnus olor",6],["Zwergschwan","Cygnus columbianus",6],["Singschwan","Cygnus cygnus",6],["Nilgans","Alopochen aegyptiaca",6],["Brandgans","Tadorna tadorna",6],["Rostgans","Tadorna ferruginea",6],["Brautente","Aix sponsa",6],["Mandarinente","Aix galericulata",6],["Knäkente","Spatula querquedula",6],["Blauflügelente","Spatula discors",6],["Löffelente","Spatula clypeata",6],["Schnatterente","Mareca strepera",6],["Pfeifente","Mareca penelope",6],["Stockente","Anas platyrhynchos",6],["Spiessente","Anas acuta",6],["Krickente","Anas crecca",6],["Marmelente","Marmaronetta angustirostris",6],["Kolbenente","Netta rufina",6],["Tafelente","Aythya ferina",6],["Moorente","Aythya nyroca",6],["Ringschnabelente","Aythya collaris",6],["Reiherente","Aythya fuligula",6],["Bergente","Aythya marila",6],["Kleine Bergente","Aythya affinis",6],["Eiderente","Somateria mollissima",6],["Samtente","Melanitta fusca",6],["Trauerente","Melanitta nigra",6],["Eisente","Clangula hyemalis",6],["Schellente","Bucephala clangula",6],["Zwergsäger","Mergellus albellus",6],["Gänsesäger","Mergus merganser",6],["Mittelsäger","Mergus serrator",6],["Schwarzkopfruderente","Oxyura jamaicensis",6],["Weisskopfruderente","Oxyura leucocephala",6],["Haselhuhn","Tetrastes bonasia",47],["Alpenschneehuhn","Lagopus muta",47],["Auerhuhn","Tetrao urogallus",47],["Birkhuhn","Lyrurus tetrix",47],["Rebhuhn","Perdix perdix",47],["Jagdfasan","Phasianus colchicus",47],["Wachtel","Coturnix coturnix",47],["Rothuhn","Alectoris rufa",47],["Steinhuhn","Alectoris graeca",47],["Ziegenmelker","Caprimulgus europaeus",12],["Alpensegler","Tachymarptis melba",7],["Mauersegler","Apus apus",7],["Fahlsegler","Apus pallidus",7],["Grosstrappe","Otis tarda",39],["Saharakragentrappe","Chlamydotis undulata",39],["Steppenkragentrappe","Chlamydotis macqueenii",39],["Zwergtrappe","Tetrax tetrax",39],["Häherkuckuck","Clamator glandarius",22],["Kuckuck","Cuculus canorus",22],["Steppenflughuhn","Syrrhaptes paradoxus",54],["Strassentaube","Columba livia domestica",19],["Hohltaube","Columba oenas",19],["Ringeltaube","Columba palumbus",19],["Turteltaube","Streptopelia turtur",19],["Türkentaube","Streptopelia decaocto",19],["Wasserralle","Rallus aquaticus",55],["Wachtelkönig","Crex crex",55],["Tüpfelsumpfhuhn","Porzana porzana",55],["Teichhuhn","Gallinula chloropus",55],["Blässhuhn","Fulica atra",55],["Zwergsultanshuhn","Porphyrio martinica",55],["Purpurhuhn","Porphyrio porphyrio",55],["Zwergsumpfhuhn","Zapornia pusilla",55],["Kleines Sumpfhuhn","Zapornia parva",55],["Kranich","Grus grus",28],["Zwergtaucher","Tachybaptus ruficollis",51],["Rothalstaucher","Podiceps grisegena",51],["Haubentaucher","Podiceps cristatus",51],["Ohrentaucher","Podiceps auritus",51],["Schwarzhalstaucher","Podiceps nigricollis",51],["Rosaflamingo","Phoenicopterus roseus",48],["Triel","Burhinus oedicnemus",10],["Austernfischer","Haematopus ostralegus",29],["Stelzenläufer","Himantopus himantopus",56],["Säbelschnäbler","Recurvirostra avosetta",56],["Kiebitz","Vanellus vanellus",15],["Steppenkiebitz","Vanellus gregarius",15],["Goldregenpfeifer","Pluvialis apricaria",15],["Tundragoldregenpfeifer","Pluvialis fulva",15],["Kiebitzregenpfeifer","Pluvialis squatarola",15],["Sandregenpfeifer","Charadrius hiaticula",15],["Flussregenpfeifer","Charadrius dubius",15],["Keilschwanzregenpfeifer","Charadrius vociferus",15],["Seeregenpfeifer","Anarhynchus alexandrinus",15],["Mornellregenpfeifer","Eudromias morinellus",15],["Regenbrachvogel","Numenius phaeopus",59],["Dünnschnabelbrachvogel","Numenius tenuirostris",59],["Grosser Brachvogel","Numenius arquata",59],["Pfuhlschnepfe","Limosa lapponica",59],["Uferschnepfe","Limosa limosa",59],["Steinwälzer","Arenaria interpres",59],["Knutt","Calidris canutus",59],["Kampfläufer","Calidris pugnax",59],["Sumpfläufer","Calidris falcinellus",59],["Sichelstrandläufer","Calidris ferruginea",59],["Temminckstrandläufer","Calidris temminckii",59],["Sanderling","Calidris alba",59],["Alpenstrandläufer","Calidris alpina",59],["Meerstrandläufer","Calidris maritima",59],["Zwergstrandläufer","Calidris minuta",59],["Weissbürzelstrandläufer","Calidris fuscicollis",59],["Grasläufer","Calidris subruficollis",59],["Graubruststrandläufer","Calidris melanotos",59],["Waldschnepfe","Scolopax rusticola",59],["Zwergschnepfe","Lymnocryptes minimus",59],["Doppelschnepfe","Gallinago media",59],["Bekassine","Gallinago gallinago",59],["Terekwasserläufer","Xenus cinereus",59],["Odinshühnchen","Phalaropus lobatus",59],["Thorshühnchen","Phalaropus fulicarius",59],["Flussuferläufer","Actitis hypoleucos",59],["Drosseluferläufer","Actitis macularius",59],["Waldwasserläufer","Tringa ochropus",59],["Rotschenkel","Tringa totanus",59],["Teichwasserläufer","Tringa stagnatilis",59],["Bruchwasserläufer","Tringa glareola",59],["Dunkler Wasserläufer","Tringa erythropus",59],["Grünschenkel","Tringa nebularia",59],["Rennvogel","Cursorius cursor",27],["Rotflügelbrachschwalbe","Glareola pratincola",27],["Schwarzflügelbrachschwalbe","Glareola nordmanni",27],["Dreizehenmöwe","Rissa tridactyla",33],["Elfenbeinmöwe","Pagophila eburnea",33],["Schwalbenmöwe","Xema sabini",33],["Dünnschnabelmöwe","Chroicocephalus genei",33],["Lachmöwe","Chroicocephalus ridibundus",33],["Zwergmöwe","Hydrocoloeus minutus",33],["Aztekenmöwe","Leucophaeus atricilla",33],["Präriemöwe","Leucophaeus pipixcan",33],["Korallenmöwe","Ichthyaetus audouinii",33],["Schwarzkopfmöwe","Ichthyaetus melanocephalus",33],["Sturmmöwe","Larus canus",33],["Mantelmöwe","Larus marinus",33],["Eismöwe","Larus hyperboreus",33],["Polarmöwe","Larus glaucoides",33],["Silbermöwe","Larus argentatus",33],["Steppenmöwe","Larus cachinnans",33],["Mittelmeermöwe","Larus michahellis",33],["Heringsmöwe","Larus fuscus",33],["Lachseeschwalbe","Gelochelidon nilotica",33],["Raubseeschwalbe","Hydroprogne caspia",33],["Rüppellseeschwalbe","Thalasseus bengalensis",33],["Brandseeschwalbe","Thalasseus sandvicensis",33],["Zwergseeschwalbe","Sternula albifrons",33],["Rosenseeschwalbe","Sterna dougallii",33],["Flussseeschwalbe","Sterna hirundo",33],["Küstenseeschwalbe","Sterna paradisaea",33],["Weissbartseeschwalbe","Chlidonias hybrida",33],["Weissflügelseeschwalbe","Chlidonias leucopterus",33],["Trauerseeschwalbe","Chlidonias niger",33],["Skua","Stercorarius skua",61],["Spatelraubmöwe","Stercorarius pomarinus",61],["Schmarotzerraubmöwe","Stercorarius parasiticus",61],["Falkenraubmöwe","Stercorarius longicaudus",61],["Trottellumme","Uria aalge",5],["Langschnabelalk","Brachyramphus perdix",5],["Sterntaucher","Gavia stellata",26],["Prachttaucher","Gavia arctica",26],["Pazifiktaucher","Gavia pacifica",26],["Eistaucher","Gavia immer",26],["Gelbschnabeltaucher","Gavia adamsii",26],["Sturmschwalbe","Hydrobates pelagicus",31],["Wellenläufer","Hydrobates leucorhous",31],["Madeirawellenläufer","Hydrobates castro",31],["Sepiasturmtaucher","Calonectris diomedea",52],["Corysturmtaucher","Calonectris borealis",52],["Dunkler Sturmtaucher","Ardenna grisea",52],["Atlantiksturmtaucher","Puffinus puffinus",52],["Mittelmeersturmtaucher","Puffinus yelkouan",52],["Schwarzstorch","Ciconia nigra",16],["Weissstorch","Ciconia ciconia",16],["Basstölpel","Morus bassanus",64],["Zwergscharbe","Microcarbo pygmaeus",46],["Kormoran","Phalacrocorax carbo",46],["Krähenscharbe","Gulosus aristotelis",46],["Heiliger Ibis","Threskiornis aethiopicus",66],["Waldrapp","Geronticus eremita",66],["Sichler","Plegadis falcinellus",66],["Löffler","Platalea leucorodia",66],["Rohrdommel","Botaurus stellaris",8],["Zwergdommel","Botaurus minutus",8],["Nachtreiher","Nycticorax nycticorax",8],["Rallenreiher","Ardeola ralloides",8],["Kuhreiher","Ardea ibis",8],["Graureiher","Ardea cinerea",8],["Purpurreiher","Ardea purpurea",8],["Silberreiher","Ardea alba",8],["Seidenreiher","Egretta garzetta",8],["Rosapelikan","Pelecanus onocrotalus",45],["Rötelpelikan","Pelecanus rufescens",45],["Krauskopfpelikan","Pelecanus crispus",45],["Fischadler","Pandion haliaetus",40],["Gleitaar","Elanus caeruleus",0],["Bartgeier","Gypaetus barbatus",0],["Schmutzgeier","Neophron percnopterus",0],["Wespenbussard","Pernis apivorus",0],["Gänsegeier","Gyps fulvus",0],["Mönchsgeier","Aegypius monachus",0],["Schlangenadler","Circaetus gallicus",0],["Schreiadler","Clanga pomarina",0],["Schelladler","Clanga clanga",0],["Zwergadler","Hieraaetus pennatus",0],["Steinadler","Aquila chrysaetos",0],["Sperber","Accipiter nisus",0],["Habicht","Astur gentilis",0],["Rohrweihe","Circus aeruginosus",0],["Kornweihe","Circus cyaneus",0],["Steppenweihe","Circus macrourus",0],["Wiesenweihe","Circus pygargus",0],["Rotmilan","Milvus milvus",0],["Schwarzmilan","Milvus migrans",0],["Seeadler","Haliaeetus albicilla",0],["Raufussbussard","Buteo lagopus",0],["Adlerbussard","Buteo rufinus",0],["Mäusebussard","Buteo buteo",0],["Schleiereule","Tyto alba",70],["Raufusskauz","Aegolius funereus",62],["Steinkauz","Athene noctua",62],["Sperbereule","Surnia ulula",62],["Sperlingskauz","Glaucidium passerinum",62],["Zwergohreule","Otus scops",62],["Waldohreule","Asio otus",62],["Sumpfohreule","Asio flammeus",62],["Uhu","Bubo bubo",62],["Waldkauz","Strix aluco",62],["Wiedehopf","Upupa epops",71],["Blauracke","Coracias garrulus",20],["Eisvogel","Alcedo atthis",4],["Blauwangenspint","Merops persicus",35],["Bienenfresser","Merops apiaster",35],["Wendehals","Jynx torquilla",50],["Dreizehenspecht","Picoides tridactylus",50],["Mittelspecht","Dendrocoptes medius",50],["Kleinspecht","Dryobates minor",50],["Buntspecht","Dendrocopos major",50],["Weissrückenspecht","Dendrocopos leucotos",50],["Schwarzspecht","Dryocopus martius",50],["Grünspecht","Picus viridis",50],["Grauspecht","Picus canus",50],["Rötelfalke","Falco naumanni",24],["Turmfalke","Falco tinnunculus",24],["Rotfussfalke","Falco vespertinus",24],["Eleonorenfalke","Falco eleonorae",24],["Merlin","Falco columbarius",24],["Baumfalke","Falco subbuteo",24],["Würgfalke","Falco cherrug",24],["Gerfalke","Falco rusticolus",24],["Wanderfalke","Falco peregrinus",24],["Pirol","Oriolus oriolus",38],["Raubwürger","Lanius excubitor",32],["Schwarzstirnwürger","Lanius minor",32],["Rotkopfwürger","Lanius senator",32],["Isabell-/Rotschwanzwürger","Lanius isabellinus/phoenicuroides",32],["Neuntöter","Lanius collurio",32],["Eichelhäher","Garrulus glandarius",21],["Elster","Pica pica",21],["Tannenhäher","Nucifraga caryocatactes",21],["Alpenkrähe","Pyrrhocorax pyrrhocorax",21],["Alpendohle","Pyrrhocorax graculus",21],["Dohle","Coloeus monedula",21],["Saatkrähe","Corvus frugilegus",21],["Rabenkrähe","Corvus corone",21],["Nebelkrähe","Corvus cornix",21],["Kolkrabe","Corvus corax",21],["Seidenschwanz","Bombycilla garrulus",9],["Tannenmeise","Periparus ater",42],["Haubenmeise","Lophophanes cristatus",42],["Sumpfmeise","Poecile palustris",42],["Mönchsmeise (Alpen- oder Weidenmeise)","Poecile montanus",42],["Alpenmeise","Poecile montanus montanus",42],["Weidenmeise","Poecile montanus rhenanus/salicarius",42],["Blaumeise","Cyanistes caeruleus",42],["Kohlmeise","Parus major",42],["Beutelmeise","Remiz pendulinus",58],["Bartmeise","Panurus biarmicus",41],["Heidelerche","Lullula arborea",3],["Weissflügellerche","Alauda leucoptera",3],["Feldlerche","Alauda arvensis",3],["Haubenlerche","Galerida cristata",3],["Ohrenlerche","Eremophila alpestris",3],["Kurzzehenlerche","Calandrella brachydactyla",3],["Bergkalanderlerche","Melanocorypha bimaculata",3],["Kalanderlerche","Melanocorypha calandra",3],["Stummellerche","Alaudala rufescens",3],["Uferschwalbe","Riparia riparia",30],["Felsenschwalbe","Ptyonoprogne rupestris",30],["Rauchschwalbe","Hirundo rustica",30],["Mehlschwalbe","Delichon urbicum",30],["Rötelschwalbe","Cecropis rufula",30],["Seidensänger","Cettia cetti",14],["Schwanzmeise","Aegithalos caudatus",2],["Waldlaubsänger","Phylloscopus sibilatrix",49],["Berglaubsänger","Phylloscopus bonelli",49],["Tienschanlaubsänger","Phylloscopus humei",49],["Gelbbrauenlaubsänger","Phylloscopus inornatus",49],["Goldhähnchenlaubsänger","Phylloscopus proregulus",49],["Bartlaubsänger","Phylloscopus schwarzi",49],["Dunkellaubsänger","Phylloscopus fuscatus",49],["Fitis","Phylloscopus trochilus",49],["Zilpzalp","Phylloscopus collybita",49],["Zilpzalp (ssp. tristis), Taigazilpzalp","Phylloscopus collybita tristis",49],["Iberienzilpzalp","Phylloscopus ibericus",49],["Grünlaubsänger","Phylloscopus trochiloides",49],["Drosselrohrsänger","Acrocephalus arundinaceus",1],["Mariskenrohrsänger","Acrocephalus melanopogon",1],["Seggenrohrsänger","Acrocephalus paludicola",1],["Schilfrohrsänger","Acrocephalus schoenobaenus",1],["Feldrohrsänger","Acrocephalus agricola",1],["Buschrohrsänger","Acrocephalus dumetorum",1],["Teichrohrsänger","Acrocephalus scirpaceus",1],["Sumpfrohrsänger","Acrocephalus palustris",1],["Buschspötter","Iduna caligata",1],["Orpheusspötter","Hippolais polyglotta",1],["Gelbspötter","Hippolais icterina",1],["Schlagschwirl","Locustella fluviatilis",34],["Rohrschwirl","Locustella luscinioides",34],["Feldschwirl","Locustella naevia",34],["Zistensänger","Cisticola juncidis",18],["Mönchsgrasmücke","Sylvia atricapilla",65],["Gartengrasmücke","Sylvia borin",65],["Sperbergrasmücke","Curruca nisoria",65],["Klappergrasmücke","Curruca curruca",65],["Orpheusgrasmücke","Curruca hortensis",65],["Samtkopfgrasmücke","Curruca melanocephala",65],["Weissbartgrasmücke, unbestimmt","Curruca iberiae/cantillans/subalpina",65],["Dorngrasmücke","Curruca communis",65],["Brillengrasmücke","Curruca conspicillata",65],["Provencegrasmücke","Curruca undata",65],["Sommergoldhähnchen","Regulus ignicapilla",57],["Wintergoldhähnchen","Regulus regulus",57],["Zaunkönig","Troglodytes troglodytes",68],["Kleiber","Sitta europaea",60],["Mauerläufer","Tichodroma muraria",67],["Waldbaumläufer","Certhia familiaris",13],["Gartenbaumläufer","Certhia brachydactyla",13],["Rosenstar","Pastor roseus",63],["Star","Sturnus vulgaris",63],["Einfarbstar","Sturnus unicolor",63],["Schieferdrossel","Geokichla sibirica",69],["Singdrossel","Turdus philomelos",69],["Misteldrossel","Turdus viscivorus",69],["Rotdrossel","Turdus iliacus",69],["Amsel","Turdus merula",69],["Wacholderdrossel","Turdus pilaris",69],["Ringdrossel","Turdus torquatus",69],["Heckensänger","Cercotrichas galactotes",37],["Grauschnäpper","Muscicapa striata",37],["Rotkehlchen","Erithacus rubecula",37],["Weisskehlsänger","Irania gutturalis",37],["Sprosser","Luscinia luscinia",37],["Nachtigall","Luscinia megarhynchos",37],["Blaukehlchen","Luscinia svecica",37],["Zwergschnäpper","Ficedula parva",37],["Halbringschnäpper","Ficedula semitorquata",37],["Trauerschnäpper","Ficedula hypoleuca",37],["Halsbandschnäpper","Ficedula albicollis",37],["Hausrotschwanz","Phoenicurus ochruros",37],["Gartenrotschwanz","Phoenicurus phoenicurus",37],["Steinrötel","Monticola saxatilis",37],["Blaumerle","Monticola solitarius",37],["Braunkehlchen","Saxicola rubetra",37],["Schwarzkehlchen","Saxicola rubicola",37],["Steinschmätzer","Oenanthe oenanthe",37],["Wüstensteinschmätzer","Oenanthe deserti",37],["Mauren-/Balkansteinschmätzer","Oenanthe hispanica/melanoleuca",37],["Wasseramsel","Cinclus cinclus",17],["Steinsperling","Petronia petronia",44],["Schneesperling","Montifringilla nivalis",44],["Feldsperling","Passer montanus",44],["Weidensperling","Passer hispaniolensis",44],["Italiensperling","Passer italiae",44],["Haussperling","Passer domesticus",44],["Alpenbraunelle","Prunella collaris",53],["Heckenbraunelle","Prunella modularis",53],["Schafstelze","Motacilla flava",36],["Zitronenstelze","Motacilla citreola",36],["Gebirgsstelze","Motacilla cinerea",36],["Bachstelze","Motacilla alba",36],["Spornpieper","Anthus richardi",36],["Brachpieper","Anthus campestris",36],["Wiesenpieper","Anthus pratensis",36],["Baumpieper","Anthus trivialis",36],["Waldpieper","Anthus hodgsoni",36],["Rotkehlpieper","Anthus cervinus",36],["Bergpieper","Anthus spinoletta",36],["Buchfink","Fringilla coelebs",25],["Bergfink","Fringilla montifringilla",25],["Kernbeisser","Coccothraustes coccothraustes",25],["Hakengimpel","Pinicola enucleator",25],["Gimpel","Pyrrhula pyrrhula",25],["Wüstengimpel","Bucanetes githagineus",25],["Karmingimpel","Carpodacus erythrinus",25],["Grünfink","Chloris chloris",25],["Berghänfling","Linaria flavirostris",25],["Bluthänfling","Linaria cannabina",25],["Alpenbirkenzeisig","Acanthis flammea cabaret",25],["Fichtenkreuzschnabel","Loxia curvirostra",25],["Stieglitz","Carduelis carduelis",25],["Zitronenzeisig","Carduelis citrinella",25],["Girlitz","Serinus serinus",25],["Erlenzeisig","Spinus spinus",25],["Spornammer","Calcarius lapponicus",11],["Schneeammer","Plectrophenax nivalis",11],["Grauammer","Emberiza calandra",23],["Goldammer","Emberiza citrinella",23],["Fichtenammer","Emberiza leucocephalos",23],["Zippammer","Emberiza cia",23],["Ortolan","Emberiza hortulana",23],["Zaunammer","Emberiza cirlus",23],["Zwergammer","Emberiza pusilla",23],["Waldammer","Emberiza rustica",23],["Kappenammer","Emberiza melanocephala",23],["Rohrammer","Emberiza schoeniclus",23],["Singammer","Melospiza melodia",43]]; // Alle Arten der Vogelwarte (vogelwarte.ch): Name, wissenschaftlich, Familie
const VWFAM = [10, 20, 17, 18, 12, 8, 0, 2, 9, 23, 7, 31, 2, 22, 20, 7, 9, 26, 20, 4, 12, 16, 3, 31, 14, 30, 6, 7, 5, 7, 19, 8, 15, 8, 20, 12, 29, 25, 15, 5, 10, 17, 17, 31, 27, 9, 9, 1, 9, 20, 13, 6, 8, 28, 4, 5, 7, 21, 17, 7, 22, 8, 11, 23, 8, 20, 9, 22, 21, 24, 11, 12];
const vwNorm = x => String(x || '').trim().toLowerCase().replace(/ß/g, 'ss');
const VWN = new Map(VW.map(v => [vwNorm(v[0]), v])), VWL = new Map(VW.map(v => [vwNorm(v[1]), v]));
const vwFind = n => VWN.get(vwNorm(n)) || null, vwByLat = l => l ? VWL.get(vwNorm(l)) || null : null;
const VWSUG = VW.filter(v => !/unbestimmt|\/|\(/.test(v[0])).map(v => v[0]);
let BASE = [["Schnatterente","Mareca strepera"],["Stockente","Anas platyrhynchos"],["Kolbenente","Netta rufina"],["Tafelente","Aythya ferina"],["Reiherente","Aythya fuligula"],["Gänsesäger","Mergus merganser"],["Graugans","Anser anser"],["Höckerschwan","Cygnus olor"],["Haselhuhn","Tetrastes bonasia"],["Alpenschneehuhn","Lagopus muta"],["Auerhuhn","Tetrao urogallus"],["Birkhuhn","Lyrurus tetrix"],["Wachtel","Coturnix coturnix"],["Steinhuhn","Alectoris graeca"],["Rebhuhn","Perdix perdix"],["Ziegenmelker","Caprimulgus europaeus"],["Alpensegler","Tachymarptis melba"],["Mauersegler","Apus apus"],["Fahlsegler","Apus pallidus"],["Kuckuck","Cuculus canorus"],["Hohltaube","Columba oenas"],["Ringeltaube","Columba palumbus"],["Strassentaube","Columba livia f. domestica"],["Turteltaube","Streptopelia turtur"],["Türkentaube","Streptopelia decaocto"],["Wasserralle","Rallus aquaticus"],["Wachtelkönig","Crex crex"],["Tüpfelsumpfhuhn","Porzana porzana"],["Teichhuhn","Gallinula chloropus"],["Blässhuhn","Fulica atra"],["Kleines Sumpfhuhn","Zapornia parva"],["Zwergtaucher","Tachybaptus ruficollis"],["Haubentaucher","Podiceps cristatus"],["Schwarzhalstaucher","Podiceps nigricollis"],["Kiebitz","Vanellus vanellus"],["Flussregenpfeifer","Charadrius dubius"],["Waldschnepfe","Scolopax rusticola"],["Flussuferläufer","Actitis hypoleucos"],["Lachmöwe","Chroicocephalus ridibundus"],["Mittelmeermöwe","Larus michahellis"],["Flussseeschwalbe","Sterna hirundo"],["Weissstorch","Ciconia ciconia"],["Kormoran","Phalacrocorax carbo"],["Zwergdommel","Botaurus minutus"],["Graureiher","Ardea cinerea"],["Purpurreiher","Ardea purpurea"],["Wespenbussard","Pernis apivorus"],["Bartgeier","Gypaetus barbatus"],["Schlangenadler","Circaetus gallicus"],["Steinadler","Aquila chrysaetos"],["Sperber","Accipiter nisus"],["Habicht","Astur gentilis"],["Rotmilan","Milvus milvus"],["Schwarzmilan","Milvus migrans"],["Mäusebussard","Buteo buteo"],["Schleiereule","Tyto alba"],["Raufusskauz","Aegolius funereus"],["Sperlingskauz","Glaucidium passerinum"],["Steinkauz","Athene noctua"],["Zwergohreule","Otus scops"],["Waldohreule","Asio otus"],["Uhu","Bubo bubo"],["Waldkauz","Strix aluco"],["Wiedehopf","Upupa epops"],["Eisvogel","Alcedo atthis"],["Bienenfresser","Merops apiaster"],["Wendehals","Jynx torquilla"],["Dreizehenspecht","Picoides tridactylus"],["Mittelspecht","Dendrocoptes medius"],["Kleinspecht","Dryobates minor"],["Buntspecht","Dendrocopos major"],["Weissrückenspecht","Dendrocopos leucotos"],["Schwarzspecht","Dryocopus martius"],["Grünspecht","Picus viridis"],["Grauspecht","Picus canus"],["Turmfalke","Falco tinnunculus"],["Baumfalke","Falco subbuteo"],["Wanderfalke","Falco peregrinus"],["Pirol","Oriolus oriolus"],["Neuntöter","Lanius collurio"],["Eichelhäher","Garrulus glandarius"],["Elster","Pica pica"],["Tannenhäher","Nucifraga caryocatactes"],["Alpenkrähe","Pyrrhocorax pyrrhocorax"],["Alpendohle","Pyrrhocorax graculus"],["Dohle","Coloeus monedula"],["Saatkrähe","Corvus frugilegus"],["Rabenkrähe","Corvus corone"],["Nebelkrähe","Corvus cornix"],["Kolkrabe","Corvus corax"],["Tannenmeise","Periparus ater"],["Haubenmeise","Lophophanes cristatus"],["Sumpfmeise","Poecile palustris"],["Mönchsmeise","Poecile montanus"],["Blaumeise","Cyanistes caeruleus"],["Kohlmeise","Parus major"],["Bartmeise","Panurus biarmicus"],["Heidelerche","Lullula arborea"],["Feldlerche","Alauda arvensis"],["Uferschwalbe","Riparia riparia"],["Felsenschwalbe","Ptyonoprogne rupestris"],["Rauchschwalbe","Hirundo rustica"],["Mehlschwalbe","Delichon urbicum"],["Schwanzmeise","Aegithalos caudatus"],["Waldlaubsänger","Phylloscopus sibilatrix"],["Berglaubsänger","Phylloscopus bonelli"],["Fitis","Phylloscopus trochilus"],["Zilpzalp","Phylloscopus collybita"],["Drosselrohrsänger","Acrocephalus arundinaceus"],["Teichrohrsänger","Acrocephalus scirpaceus"],["Sumpfrohrsänger","Acrocephalus palustris"],["Orpheusspötter","Hippolais polyglotta"],["Gelbspötter","Hippolais icterina"],["Rohrschwirl","Locustella luscinioides"],["Feldschwirl","Locustella naevia"],["Mönchsgrasmücke","Sylvia atricapilla"],["Gartengrasmücke","Sylvia borin"],["Klappergrasmücke","Curruca curruca"],["Dorngrasmücke","Curruca communis"],["Sommergoldhähnchen","Regulus ignicapilla"],["Wintergoldhähnchen","Regulus regulus"],["Zaunkönig","Troglodytes troglodytes"],["Kleiber","Sitta europaea"],["Mauerläufer","Tichodroma muraria"],["Waldbaumläufer","Certhia familiaris"],["Gartenbaumläufer","Certhia brachydactyla"],["Star","Sturnus vulgaris"],["Singdrossel","Turdus philomelos"],["Misteldrossel","Turdus viscivorus"],["Amsel","Turdus merula"],["Wacholderdrossel","Turdus pilaris"],["Ringdrossel","Turdus torquatus"],["Grauschnäpper","Muscicapa striata"],["Rotkehlchen","Erithacus rubecula"],["Nachtigall","Luscinia megarhynchos"],["Blaukehlchen","Luscinia svecica"],["Trauerschnäpper","Ficedula hypoleuca"],["Halsbandschnäpper","Ficedula albicollis"],["Hausrotschwanz","Phoenicurus ochruros"],["Gartenrotschwanz","Phoenicurus phoenicurus"],["Steinrötel","Monticola saxatilis"],["Blaumerle","Monticola solitarius"],["Braunkehlchen","Saxicola rubetra"],["Schwarzkehlchen","Saxicola rubicola"],["Steinschmätzer","Oenanthe oenanthe"],["Wasseramsel","Cinclus cinclus"],["Schneesperling","Montifringilla nivalis"],["Feldsperling","Passer montanus"],["Italiensperling","Passer italiae"],["Haussperling","Passer domesticus"],["Alpenbraunelle","Prunella collaris"],["Heckenbraunelle","Prunella modularis"],["Schafstelze","Motacilla flava"],["Gebirgsstelze","Motacilla cinerea"],["Bachstelze","Motacilla alba"],["Brachpieper","Anthus campestris"],["Wiesenpieper","Anthus pratensis"],["Baumpieper","Anthus trivialis"],["Bergpieper","Anthus spinoletta"],["Buchfink","Fringilla coelebs"],["Kernbeisser","Coccothraustes coccothraustes"],["Gimpel","Pyrrhula pyrrhula"],["Karmingimpel","Carpodacus erythrinus"],["Grünfink","Chloris chloris"],["Bluthänfling","Linaria cannabina"],["Birkenzeisig","Acanthis flammea"],["Fichtenkreuzschnabel","Loxia curvirostra"],["Stieglitz","Carduelis carduelis"],["Zitronenzeisig","Carduelis citrinella"],["Girlitz","Serinus serinus"],["Erlenzeisig","Spinus spinus"],["Grauammer","Emberiza calandra"],["Goldammer","Emberiza citrinella"],["Zippammer","Emberiza cia"],["Zaunammer","Emberiza cirlus"],["Rohrammer","Emberiza schoeniclus"],["Bergfink","Fringilla montifringilla"],["Rotdrossel","Turdus iliacus"],["Silberreiher","Ardea alba"],["Krickente","Anas crecca"],["Pfeifente","Mareca penelope"],["Löffelente","Spatula clypeata"],["Schellente","Bucephala clangula"],["Knäkente","Spatula querquedula"],["Spiessente","Anas acuta"],["Bergente","Aythya marila"],["Moorente","Aythya nyroca"],["Zwergsäger","Mergellus albellus"],["Mittelsäger","Mergus serrator"],["Brandgans","Tadorna tadorna"],["Rohrweihe","Circus aeruginosus"],["Kornweihe","Circus cyaneus"],["Fischadler","Pandion haliaetus"],["Raubwürger","Lanius excubitor"],["Kranich","Grus grus"],["Bekassine","Gallinago gallinago"],["Grosser Brachvogel","Numenius arquata"],["Sturmmöwe","Larus canus"],["Schwarzkopfmöwe","Ichthyaetus melanocephalus"],["Alpenstrandläufer","Calidris alpina"]], uid = null, unsubs = [];
let stars = new Set(), photos = {}, custom = {}, sights = {}, filter = 'all', query = '', cur = null, sel = null, busy = false, view = 'fotos';
let ownOn = true, ownLayer = null, ornNone = false, ORN = null, oShow = 60, oMode = 'list', oRes = [], MAP = null, LAYERS = null, markers = null;

/* ---------- Login ---------- */
const AERR = {'auth/invalid-credential':'E-Mail oder Passwort ist falsch.','auth/wrong-password':'E-Mail oder Passwort ist falsch.','auth/user-not-found':'Kein Konto mit dieser E-Mail.','auth/email-already-in-use':'Mit dieser E-Mail gibt es schon ein Konto.','auth/weak-password':'Das Passwort braucht mindestens 6 Zeichen.','auth/invalid-email':'Die E-Mail-Adresse ist ungültig.','auth/too-many-requests':'Zu viele Versuche. Bitte kurz warten.','auth/network-request-failed':'Keine Internetverbindung.','auth/admin-restricted-operation':'Neue Konten sind deaktiviert.','auth/missing-password':'Bitte Passwort eingeben.','auth/user-disabled':'Dieses Konto ist gesperrt.'};
const aerr = e => AERR[e && e.code] || ('Fehler: ' + (e && (e.code || e.message) || 'unbekannt'));
$('#loginF').addEventListener('submit', async e => { e.preventDefault(); $('#lErr').textContent = '';
  const b = $('#lGo'); b.disabled = true; b.textContent = 'Anmelden …';
  try { await signInWithEmailAndPassword(auth, $('#lMail').value.trim().toLowerCase(), $('#lPw').value); $('#lPw').value = ''; toast('Erfolgreich angemeldet') }
  catch (er) { $('#lErr').textContent = aerr(er) }
  b.disabled = false; b.textContent = 'Anmelden' });
$('#lForgot').addEventListener('click', async () => { const m = $('#lMail').value.trim();
  if (!m) { $('#lErr').textContent = 'Gib zuerst deine E-Mail ein.'; return }
  try { await sendPasswordResetEmail(auth, m); $('#lErr').textContent = 'E-Mail zum Zurücksetzen wurde gesendet.' } catch (er) { $('#lErr').textContent = aerr(er) } });
$('#logout').addEventListener('click', async () => { await signOut(auth); toast('Abgemeldet') });

onAuthStateChanged(auth, user => {
  unsubs.forEach(u => u()); unsubs = []; photos = {}; custom = {}; sights = {};
  uid = user ? user.uid : null;
  $('#login').hidden = !!user; $('#app').hidden = !user; $('#login').style.display = user ? 'none' : ''; $('#app').style.display = user ? '' : 'none';
  if (!user) return;
  $('#who').innerHTML = ICON.check + ' Angemeldet als ' + esc(user.email || ''); $('#lErr').textContent = ''; note('');
  const base = `users/${uid}`;
  unsubs.push(onSnapshot(collection(fs, base, 'photos'), s => { const o = {}; s.forEach(d => { const n = norm(d.data()); if (n) o[d.id] = n }); photos = o; render(); midInfo(); if (cur && !busy) fillDetail(); if (view === 'sichtungen') { renderOrn(); renderSights() } if (view === 'info') renderInfo() }, e => note('Fotos konnten nicht geladen werden (' + e.code + ').')));
  unsubs.push(onSnapshot(collection(fs, base, 'species'), s => { const o = {}; s.forEach(d => { const v = d.data(); if (v && typeof v.name === 'string') o[d.id] = { name: v.name, lat: str(v.lat) } }); custom = o; fixCustom(); render() }));
  unsubs.push(onSnapshot(collection(fs, base, 'sightings'), s => { const o = {}; s.forEach(d => { const v = d.data(); if (v && typeof v.art === 'string') { const l = str(v.link); o[d.id] = { art: v.art, ort: str(v.ort), coord: str(v.coord), date: str(v.date), note: str(v.note), link: /^https:\/\//.test(l) ? l : '', at: +v.at || 0 } } }); sights = o; if (view === 'sichtungen') { renderSights(); drawOwn() } }));
  unsubs.push(onSnapshot(doc(fs, `users/${uid}/settings/stars`), d => { const v = d.data && d.data(); stars = new Set(v && Array.isArray(v.ids) ? v.ids.filter(x => typeof x === 'string').slice(0, 1000) : []); render(); if (cur) starUI() }, e => console.warn(e)));
  unsubs.push(onSnapshot(doc(fs, `users/${uid}/settings/main`), d => { const v = d.data && d.data(); if (v) { S = cleanS(v); try { localStorage.setItem('iSet', JSON.stringify(S)) } catch (e) {} if (view === 'info') renderInfo() } }, () => {}));
  render(); setView(location.hash.slice(1) || S.start); loadOrn();
});
function note(t) { $('#note').textContent = t }
function toast(msg, ms = 2600) { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t) }
  t.innerHTML = ICON.check + ' ' + esc(msg); t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms) }

function toastErr(msg) { let t = document.getElementById('toastE'); if (!t) { t = document.createElement('div'); t.id = 'toastE'; t.setAttribute('role', 'alert'); document.body.appendChild(t); t.addEventListener('click', () => t.classList.remove('on')) }
  t.innerHTML = `<b>!</b><span>${esc(msg)}</span><small>Antippen zum Schliessen</small>`; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 12000) }
/* ---------- Fotoliste ---------- */
function norm(d) {
  if (!d || !Array.isArray(d.items)) return null;
  const items = d.items.filter(x => x && typeof x.id === 'string' && typeof x.url === 'string' && /^https:\/\//.test(x.url)).map(x => ({ id: x.id, url: x.url, thumbUrl: str(x.thumbUrl), path: str(x.path), thumbPath: str(x.thumbPath), midUrl: str(x.midUrl), midPath: str(x.midPath), date: str(x.date), place: str(x.place), note: str(x.note), size: +x.size || 0, w: +x.w || 0, h: +x.h || 0, file: str(x.file), at: +x.at || 0 }));
  return items.length ? { name: str(d.name), cover: str(d.cover), items } : null;
}
const safeUrl = u => /^https:\/\//.test(u) ? u : '';
const full = it => safeUrl(it.url);
const thumb = it => safeUrl(it.thumbUrl) || full(it);
const mid = it => safeUrl(it.midUrl) || full(it);
const coverOf = p => p && (p.items.find(x => x.id === p.cover) || p.items[0]);

function species() {
  const list = BASE.map(([n, l]) => ({ id: slug(n), name: n, lat: l, own: false }));
  for (const [id, c] of Object.entries(custom)) list.push({ id, name: c.name, lat: c.lat || (vwFind(c.name) || [])[1] || '', own: true });
  const ids = new Set(list.map(s => s.id));
  for (const [id, p] of Object.entries(photos)) if (!ids.has(id)) list.push({ id, name: p.name || id, lat: (vwFind(p.name) || [])[1] || '', own: true });
  return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
const GROUPS = ["Enten, Gänse & Schwäne", "Hühnervögel", "Nachtschwalben & Segler", "Kuckucke", "Tauben", "Rallen, Kraniche & Trappen", "Lappentaucher & Seetaucher", "Watvögel", "Möwen, Seeschwalben & Seevögel", "Störche, Reiher & Verwandte", "Greifvögel", "Eulen", "Wiedehopf, Eisvogel & Bienenfresser", "Spechte", "Falken", "Pirol & Würger", "Rabenvögel", "Meisen", "Lerchen", "Schwalben", "Laubsänger, Rohrsänger & Grasmücken", "Goldhähnchen & Zaunkönig", "Kleiber, Mauerläufer & Baumläufer", "Stare & Seidenschwanz", "Drosseln", "Schnäpper, Rotschwänze & Schmätzer", "Wasseramsel", "Sperlinge", "Braunellen", "Stelzen & Pieper", "Finken", "Ammern"], GENUS = {"Mareca":0,"Anas":0,"Netta":0,"Aythya":0,"Mergus":0,"Anser":0,"Cygnus":0,"Spatula":0,"Bucephala":0,"Mergellus":0,"Tadorna":0,"Clangula":0,"Melanitta":0,"Somateria":0,"Tetrastes":1,"Lagopus":1,"Tetrao":1,"Lyrurus":1,"Coturnix":1,"Alectoris":1,"Perdix":1,"Phasianus":1,"Caprimulgus":2,"Tachymarptis":2,"Apus":2,"Cuculus":3,"Columba":4,"Streptopelia":4,"Rallus":5,"Crex":5,"Porzana":5,"Gallinula":5,"Fulica":5,"Zapornia":5,"Grus":5,"Tachybaptus":6,"Podiceps":6,"Gavia":6,"Vanellus":7,"Charadrius":7,"Scolopax":7,"Actitis":7,"Gallinago":7,"Lymnocryptes":7,"Numenius":7,"Calidris":7,"Tringa":7,"Pluvialis":7,"Limosa":7,"Philomachus":7,"Chroicocephalus":8,"Larus":8,"Sterna":8,"Ichthyaetus":8,"Hydrocoloeus":8,"Chlidonias":8,"Ciconia":9,"Phalacrocorax":9,"Microcarbo":9,"Botaurus":9,"Ixobrychus":9,"Ardea":9,"Egretta":9,"Nycticorax":9,"Pernis":10,"Gypaetus":10,"Circaetus":10,"Aquila":10,"Accipiter":10,"Astur":10,"Milvus":10,"Buteo":10,"Circus":10,"Pandion":10,"Haliaeetus":10,"Hieraaetus":10,"Tyto":11,"Aegolius":11,"Glaucidium":11,"Athene":11,"Otus":11,"Asio":11,"Bubo":11,"Strix":11,"Upupa":12,"Alcedo":12,"Merops":12,"Coracias":12,"Jynx":13,"Picoides":13,"Dendrocoptes":13,"Dryobates":13,"Dendrocopos":13,"Dryocopus":13,"Picus":13,"Falco":14,"Oriolus":15,"Lanius":15,"Garrulus":16,"Pica":16,"Nucifraga":16,"Pyrrhocorax":16,"Coloeus":16,"Corvus":16,"Periparus":17,"Lophophanes":17,"Poecile":17,"Cyanistes":17,"Parus":17,"Panurus":17,"Aegithalos":17,"Remiz":17,"Lullula":18,"Alauda":18,"Galerida":18,"Eremophila":18,"Riparia":19,"Ptyonoprogne":19,"Hirundo":19,"Delichon":19,"Phylloscopus":20,"Acrocephalus":20,"Hippolais":20,"Locustella":20,"Sylvia":20,"Curruca":20,"Cettia":20,"Cisticola":20,"Regulus":21,"Troglodytes":21,"Nannus":21,"Sitta":22,"Tichodroma":22,"Certhia":22,"Sturnus":23,"Turdus":24,"Muscicapa":25,"Erithacus":25,"Luscinia":25,"Ficedula":25,"Phoenicurus":25,"Monticola":25,"Saxicola":25,"Oenanthe":25,"Cinclus":26,"Montifringilla":27,"Passer":27,"Prunella":28,"Motacilla":29,"Anthus":29,"Fringilla":30,"Coccothraustes":30,"Pyrrhula":30,"Carpodacus":30,"Chloris":30,"Linaria":30,"Acanthis":30,"Loxia":30,"Carduelis":30,"Serinus":30,"Spinus":30,"Emberiza":31,"Schoeniclus":31,"Calcarius":31,"Plectrophenax":31};
const groupOf = s => { const g = GENUS[(s.lat || '').split(/\s+/)[0]]; if (g != null) return g; const v = vwFind(s.name) || vwByLat(s.lat); return v ? VWFAM[v[2]] : GROUPS.length };
let vset = { sort: 'abc', cols: 'auto' }, visOrder = [];
try { const v = JSON.parse(localStorage.getItem('fView') || 'null'); if (v) vset = { sort: v.sort === 'grp' ? 'grp' : 'abc', cols: ['auto', '2', '3', '4', '5', '6'].includes(String(v.cols)) ? String(v.cols) : 'auto' } } catch (e) {}
/* Unscharfe Suche: erkennt Tippfehler (vertauschte, fehlende oder falsche Buchstaben) */
const fzNorm = x => String(x || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
const fzMax = n => n <= 3 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3;
// kleinste Anzahl Änderungen, damit q irgendwo in t vorkommt (Damerau/Sellers)
function fzDist(q, t) {
  const m = q.length, n = t.length; if (!m) return 0;
  let p2 = new Array(n + 1).fill(0), p1 = new Array(n + 1).fill(0), c;
  for (let i = 1; i <= m; i++) { c = new Array(n + 1); c[0] = i;
    for (let j = 1; j <= n; j++) { const k = q[i - 1] === t[j - 1] ? 0 : 1;
      let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + k);
      if (i > 1 && j > 1 && q[i - 1] === t[j - 2] && q[i - 2] === t[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v }
    p2 = p1; p1 = c }
  return Math.min(...p1);
}
// 0 = enthält den Suchtext, 1+ = ähnlich (Anzahl Tippfehler), -1 = passt nicht
function fzScore(q, ...texts) {
  const nq = fzNorm(q); if (!nq) return 0; let best = -1;
  for (const t of texts) { const nt = fzNorm(t); if (!nt) continue;
    if (nt.includes(nq) || nt.replace(/ /g, '').includes(nq.replace(/ /g, ''))) return 0;
    const d = fzDist(nq.replace(/ /g, ''), nt.replace(/ /g, '')); if (d <= fzMax(nq.length) && (best < 0 || d < best)) best = d }
  return best;
}
const fzTie = (q, n) => { const a = fzNorm(q), b = fzNorm(n); return (b.startsWith(a.slice(0, 2)) ? 0 : 2) + (b.split(' ').some(w => w.startsWith(a.slice(0, 2))) ? 0 : 1) };
function render() {
  const all = species(), done = all.filter(s => photos[s.id]).length;
  const nPh = Object.values(photos).reduce((a, p) => a + p.items.length, 0);
  $('#cnt').textContent = done + ' / ' + all.length;
  $('#pct').textContent = 'Arten fotografiert · ' + (all.length ? Math.round(done / all.length * 100) : 0) + ' % · ' + nPh + ' Fotos';
  $('#barI').style.width = (all.length ? done / all.length * 100 : 0) + '%';
  const q = query.trim().toLowerCase();
  const base = all.filter(s => filter === 'all' || (filter === 'star' ? stars.has(s.id) : (filter === 'done') === !!photos[s.id]));
  let vis = base, fuzzy = false;
  if (q) { const sc = new Map(base.map(s => [s.id, fzScore(q, s.name, s.lat)]));
    vis = base.filter(s => sc.get(s.id) === 0);
    if (!vis.length) { vis = base.filter(s => sc.get(s.id) > 0).sort((a, b) => sc.get(a.id) - sc.get(b.id) || fzTie(q, a.name) - fzTie(q, b.name) || a.name.localeCompare(b.name, 'de')); fuzzy = vis.length > 0 } }
  $('#starBar').hidden = filter !== 'star'; if (filter === 'star') { const n = all.filter(s => stars.has(s.id)).length; $('#starTxt').textContent = n ? `${n} ${n === 1 ? 'Art' : 'Arten'} auf deiner Merkliste` : 'Deine Merkliste ist leer. Tippe bei einer Art auf den Stern, um sie hier zu sammeln.'; $('#starClear').hidden = !n }
  $('#fzNote').hidden = !fuzzy; if (fuzzy) $('#fzNote').textContent = `Keine Art heisst genau «${query.trim()}». Meintest du:`;
  const card = s => { const p = photos[s.id], c = coverOf(p), n = p ? p.items.length : 0;
    const st = stars.has(s.id);
    return `<button class="sp${p ? ' done' : ''}${st ? ' starred' : ''}" data-id="${esc(s.id)}"><span class="star" data-star="${esc(s.id)}" aria-label="${st ? 'Von der Merkliste entfernen' : 'Auf die Merkliste'}" title="${st ? 'Von der Merkliste entfernen' : 'Auf die Merkliste'}">${STAR}</span><div class="ph">${c ? `<img loading="lazy" alt="" src="${esc(thumb(c))}">` : BIRD}${n > 1 ? `<span class="nb">${n}<i> Fotos</i></span>` : ''}</div><div class="t"><b>${esc(s.name)}</b><em>${esc(s.lat)}</em></div></button>` };
  const g = $('#grid'); g.className = 'grid' + (vset.cols !== 'auto' ? ' c' + vset.cols : '');
  if (vset.sort === 'grp') {
    const by = new Map(); for (const s of vis) { const k = groupOf(s); (by.get(k) || by.set(k, []).get(k)).push(s) }
    g.innerHTML = [...by.keys()].sort((a, b) => a - b).map(k => { const l = by.get(k), all2 = all.filter(s => groupOf(s) === k), d = all2.filter(s => photos[s.id]).length;
      return `<h3 class="grp">${esc(GROUPS[k] || 'Weitere Arten')}<span>${d} / ${all2.length}</span></h3>` + l.map(card).join('') }).join('');
  } else g.innerHTML = vis.map(card).join('');
  visOrder = [...g.querySelectorAll('.sp[data-id]')].map(e => e.dataset.id);
  $('#none').hidden = vis.length > 0;
}
function openSp(id) {
  const s = species().find(x => x.id === id); if (!s) return; cur = s;
  const c = coverOf(photos[id]); sel = c ? c.id : null;
  $('#dName').textContent = s.name; $('#dLat').textContent = s.lat; $('#dEdit').hidden = !s.own; starUI(); $('#eF').hidden = true; $('#dHead').hidden = false;
  $('#busy').textContent = ''; fillDetail(); $('#ov').classList.add('on'); showUpErr(id); if (upRun) upUI(upJob, upPct);
}
function fillDetail() {
  if (!cur) return; const p = photos[cur.id];
  const it = p && (p.items.find(x => x.id === sel) || coverOf(p)); sel = it ? it.id : null;
  showBig(it);
  $('#strip').innerHTML = p && p.items.length > 1 ? p.items.map(x => `<button data-p="${esc(x.id)}" aria-pressed="${x.id === sel}" aria-label="Foto ansehen"><img alt="" loading="lazy" src="${esc(thumb(x))}">${x.id === (p.cover || p.items[0].id) ? `<i>${ICON.star}</i>` : ''}</button>`).join('') : '';
  $('#upTxt').textContent = p ? 'Weitere Fotos hochladen' : 'Fotos hochladen';
  $('#delSp').hidden = !cur.own; $('#meta').hidden = !it;
  if (it) {
    $('#mDate').value = it.date; $('#mPlace').value = it.place; $('#mNote').value = it.note; $('#orig').href = full(it);
    const isCover = it.id === (p.cover || p.items[0].id); $('#mkCover').disabled = isCover; $('#mkCover').innerHTML = isCover ? ICON.star + ' Titelbild' : 'Als Titelbild';
    $('#info').textContent = [it.w && it.h ? it.w + ' × ' + it.h + ' px' : '', it.size ? (it.size / 1048576).toFixed(1) + ' MB' : '', it.file].filter(Boolean).join(' · ');
    { const c = parseCo(it.place); $('#info').innerHTML = esc($('#info').textContent) + (c ? ` · <a href="${esc(gmaps(c[0], c[1]))}" target="_blank" rel="noopener">Ort in Google Maps ${ICON.ext}</a> · <a href="${esc(topo(c[0], c[1]))}" target="_blank" rel="noopener">swisstopo ${ICON.ext}</a>` : '') }
    $('#delPhoto').dataset.armed = ''; $('#delPhoto').textContent = 'Foto entfernen'; $('#metaOk').classList.remove('on');
  }
}
// Zuerst das kleine Vorschaubild (sofort da), dann das scharfe Bild nachladen
let bigTok = 0;
const preloaded = new Map();
function preload(u) { if (!u || preloaded.has(u)) return preloaded.get(u); const i = new Image(); i.decoding = 'async'; const pr = new Promise(r => { i.onload = () => r(true); i.onerror = () => r(false) }); i.src = u; preloaded.set(u, pr); if (preloaded.size > 30) preloaded.delete(preloaded.keys().next().value); return pr }
function showBig(it) {
  const box = $('#dBig'), tok = ++bigTok;
  if (!it) { box.innerHTML = BIRD; return }
  const lo = safeUrl(it.thumbUrl), hi = mid(it);
  const pp = photos[cur.id], n = pp ? pp.items.length : 0, k = pp ? pp.items.findIndex(x => x.id === it.id) : 0;
  const nav = n > 1 ? `<button class="nav prev" data-nav="-1" aria-label="Vorheriges Foto"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><button class="nav next" data-nav="1" aria-label="Nächstes Foto"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button><span class="pcount">${k + 1} / ${n}</span>` : '';
  box.innerHTML = `<img class="lo" draggable="false" alt="Foto: ${esc(cur.name)}" src="${esc(lo || hi)}"><span class="hiwait" aria-hidden="true"></span>${nav}`;
  if (slideDir) { const im = box.querySelector('img'); im.style.transition = 'none'; im.style.transform = `translateX(${slideDir > 0 ? 40 : -40}%)`; im.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => { im.style.transition = 'transform .2s ease-out, opacity .2s, filter .35s'; im.style.transform = ''; im.style.opacity = '' })); slideDir = 0 }
  if (!lo || lo === hi) { box.querySelector('img').classList.remove('lo'); box.querySelector('.hiwait').remove(); return }
  preload(hi).then(ok => { if (tok !== bigTok) return; const img = box.querySelector('img'), w = box.querySelector('.hiwait'); if (w) w.remove(); if (!ok || !img) return; img.src = hi; img.classList.remove('lo');
    const p = cur && photos[cur.id]; if (!p) return; const k = p.items.findIndex(x => x.id === it.id);
    [p.items[k + 1], p.items[k - 1]].forEach(x => x && preload(mid(x))) });
}
function stepPhoto(d) {
  if (!cur || !photos[cur.id]) return; const it = photos[cur.id].items; if (it.length < 2) return;
  const i = it.findIndex(x => x.id === sel); sel = it[(i + d + it.length) % it.length].id; fillDetail();
}
// Blättern: Wischen (Finger, Maus), Trackpad seitwärts, Pfeile im Bild, Pfeiltasten
let slideDir = 0;
function navPhoto(d) {
  if (!cur || !photos[cur.id] || photos[cur.id].items.length < 2) return;
  const img = $('#dBig img');
  if (img) { img.style.transition = 'transform .18s ease-in, opacity .18s'; img.style.transform = `translateX(${d > 0 ? -40 : 40}%)`; img.style.opacity = '0' }
  slideDir = d; setTimeout(() => stepPhoto(d), img ? 170 : 0);
}
// Zur nächsten / vorherigen Art (Reihenfolge wie in der Fotoliste)
let spDir = 0;
function navSpecies(d) {
  if (!cur || !$('#ov').classList.contains('on')) return;
  const order = visOrder.includes(cur.id) ? visOrder : species().map(s => s.id); if (order.length < 2) return;
  const i = order.indexOf(cur.id), next = order[(i + d + order.length) % order.length];
  const sh = $('#ov .sheet'); spDir = d;
  sh.style.transition = 'transform .16s ease-in, opacity .16s'; sh.style.transform = `translateX(${d > 0 ? -30 : 30}%)`; sh.style.opacity = '0';
  setTimeout(() => { sel = null; openSp(next); sh.scrollTop = 0; sh.style.transition = 'none'; sh.style.transform = `translateX(${d > 0 ? 30 : -30}%)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { sh.style.transition = 'transform .2s ease-out, opacity .2s'; sh.style.transform = ''; sh.style.opacity = '' })) }, 160);
}
// Wischen über das ganze Fenster: links = nächste Art, rechts = vorherige Art
{
  const sh = $('#ov .sheet'), ov = $('#ov'); let st0 = null, swiped = 0;
  const skip = t => t.closest('input,textarea,select,.strip,.sug,.spnav');
  ov.addEventListener('pointerdown', e => { if (e.button > 0 || skip(e.target)) return; st0 = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, h: null } });
  ov.addEventListener('pointermove', e => {
    if (!st0 || e.pointerId !== st0.id) return; const dx = e.clientX - st0.x, dy = e.clientY - st0.y;
    if (st0.h == null && Math.hypot(dx, dy) > 10) { st0.h = Math.abs(dx) > Math.abs(dy) * 1.2; if (st0.h) try { ov.setPointerCapture(e.pointerId) } catch (er) {} }
    if (st0.h) { sh.style.transition = 'none'; sh.style.transform = `translateX(${dx * .8}px)`; sh.style.opacity = String(Math.max(.4, 1 - Math.abs(dx) / 600)) }
  });
  const reset = () => { sh.style.transition = 'transform .2s ease-out, opacity .2s'; sh.style.transform = ''; sh.style.opacity = '' };
  ov.addEventListener('pointerup', e => { if (!st0 || e.pointerId !== st0.id) return; const dx = e.clientX - st0.x, dt = Date.now() - st0.t, h = st0.h; st0 = null; if (h) swiped = Date.now();
    if (h && (Math.abs(dx) > Math.min(100, sh.clientWidth * .22) || (Math.abs(dx) > 40 && dt < 300))) navSpecies(dx < 0 ? 1 : -1); else reset() });
  ov.addEventListener('pointercancel', () => { st0 = null; reset() });
  // iOS: seitliches Wischen nicht als Scrollen behandeln
  let tx = 0, ty = 0, tk = false;
  ov.addEventListener('touchstart', e => { tk = !skip(e.target); tx = e.touches[0].clientX; ty = e.touches[0].clientY }, { passive: true });
  ov.addEventListener('touchmove', e => { if (!tk) return; const dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty; if (Math.abs(dx) > Math.abs(dy) * 1.2 && e.cancelable) e.preventDefault() }, { passive: false });
  // Nach einem Wischen keinen Klick auslösen (sonst würde sich das Fenster schliessen)
  ov.addEventListener('click', e => { if (Date.now() - swiped < 400) { e.stopImmediatePropagation(); e.preventDefault() } }, true);
  // Trackpad: Zwei-Finger-Wischen seitwärts
  let acc = 0, lock = 0;
  ov.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); if (Date.now() < lock) return; acc += e.deltaX;
    if (Math.abs(acc) > 80) { navSpecies(acc > 0 ? 1 : -1); acc = 0; lock = Date.now() + 700 } }, { passive: false });
  $('#dBig').addEventListener('dragstart', e => e.preventDefault());
  $('#dBig').addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b) { e.stopPropagation(); navPhoto(+b.dataset.nav) } });
  $('#spPrev').addEventListener('click', () => navSpecies(-1));
  $('#spNext').addEventListener('click', () => navSpecies(1));
}
function closeAll() { $('#ov').classList.remove('on'); $('#ov2').classList.remove('on'); cur = null; sel = null; pend = null; bigTok++ }

function loadImg(b) { return new Promise((res, rej) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => res({ i, u }); i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Bildformat wird nicht unterstützt')) }; i.src = u }) }
function toJpeg(img, max, q) { return new Promise((res, rej) => { const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error('Umwandlung fehlgeschlagen')), 'image/jpeg', q) }) }
// Liest Aufnahmedatum und GPS-Ort aus den EXIF-Daten eines JPEG-Fotos
async function exifInfo(f) {
  const out = { date: '', lat: null, lon: null };
  try {
    const buf = await f.slice(0, 262144).arrayBuffer(), v = new DataView(buf);
    let o = 2;
    if (v.getUint16(0) === 0xFFD8) {
      while (o + 4 < v.byteLength) { const mk = v.getUint16(o), len = v.getUint16(o + 2);
        if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { o += 10; break }
        if ((mk & 0xFF00) !== 0xFF00) { o = -1; break } o += 2 + len }
    } else o = -1;
    if (o > 0 && o < v.byteLength) {
      const le = v.getUint16(o) === 0x4949, u16 = x => v.getUint16(o + x, le), u32 = x => v.getUint32(o + x, le);
      const ifd = at => { const t = {}, n = u16(at); for (let i = 0; i < n; i++) { const e = at + 2 + i * 12; t[u16(e)] = { type: u16(e + 2), cnt: u32(e + 4), off: e + 8 } } return t };
      const ascii = e => { const p = e.cnt > 4 ? u32(e.off) : e.off - o; let r = ''; for (let i = 0; i < e.cnt - 1; i++) r += String.fromCharCode(v.getUint8(o + p + i)); return r };
      const rat3 = e => { const p = u32(e.off); let r = 0; for (let i = 0; i < 3; i++) { const a = u32(p + i * 8), b = u32(p + i * 8 + 4); r += (b ? a / b : 0) / 60 ** i } return r };
      const i0 = ifd(u32(4));
      if (i0[0x8769]) { const ex = ifd(u32(i0[0x8769].off)), d = ex[0x9003] || ex[0x9004]; if (d) { const m = ascii(d).match(/^(\d{4}):(\d{2}):(\d{2})/); if (m && +m[1] > 1990) out.date = `${m[1]}-${m[2]}-${m[3]}` } }
      if (!out.date && i0[0x0132]) { const m = ascii(i0[0x0132]).match(/^(\d{4}):(\d{2}):(\d{2})/); if (m && +m[1] > 1990) out.date = `${m[1]}-${m[2]}-${m[3]}` }
      if (i0[0x8825]) { const g = ifd(u32(i0[0x8825].off));
        if (g[2] && g[4]) { let la = rat3(g[2]), lo = rat3(g[4]);
          if (g[1] && ascii({ ...g[1], cnt: 2 }) === 'S') la = -la; if (g[3] && ascii({ ...g[3], cnt: 2 }) === 'W') lo = -lo;
          if (la && lo && Math.abs(la) <= 90 && Math.abs(lo) <= 180) { out.lat = +la.toFixed(5); out.lon = +lo.toFixed(5) } } }
    }
  } catch (e) {}
  if (!out.date) { try { const t = new TextDecoder('latin1').decode(await f.slice(0, 131072).arrayBuffer()); const m = t.match(/(\d{4}):(\d{2}):(\d{2}) \d{2}:\d{2}:\d{2}/); if (m && +m[1] > 1990) out.date = m[1] + '-' + m[2] + '-' + m[3] } catch (e) {} }
  if (!out.date) out.date = new Date(f.lastModified || Date.now()).toLocaleDateString('sv-SE');
  return out;
}
let pend = null; // Angaben aus einer eigenen Sichtung für das nächste Hochladen
// Hochladen mit Wächter: Bleibt der Fortschritt 45 s stehen, wird neu gestartet (max. 3 Versuche)
const liveTasks = new Map(); // Upload → Zeitpunkt des letzten Fortschritts
function putOnce(path, blob, onP) {
  return new Promise((res, rej) => {
    const t = uploadBytesResumable(sref(st, path), blob, { contentType: blob.type || 'image/jpeg', cacheControl: 'public,max-age=31536000' });
    let done = false; const live = { last: Date.now() }; liveTasks.set(t, live);
    const wd = setInterval(() => { if (!done && document.visibilityState === 'visible' && Date.now() - live.last > 45000) { done = true; clearInterval(wd); liveTasks.delete(t); try { t.cancel() } catch (e) {} rej(Object.assign(new Error('Verbindung unterbrochen'), { stalled: true })) } }, 5000);
    t.on('state_changed', x => { live.last = Date.now(); onP && onP(x.totalBytes ? x.bytesTransferred / x.totalBytes : 0) },
      e => { if (done) return; done = true; clearInterval(wd); liveTasks.delete(t); rej(e) },
      async () => { if (done) return; clearInterval(wd); liveTasks.delete(t);
        try { const u = await withTimeout(getDownloadURL(t.snapshot.ref), 30000); done = true; res(u) } catch (e) { done = true; rej(Object.assign(e, { stalled: true })) } });
  });
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('Zeitüberschreitung')), ms))]);
async function put(path, blob, onP) {
  for (let k = 1; ; k++) {
    try { return await putOnce(path, blob, onP) }
    catch (e) {
      // Abgelaufene Anmeldung: Ausweis frisch holen und nochmals versuchen
      if (/unauthorized|unauthenticated/.test(e && e.code || '') && k === 1 && auth.currentUser && online()) { try { await auth.currentUser.getIdToken(true); continue } catch (er) {} }
      const retry = e && (e.stalled || /retry-limit|unknown|network/i.test(e.code || '')) && k < 3 && online();
      if (!retry) throw e; await new Promise(r => setTimeout(r, 2000 * k)) }
  }
}
// Zurück in der App: hängende Uploads sofort weiterlaufen lassen
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') for (const [t, live] of liveTasks) { live.last = Date.now(); try { t.resume() } catch (e) {} } });
const savePh = (id, p) => p && p.items.length ? setDoc(doc(fs, `users/${uid}/photos/${id}`), { name: p.name, cover: p.cover, items: p.items }) : deleteDoc(doc(fs, `users/${uid}/photos/${id}`));

// Verständliche Fehlermeldungen beim Hochladen
function upErrText(e, f) {
  const c = (e && e.code) || '', m = (e && e.message) || '';
  if (f && f.size >= 40 * 1048576) return `Datei zu gross (${Math.round(f.size / 1048576)} MB, erlaubt sind 40 MB)`;
  if (/unauthorized/.test(c)) return f && f.type && !/^image\//.test(f.type) ? 'kein Bildformat' : 'keine Berechtigung – bitte ab- und wieder anmelden';
  if (/unauthenticated/.test(c)) return 'nicht angemeldet – bitte neu anmelden';
  if (/quota/.test(c)) return 'Speicherplatz bei Firebase voll';
  if (/retry-limit|canceled/.test(c) || /unterbrochen|Zeitüberschreitung|network|Failed to fetch/i.test(m)) return 'Verbindung unterbrochen – bitte im WLAN oder mit besserem Empfang nochmals versuchen';
  if (/Bildformat/.test(m)) return 'Bildformat wird nicht unterstützt';
  return c || m || 'unbekannter Fehler';
}
// Antwort des Servers (hilft bei der Fehlersuche)
function srvMsg(e) { try { const r = e && e.customData && e.customData.serverResponse; if (!r) return ''; let m = r; try { const j = JSON.parse(r); m = (j.error && (j.error.message || j.error.status)) || r } catch (x) {} return ' – Server: ' + String(m).replace(/\s+/g, ' ').slice(0, 160) } catch (x) { return '' } }
const upErrBy = {}; // Fehler pro Art, damit sie beim Öffnen der Art sichtbar sind
function showUpErr(id) { const l = upErrBy[id]; if (!l || !l.length) return;
  $('#busy').innerHTML = `<span class="errtxt">Nicht hochgeladen:</span> ${l.map(x => esc(x)).join(' · ')}`; }
// Hochladen im Hintergrund: Warteschlange, die App bleibt bedienbar
const upQ = []; let upRun = false, upDone = 0, upTotal = 0, upErr = [], upJob = null, upPct = 0;
function upUI(job, pct) {
  upJob = job; upPct = pct || 0;
  const pill = $('#upPill'), n = Math.min(upDone + 1, upTotal);
  if (!upRun) { pill.hidden = true; $('#prog').hidden = true; return }
  pill.hidden = false;
  $('#upTxt2').textContent = `Foto ${n} von ${upTotal} wird hochgeladen · ${job ? job.s.name : ''}`;
  $('#upBar').style.width = Math.round(((upDone + (pct || 0)) / upTotal) * 100) + '%';
  const here = cur && job && cur.id === job.s.id;
  $('#prog').hidden = !here; if (here) { $('#progI').style.width = Math.round((pct || 0) * 100) + '%'; $('#busy').textContent = `Foto ${n} von ${upTotal} wird hochgeladen … Du kannst das Fenster schliessen, das Hochladen läuft weiter.` }
}
function upload(files) {
  if (!cur || !files.length) return;
  if (!online()) { $('#busy').textContent = 'Fotos hochladen braucht Internet. Versuche es wieder, wenn du Netz hast.'; return }
  const s = cur, pd = pend && pend.sp === s.id ? pend : null; pend = null;
  delete upErrBy[s.id];
  for (const f of files) upQ.push({ s, f, pd });
  upTotal += files.length; upUI(null, 0);
  if (!upRun) runUploads();
}
async function runUploads() {
  upRun = true; let okNames = [];
  while (upQ.length) {
    const job = upQ.shift(), { s, f, pd } = job; upUI(job, 0);
    try {
      if (f.size >= 40 * 1048576) throw new Error('zu gross');
      const ex = await exifInfo(f); let w = 0, h = 0, tb = null, md = null;
      const date = pd && pd.date ? pd.date : ex.date, gps = ex.lat != null ? ex.lat.toFixed(5) + ', ' + ex.lon.toFixed(5) : '';
      const place = pd ? [pd.ort, pd.co || gps].filter(Boolean).join(' · ') : gps;
      try { const { i, u } = await loadImg(f); w = i.naturalWidth; h = i.naturalHeight; tb = await toJpeg(i, 640, .82); if (Math.max(w, h) > 2400) md = await toJpeg(i, 2048, .86); URL.revokeObjectURL(u) } catch (e) {}
      const id = newId(), ext = (f.name.match(/\.(jpe?g|png|heic|heif|webp)$/i) || ['', 'jpg'])[1].toLowerCase(), base = `users/${uid}/photos/${s.id}/${id}`;
      const path = `${base}.${ext}`, tpath = `${base}_thumb.jpg`, mpath = `${base}_mid.jpg`;
      const thumbUrl = tb ? await put(tpath, tb) : '';
      const midUrl = md ? await put(mpath, md) : '';
      const url = await put(path, f, p => upUI(job, .05 + p * .9));
      const it = { id, url, thumbUrl, midUrl, path, thumbPath: tb ? tpath : '', midPath: md ? mpath : '', date, place: place.slice(0, 120), note: pd && pd.note ? pd.note.slice(0, 1000) : '', size: f.size, w, h, file: f.name.slice(0, 120), at: Date.now() };
      const p = photos[s.id] ? { ...photos[s.id], items: [...photos[s.id].items] } : { name: s.name, cover: id, items: [] };
      p.items.push(it); if (!p.cover) p.cover = id;
      photos[s.id] = p; bg(savePh(s.id, p)); okNames.push(s.name);
      if (cur && cur.id === s.id) { sel = id; fillDetail() } render();
      if (tb) preloaded.set(thumbUrl, Promise.resolve(true));
    } catch (e) { const t = `${f.name || 'Foto'}: ${upErrText(e, f)} [${f.type || 'ohne Typ'}, ${(f.size / 1048576).toFixed(1)} MB${e && e.code ? ', ' + e.code : ''}]${srvMsg(e)}`; upErr.push({ sp: s, t }); (upErrBy[s.id] = upErrBy[s.id] || []).push(t) }
    upDone++;
  }
  upRun = false; upUI(null, 0);
  const n = okNames.length, names = [...new Set(okNames)];
  if (n) toast(`${n === 1 ? 'Foto' : n + ' Fotos'} erfolgreich hochgeladen – ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' …' : ''}`, 4000);
  if (upErr.length) { const e0 = upErr[0]; toastErr(`${upErr.length === 1 ? '1 Foto' : upErr.length + ' Fotos'} nicht hochgeladen (${e0.sp.name}): ${e0.t.replace(/^.*?: /, '')}`) }
  if (cur) { $('#busy').textContent = n ? `${n === 1 ? '1 Foto' : n + ' Fotos'} gespeichert.` : ''; showUpErr(cur.id) }
  upDone = 0; upTotal = 0; upErr = [];
}
window.addEventListener('beforeunload', e => { if (upRun) { e.preventDefault(); e.returnValue = '' } });
async function removeFiles(it) { for (const p of [it.path, it.thumbPath, it.midPath]) if (p) await deleteObject(sref(st, p)).catch(() => {}) }
async function removePhoto() {
  if (!cur || !sel || busy) return; const b = $('#delPhoto');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Wirklich entfernen?'; return }
  const id = cur.id, old = photos[id], it = old.items.find(x => x.id === sel); if (!it) return;
  const p = { ...old, items: old.items.filter(x => x.id !== sel) }; if (p.cover === sel) p.cover = p.items[0] ? p.items[0].id : '';
  busy = true;
  if (p.items.length) photos[id] = p; else delete photos[id]; bg(savePh(id, p).then(() => removeFiles(it))); sel = null; $('#busy').textContent = 'Foto entfernt.';
  busy = false; render(); fillDetail();
}
async function makeCover() {
  if (!cur || !sel || busy) return; const id = cur.id, p = { ...photos[id], cover: sel }; busy = true;
  photos[id] = p; bg(savePh(id, p)); $('#busy').textContent = 'Titelbild gesetzt.';
  busy = false; render(); fillDetail();
}
async function saveMeta() {
  if (!cur || !sel || busy) return; const id = cur.id;
  const upd = { date: $('#mDate').value, place: $('#mPlace').value.trim().slice(0, 120), note: $('#mNote').value.trim().slice(0, 1000) };
  const p = { ...photos[id], items: photos[id].items.map(x => x.id === sel ? { ...x, ...upd } : x) }; busy = true;
  photos[id] = p; bg(savePh(id, p)); busy = false;
  const ok = $('#metaOk'); ok.innerHTML = ICON.check + (online() ? ' Gespeichert' : ' Gespeichert – wird übertragen, sobald du Netz hast');
  ok.classList.remove('on'); void ok.offsetWidth; ok.classList.add('on'); clearTimeout(ok._h); ok._h = setTimeout(() => ok.classList.remove('on'), 2500);
}
async function delSpecies() {
  if (!cur || !cur.own || busy) return; const b = $('#delSp');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Art und alle Fotos löschen?'; return }
  b.dataset.armed = ''; b.textContent = 'Art löschen'; const id = cur.id, p = photos[id];
  try { await deleteDoc(doc(fs, `users/${uid}/species/${id}`)); if (p) { await savePh(id, null); for (const it of p.items) await removeFiles(it) }
    delete custom[id]; delete photos[id]; closeAll(); render() } catch (e) { $('#busy').textContent = 'Löschen fehlgeschlagen.' }
}
// Eigene Arten mit der Vogelwarte-Liste ergänzen (wissenschaftlicher Name, Schreibweise)
function fixCustom() {
  for (const [id, c] of Object.entries(custom)) { const v = vwFind(c.name); if (!v) continue;
    if (c.lat !== v[1] || c.name !== v[0]) { custom[id] = { name: v[0], lat: v[1] }; bg(setDoc(doc(fs, `users/${uid}/species/${id}`), custom[id])) } }
}
// Art in die Fotoliste aufnehmen, falls sie dort noch fehlt (z. B. aus «Meine Sichtungen»)
function ensureSpecies(name) {
  name = String(name || '').trim(); if (!name || spByName(name)) return null;
  const v = vwFind(name), o = ORN && ORN.sp.find(z => z.n === name), nm = v ? v[0] : name, lat = v ? v[1] : o ? o.l || '' : '';
  const id = slug(nm); if (species().some(s => s.id === id)) return null;
  custom[id] = { name: nm, lat }; bg(setDoc(doc(fs, `users/${uid}/species/${id}`), { name: nm, lat })); render(); return nm;
}
// Vorschlagsliste für ein Eingabefeld
function attachSug(inp, box, list, pick) {
  const show = () => { const n = vwNorm(inp.value); if (!n) { box.hidden = true; return }
    const all = [...new Set(list())], a = all.filter(x => vwNorm(x).startsWith(n)), b = all.filter(x => !vwNorm(x).startsWith(n) && vwNorm(x).includes(n));
    let l = a.sort((x, y) => x.localeCompare(y, 'de')).concat(b.sort((x, y) => x.localeCompare(y, 'de')));
    if (l.length < 8 && n.length >= 4) { const seen = new Set(l), f = all.filter(x => !seen.has(x)).map(x => [x, fzScore(n, x, (vwFind(x) || [])[1])]).filter(x => x[1] > 0).sort((x, y) => x[1] - y[1] || fzTie(n, x[0]) - fzTie(n, y[0]) || x[0].localeCompare(y[0], 'de')); l = l.concat(f.map(x => x[0])) }
    l = l.slice(0, 8);
    if (!l.length || (l.length === 1 && vwNorm(l[0]) === n)) { box.hidden = true; box.innerHTML = ''; return }
    box.innerHTML = l.map(x => { const v = vwFind(x); return `<button type="button" data-n="${esc(x)}">${esc(x)}${v ? `<em>${esc(v[1])}</em>` : ''}</button>` }).join(''); box.hidden = false };
  inp.addEventListener('input', show); inp.addEventListener('focus', show);
  inp.addEventListener('blur', () => setTimeout(() => { box.hidden = true }, 200));
  box.addEventListener('pointerdown', e => e.preventDefault());
  box.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (!b) return; inp.value = b.dataset.n; box.hidden = true; pick && pick(b.dataset.n) });
}
async function addSpecies(ev) {
  ev.preventDefault(); const v0 = vwFind($('#aName').value), name = v0 ? v0[0] : $('#aName').value.trim(), lat = $('#aLat').value.trim() || (v0 ? v0[1] : ''); if (!name) return;
  const id = slug(name); if (species().some(s => s.id === id)) { $('#aName').setCustomValidity('Diese Art ist schon in der Liste'); $('#aName').reportValidity(); return }
  try { await setDoc(doc(fs, `users/${uid}/species/${id}`), { name, lat }); custom[id] = { name, lat }; $('#addF').reset(); closeAll(); render(); openSp(id) }
  catch (e) { $('#aName').setCustomValidity('Speichern fehlgeschlagen'); $('#aName').reportValidity() }
}

/* ---------- Sichtungen: Merkliste ---------- */
function lv95(E, N) { const y = (E - 2600000) / 1e6, x = (N - 1200000) / 1e6;
  const l = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3;
  const p = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3;
  return [p * 100 / 36, l * 100 / 36] }
function parseCo(t) {
  t = String(t || '').replace(/(\d)['’`](?=\d)/g, '$1').replace(/\s+/g, ' '); const n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); if (n.length < 2) return null;
  const [a, b] = n;
  if (a >= 2400000 && a <= 2900000 && b >= 1000000 && b <= 1350000) return lv95(a, b);
  if (b >= 2400000 && b <= 2900000 && a >= 1000000 && a <= 1350000) return lv95(b, a);
  if (a >= 450000 && a <= 900000 && b >= 50000 && b <= 350000) return lv95(a + 2000000, b + 1000000);
  if (b >= 450000 && b <= 900000 && a >= 50000 && a <= 350000) return lv95(b + 2000000, a + 1000000);
  if (a >= 44 && a <= 49 && b >= 4 && b <= 12) return [a, b];
  if (b >= 44 && b <= 49 && a >= 4 && a <= 12) return [b, a];
  return null;
}
function gmaps(a, b) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a.toFixed(5) + ',' + b.toFixed(5)) }
function topo(la, lo) { const p = (la * 3600 - 169028.66) / 1e4, l = (lo * 3600 - 26782.5) / 1e4;
  const E = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3, N = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3;
  return 'https://map.geo.admin.ch/#/map?lang=de&center=' + Math.round(E) + ',' + Math.round(N) + '&z=7&crosshair=marker&bgLayer=ch.swisstopo.pixelkarte-farbe' }
function mapsUrl(s) { const c = parseCo(s.coord); if (c) return gmaps(c[0], c[1]); return s.ort ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.ort + ', Schweiz') : '' }
function spByName(n) { const k = slug(n); return species().find(s => s.id === k || s.name.toLowerCase() === n.toLowerCase()) }
const fmtDay = d => d ? new Date(d + 'T12:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short' }) : '';

function renderSights() {
  const list = Object.entries(sights).map(([id, s]) => ({ id, ...s })).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.at - a.at);
  $('#sList').innerHTML = list.map(s => { const sp = spByName(s.art), has = sp && photos[sp.id], u = mapsUrl(s), c = parseCo(s.coord);
    return `<article class="si"><div class="sh"><b>${esc(s.art)}</b>${sp ? (has ? '<span class="tag ok">Foto vorhanden</span>' : '<span class="tag new">Noch kein Foto</span>') : ''}</div>
    <div class="sm">${esc([fmtDay(s.date), s.ort].filter(Boolean).join(' · '))}${c ? ` <span class="co">${c[0].toFixed(5)}, ${c[1].toFixed(5)}</span>` : ''}</div>
    ${s.note ? `<div class="sn">${esc(s.note)}</div>` : ''}
    <div class="row">${u ? `<a class="btn pri lk" href="${esc(u)}" target="_blank" rel="noopener">In Google Maps öffnen ${ICON.ext}</a>${c ? `<a class="btn lk" href="${esc(topo(c[0], c[1]))}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a>` : ''}<button class="btn" data-copy="${esc(u)}">Link kopieren</button>` : '<span class="sn">Ort oder Koordinaten fehlen für Google Maps.</span>'}
    ${s.link ? `<a class="btn lk" href="${esc(s.link)}" target="_blank" rel="noopener">Meldung ${ICON.ext}</a>` : ''}<button class="btn pri" data-addph="${esc(s.id)}">Foto hinzufügen</button>${sp ? `<button class="btn" data-sp="${esc(sp.id)}">Zur Art</button>` : ''}<button class="btn warn" data-del="${esc(s.id)}">Löschen</button></div>
    <input class="cp" readonly hidden></article>` }).join('');
  $('#sNone').hidden = list.length > 0;
}
$('#sHere').addEventListener('click', () => { const b = $('#sHere');
  if (!navigator.geolocation) { toast('Standort nicht verfügbar'); return }
  b.disabled = true; b.lastChild.textContent = ' Suche Standort …';
  navigator.geolocation.getCurrentPosition(p => { $('#sCo').value = p.coords.latitude.toFixed(5) + ', ' + p.coords.longitude.toFixed(5); $('#sCo').dispatchEvent(new Event('input')); b.disabled = false; b.lastChild.textContent = ' Aktuellen Standort einfügen' },
    () => { toast('Standort nicht verfügbar – bitte Ortungsdienste erlauben'); b.disabled = false; b.lastChild.textContent = ' Aktuellen Standort einfügen' }, { enableHighAccuracy: true, timeout: 15000 }) });
$('#sCo').addEventListener('input', e => { const v = e.target.value.trim(), c = parseCo(v); $('#sCoH').textContent = !v ? '' : c ? 'Erkannt: ' + c[0].toFixed(5) + ', ' + c[1].toFixed(5) : 'Format nicht erkannt – es wird dann der Ort verwendet.' });
$('#sF').addEventListener('submit', async e => { e.preventDefault();
  const s = { art: $('#sArt').value.trim(), ort: $('#sOrt').value.trim(), coord: $('#sCo').value.trim(), date: $('#sDate').value, note: $('#sNote').value.trim(), link: '', at: Date.now() };
  if (!s.art) return; if (!s.ort && !parseCo(s.coord)) { $('#sBusy').textContent = 'Bitte Ort oder Koordinaten angeben.'; return }
  const id = newId();
  bg(setDoc(doc(fs, `users/${uid}/sightings/${id}`), s)); sights[id] = s; $('#sF').reset(); $('#sDate').value = today(); $('#sCoH').textContent = ''; $('#sSug').hidden = true;
  const added = ensureSpecies(s.art);
  $('#sBusy').textContent = (online() ? 'Gespeichert.' : 'Auf dem Gerät gespeichert – wird übertragen, sobald du wieder Netz hast.') + (added ? ` «${added}» ist neu in deiner Fotoliste.` : ''); renderSights(); drawOwn();
  if (added) toast(`«${added}» wurde zur Fotoliste hinzugefügt`, 3500) });
async function copyBtn(b) { const u = b.dataset.copy, inp = b.closest('.si') && b.closest('.si').querySelector('.cp');
  try { await navigator.clipboard.writeText(u); b.textContent = 'Kopiert'; setTimeout(() => b.textContent = 'Link kopieren', 1800) }
  catch (er) { if (inp) { inp.hidden = false; inp.value = u; inp.focus(); inp.select(); b.textContent = 'Link markiert – jetzt kopieren' } } }
$('#sList').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.copy) copyBtn(b);
  else if (b.dataset.sp) { location.hash = ''; setView('fotos'); openSp(b.dataset.sp) }
  else if (b.dataset.addph) { const x = sights[b.dataset.addph]; if (!x) return;
    if (!online()) { toast('Fotos hochladen braucht Internet'); return }
    let sp = spByName(x.art);
    if (!sp) { ensureSpecies(x.art); sp = spByName(x.art) || spByName((vwFind(x.art) || [])[0] || '') }
    if (!sp) return;
    const c = parseCo(x.coord);
    pend = { sp: sp.id, date: x.date, ort: x.ort, co: c ? c[0].toFixed(5) + ', ' + c[1].toFixed(5) : '', note: x.note };
    location.hash = ''; setView('fotos'); openSp(sp.id); pend = { ...pend };
    $('#busy').textContent = `Datum, Ort und Notiz werden aus deiner Sichtung übernommen.`;
    $('#file').click() }
  else if (b.dataset.del) { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Wirklich löschen?'; return }
    const id = b.dataset.del; bg(deleteDoc(doc(fs, `users/${uid}/sightings/${id}`))); delete sights[id]; renderSights(); drawOwn() } });

/* ---------- Sichtungen: ornitho-Meldungen ---------- */
const RAR = ['nie beobachtet', 'sehr selten', 'selten', 'wenig häufig', 'häufig', 'sehr häufig'];
function photoName(n) { const sp = spByName(n); return sp && photos[sp.id] ? 2 : sp ? 1 : 0 }
async function loadOrn() {
  try { const col = collection(fs, 'orn'); let snap;
    if (online()) { try { snap = await Promise.race([getDocs(col), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 8000))]) } catch (er) { snap = null } }
    if (!snap || snap.empty) { try { const c = await getDocsFromCache(col); if (!c.empty || !snap) snap = c } catch (er) { if (!snap) throw er } }
    const sp = [], si = {}, raw = []; let atMax = '';
    let fp = null; snap.forEach(d => { const v = d.data(); if (!v || typeof v.json !== 'string') return; if (str(v.at) > atMax) atMax = str(v.at); if (!fp && typeof v.f === 'string') { try { fp = JSON.parse(v.f) } catch (e) {} }
      let o; try { o = JSON.parse(v.json) } catch (e) { return }
      if (!Array.isArray(o.sp) || !Array.isArray(o.pl)) return;
      const map = o.sp.map(x => { const k = str(x[1]) + '|' + str(x[0]); if (si[k] == null) { si[k] = sp.length; sp.push({ n: str(x[0]), l: str(x[1]), r: typeof x[2] === 'number' ? x[2] : 9 }) } return si[k] });
      for (const p of o.pl) if (Array.isArray(p) && Array.isArray(p[4])) raw.push([p[0], p[1], p[2], p[3], p[4].map(e => Array.isArray(e) ? [map[e[0]], e[1]] : map[e])]) });
    if (!raw.length) throw 0;
    const days = raw.map(p => str(p[0])).sort(), o = { at: atMax, from: days[0], to: days[days.length - 1] };
    const pl = raw.filter(p => Array.isArray(p) && typeof p[2] === 'number' && typeof p[3] === 'number' && Array.isArray(p[4])).map(p => {
      const o2 = str(p[1]).replace(/\s*\[[^\]]*\]/g, '').replace(/^(.+) \/ \1 (\([A-Z]{2}\))$/, '$1 $2'), m = o2.match(/\(([A-Z]{2})\)\s*$/);
      return { d: str(p[0]), o: o2, kt: m ? m[1] : '', a: p[2], b: p[3], s: p[4].map(e => Array.isArray(e) ? { i: e[0], c: str(e[1]) } : { i: e, c: '' }).filter(e => sp[e.i]) } });
    ORN = { at: str(o.at), from: str(o.from), to: str(o.to), sp, pl, p: fp && typeof fp === 'object' ? fp : {} };
    const kts = [...new Set(pl.map(p => p.kt).filter(Boolean))].sort();
    const at = ORN.at ? new Date(ORN.at) : null;
    const lr = +ORN.p.r, lrTxt = lr === 2 ? 'nur seltene Arten' : lr === 3 ? 'wenig häufige und seltene Arten' : lr === 9 ? 'alle Arten' : '';
    $('#oStand').textContent = `Geladen: ${fmtDay(ORN.from)} bis ${fmtDay(ORN.to)}${lrTxt ? ' · ' + lrTxt : ''} · aktualisiert ${at ? at.toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'unbekannt'}`;
    ornNone = false; renderOrn(); renderInfo();
  } catch (e) { ORN = null; ornNone = true; $('#oStand').textContent = 'Noch keine Meldungen geholt – im Tab «Info» auf «Meldungen von ornitho.ch holen» tippen.'; $('#oList').innerHTML = ''; $('#oCount').textContent = ''; renderInfo() }
}
function placeCard(p) { const u = gmaps(p.a, p.b), t = topo(p.a, p.b);
  return `<article class="si"><div class="sh"><b>${esc(p.o)}</b></div>
    <div class="sm">${esc(fmtDay(p.d))} · <span class="co">${p.a.toFixed(5)}, ${p.b.toFixed(5)}</span></div>
    <div class="chips">${p.s.map(e => { const sp = ORN.sp[e.i], h = photoName(sp.n);
      return `<span class="chip${sp.r <= 2 ? ' rare' : ''}${h === 1 ? ' need' : ''}" title="${esc(sp.l + ' · ' + (RAR[sp.r] || ''))}">${e.c ? `<i>${esc(e.c)}</i> ` : ''}${esc(sp.n)}</span>` }).join('')}</div>
    <div class="row"><a class="btn pri lk" href="${esc(u)}" target="_blank" rel="noopener">In Google Maps öffnen ${ICON.ext}</a><a class="btn lk" href="${esc(t)}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a><button class="btn" data-copy="${esc(u)}">Link kopieren</button></div>
    <input class="cp" readonly hidden></article>` }
function popCard(p) {
  return `<div class="pop"><b>${esc(p.o)}</b><div class="sm">${esc(fmtDay(p.d))}</div>
    <div class="chips">${p.s.map(e => { const sp = ORN.sp[e.i], h = photoName(sp.n);
      return `<span class="chip${sp.r <= 2 ? ' rare' : ''}${h === 1 ? ' need' : ''}">${e.c ? `<i>${esc(e.c)}</i> ` : ''}${esc(sp.n)}</span>` }).join('')}</div>
    <div class="pbtn"><a href="${esc(gmaps(p.a, p.b))}" target="_blank" rel="noopener">Google Maps ${ICON.ext}</a><a href="${esc(topo(p.a, p.b))}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a></div></div>` }
function renderOrn() {
  if (!ORN) return;
  const q = $('#oQ').value.trim().toLowerCase(), kset = new Set(oKts), rmax = +$('#oR').value || 9, days = +$('#oDays').value || 2;
  const cut = new Date(Date.now() - (days - 1) * 864e5).toLocaleDateString('sv-SE');
  const res = [];
  for (const p of ORN.pl) {
    if (!kset.has(p.kt)) continue;
    if (p.d < cut) continue;
    const placeHit = q && p.o.toLowerCase().includes(q);
    const s = p.s.filter(e => { const sp = ORN.sp[e.i]; if (sp.r > rmax) return false; return !q || placeHit || sp.n.toLowerCase().includes(q) || sp.l.toLowerCase().includes(q) });
    if (s.length) res.push({ ...p, s });
  }
  res.sort((x, y) => y.d.localeCompare(x.d) || Math.min(...x.s.map(e => ORN.sp[e.i].r)) - Math.min(...y.s.map(e => ORN.sp[e.i].r)) || y.s.length - x.s.length);
  oRes = res;
  { const w = []; const lr = +ORN.p.r || 0, ld = +ORN.p.d || 0;
    if (ORN.from > cut) w.push(`Geladen sind nur Meldungen ab ${fmtDay(ORN.from)} – für ${days} Tage neu holen mit «Zeitraum holen: Letzte ${days} Tage».`);
    if (lr && lr < rmax) w.push(`Geladen sind nur ${lr === 2 ? 'seltene' : 'wenig häufige und seltene'} Arten – für ${rmax === 9 ? 'alle Arten' : 'wenig häufige Arten'} neu holen mit «Arten holen: ${rmax === 9 ? 'Alle Arten' : 'Wenig häufige und seltene'}».`);
    $('#oWarn').innerHTML = w.length ? esc(w.join(' ')) + ' <a href="#info">Zum Info-Tab</a>' : ''; $('#oWarn').hidden = !w.length; }
  $('#oCount').textContent = res.length ? `${res.length} Orte gefunden` : 'Keine Meldungen für diese Auswahl.';
  if (oMode === 'map') { drawMarkers(true); $('#oMore').hidden = true; return }
  $('#oList').innerHTML = res.slice(0, oShow).map(placeCard).join('');
  $('#oMore').hidden = res.length <= oShow;
}
['#oQ', '#oR', '#oDays'].forEach(s => $(s).addEventListener(s === '#oQ' ? 'input' : 'change', () => { oShow = 60; if (s === '#oDays') { try { localStorage.setItem(s.slice(1), $(s).value) } catch (e) {} } renderOrn() }));
try { const d = localStorage.getItem('oDays'); if (d) $('#oDays').value = d } catch (e) {}
$('#oMore').addEventListener('click', () => { oShow += 60; renderOrn() });
$('#oList').addEventListener('click', e => { const b = e.target.closest('button[data-copy]'); if (b) copyBtn(b) });

/* ---------- Karte (swisstopo live) ---------- */
function initMap() {
  if (MAP || !window.L) return;
  const wmts = l => `https://wmts.geo.admin.ch/1.0.0/${l}/default/current/3857/{z}/{x}/{y}.jpeg`;
  const att = '© <a href="https://www.swisstopo.admin.ch/" target="_blank" rel="noopener">swisstopo</a>';
  LAYERS = { karte: L.tileLayer(wmts('ch.swisstopo.pixelkarte-farbe'), { maxZoom: 19, maxNativeZoom: 18, minZoom: 7, attribution: att }),
             luft: L.tileLayer(wmts('ch.swisstopo.swissimage'), { maxZoom: 20, maxNativeZoom: 20, minZoom: 7, attribution: att }) };
  MAP = L.map('map', { renderer: L.canvas({ tolerance: 14 }), tap: true, zoomControl: true, maxBounds: [[45.3, 5.4], [48.3, 11.1]], layers: [LAYERS.karte] }).setView([46.8, 8.2], 8);
  markers = L.layerGroup().addTo(MAP); ownLayer = L.layerGroup().addTo(MAP);
  MAP.on('zoomend', clusterDraw);
  MAP.on('popupopen', e => { const el = e.popup.getElement(); el && el.querySelectorAll('button[data-copy]').forEach(b => b.onclick = () => copyBtn(b)) });
}
// ornitho-Punkte: je nach Zoom zu Gruppen mit Zahl zusammenfassen
function drawMarkers(fit) {
  if (!MAP) return;
  if (fit && oKts.length < 26 && oRes.length) MAP.fitBounds(oRes.map(p => [p.a, p.b]), { padding: [30, 30], maxZoom: 12 });
  else if (fit) MAP.setView([46.8, 8.2], 8);
  clusterDraw();
}
function clusterDraw() {
  if (!MAP || !markers) return; markers.clearLayers();
  const z = MAP.getZoom(), cell = z >= 15 ? 0 : 56, cells = new Map(), single = [];
  for (const p of oRes) {
    if (!cell) { single.push(p); continue }
    const pt = MAP.project([p.a, p.b], z), k = Math.floor(pt.x / cell) + ':' + Math.floor(pt.y / cell);
    (cells.get(k) || cells.set(k, []).get(k)).push(p);
  }
  for (const g of cells.values()) { if (g.length === 1) single.push(g[0]); else drawCluster(g) }
  for (const p of single) { const rare = p.s.some(e => ORN.sp[e.i].r <= 2);
    L.circleMarker([p.a, p.b], { radius: 7 + Math.min(5, p.s.length / 3), color: rare ? '#1a1400' : '#ffffff', weight: 2, fillColor: rare ? '#f6c90e' : '#163d2f', fillOpacity: .9 })
      .bindPopup(() => popCard(p), { maxWidth: 280, minWidth: 230, autoPanPadding: [20, 60] }).addTo(markers) }
}
function drawCluster(g) {
  const a = g.reduce((t, p) => t + p.a, 0) / g.length, b = g.reduce((t, p) => t + p.b, 0) / g.length;
  const rare = g.some(p => p.s.some(e => ORN.sp[e.i].r <= 2)), n = g.length, sz = n < 10 ? 34 : n < 100 ? 40 : 46;
  const m = L.marker([a, b], { icon: L.divIcon({ className: 'clu' + (rare ? ' rare' : ''), html: `<span>${n}</span>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }), keyboard: false, title: `${n} Orte – antippen zum Vergrössern` });
  m.on('click', () => { const bb = L.latLngBounds(g.map(p => [p.a, p.b]));
    if (bb.getNorthEast().distanceTo(bb.getSouthWest()) < 30) { L.popup({ maxWidth: 280, minWidth: 230 }).setLatLng([a, b]).setContent(g.map(popCard).join('<hr>')).openOn(MAP); return }
    MAP.fitBounds(bb, { padding: [40, 40], maxZoom: Math.min(18, MAP.getZoom() + 3) }) });
  m.addTo(markers);
}
/* Eigene Sichtungen auf der Karte: nahe Punkte (< 250 m) werden zusammengefasst */
function ownGroups() {
  const pts = [];
  for (const [id, x] of Object.entries(sights)) { const c = parseCo(x.coord); if (c) pts.push({ id, ...x, a: c[0], b: c[1] }) }
  const dist = (p, q) => { const k = Math.cos(p.a * Math.PI / 180); return Math.hypot((p.a - q.a) * 111320, (p.b - q.b) * 111320 * k) };
  const g = [];
  for (const p of pts.sort((x, y) => (y.date || '').localeCompare(x.date || ''))) {
    const hit = g.find(x => dist(x, p) < 250);
    if (hit) { hit.s.push(p); hit.a = hit.s.reduce((t, q) => t + q.a, 0) / hit.s.length; hit.b = hit.s.reduce((t, q) => t + q.b, 0) / hit.s.length }
    else g.push({ a: p.a, b: p.b, s: [p] });
  }
  return { g, without: Object.keys(sights).length - pts.length };
}
function ownPop(x) {
  const orte = [...new Set(x.s.map(p => p.ort).filter(Boolean))];
  return `<div class="pop own"><b>${orte.length ? esc(orte.join(' / ')) : 'Eigene Sichtung'}</b><div class="sm">${x.s.length === 1 ? '1 eigene Sichtung' : x.s.length + ' eigene Sichtungen'}</div>
    <ul class="olist">${x.s.map(p => `<li><b>${esc(p.art)}</b> <span class="sm">${esc(fmtDay(p.date))}</span>${p.note ? `<div class="sm">${esc(p.note)}</div>` : ''}</li>`).join('')}</ul>
    <div class="pbtn"><a href="${esc(gmaps(x.a, x.b))}" target="_blank" rel="noopener">Google Maps ${ICON.ext}</a><a href="${esc(topo(x.a, x.b))}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a></div></div>` }
function drawOwn() {
  const { g, without } = ownGroups();
  $('#ownTg').setAttribute('aria-pressed', ownOn);
  $('#ownInfo').textContent = !ownOn ? '' : (g.length ? '' : 'Noch keine eigenen Sichtungen mit Koordinaten. ') + (without ? `${without} ${without === 1 ? 'eigene Sichtung hat' : 'eigene Sichtungen haben'} keine Koordinaten und ${without === 1 ? 'erscheint' : 'erscheinen'} darum nicht auf der Karte.` : '');
  if (!MAP || !ownLayer) return; ownLayer.clearLayers(); if (!ownOn) return;
  for (const x of g) {
    const n = x.s.length, sz = n > 1 ? 30 : 24;
    L.marker([x.a, x.b], { icon: L.divIcon({ className: 'ownm', html: `<span>${n > 1 ? n : ''}</span>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2], popupAnchor: [0, -sz / 2] }), zIndexOffset: 1000, keyboard: false })
      .bindPopup(() => ownPop(x), { maxWidth: 280, minWidth: 230, autoPanPadding: [20, 60] }).addTo(ownLayer) }
}
try { ownOn = localStorage.getItem('ownOn') !== '0' } catch (e) {}
$('#ownTg').addEventListener('click', () => { ownOn = !ownOn; try { localStorage.setItem('ownOn', ownOn ? '1' : '0') } catch (e) {} drawOwn() });

/* Vorschläge für das Feld «Art» (funktioniert auch auf dem iPhone) */
attachSug($('#sArt'), $('#sSug'), () => species().map(s => s.name).concat(VWSUG, ORN ? ORN.sp.filter(x => x.r <= 5).map(x => x.n) : []).filter(x => !/unbest|sp\.|Hybrid/i.test(x)), () => $('#sDate').focus());
attachSug($('#aName'), $('#aSug'), () => VWSUG.filter(n => !spByName(n)), n => { const v = vwFind(n); if (v) $('#aLat').value = v[1] });
$('#aName').addEventListener('input', () => { $('#aName').setCustomValidity(''); const v = vwFind($('#aName').value); if (v) $('#aLat').value = v[1] });

function setMode(m) { oMode = m; document.querySelectorAll('#oMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  $('#oList').hidden = m === 'map'; $('#oMap').hidden = m !== 'map';
  try { localStorage.setItem('oMode', m) } catch (e) {}
  if (m === 'map') { initMap(); setTimeout(() => { MAP && MAP.invalidateSize(); renderOrn(); drawOwn() }, 50) } else renderOrn() }
document.querySelectorAll('#oMode button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));
document.querySelectorAll('.lsw button[data-l]').forEach(b => b.addEventListener('click', () => { if (!MAP) return;
  for (const [k, l] of Object.entries(LAYERS)) { if (k === b.dataset.l) l.addTo(MAP); else MAP.removeLayer(l) }
  document.querySelectorAll('.lsw button[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)) }));
$('#locate').addEventListener('click', () => { if (!MAP || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; MAP.setView(ll, 13); L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#e63946', fillOpacity: 1 }).addTo(markers) }, () => toast('Standort nicht verfügbar'), { enableHighAccuracy: true, timeout: 10000 }) });

/* ---------- Info-Tab ---------- */
const KTS = ['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];
const RLAB = ['nie beobachtet', 'sehr selten', 'selten', 'wenig häufig', 'häufig', 'sehr häufig'];
let S = { kt: [...KTS], rar: 3, days: 5, start: 'info' }, iOpen = null;
try { const v = JSON.parse(localStorage.getItem('iSet') || 'null'); if (v) S = { ...S, ...v } } catch (e) {}
function cleanS(v) { return { kt: Array.isArray(v.kt) ? v.kt.filter(k => KTS.includes(k)) : S.kt, rar: [2, 3, 9].includes(+v.rar) ? +v.rar : 3, days: [2, 5, 15].includes(+v.days) ? +v.days : 5, start: ['info', 'fotos', 'sichtungen'].includes(v.start) ? v.start : 'info' } }
function fillSettings() {
  $('#iKt').innerHTML = KTS.map(k => `<label><input type="checkbox" value="${k}"${S.kt.includes(k) ? ' checked' : ''}>${k}</label>`).join('');
  document.querySelectorAll('input[name=iR]').forEach(r => r.checked = +r.value === S.rar);
  $('#iDays').value = String(S.days); $('#iStart').value = S.start;
}
function renderInfo() {
  const ktTxt = S.kt.length === KTS.length ? 'ganze Schweiz' : S.kt.length ? S.kt.join(', ') : 'keine Kantone gewählt';
  const rTxt = S.rar === 2 ? 'nur seltene Arten' : S.rar === 3 ? 'wenig häufige und seltene Arten' : 'alle Arten';
  if (!ORN) { $('#iSum').textContent = ornNone ? 'Noch keine Meldungen geholt. Tippe oben auf «Meldungen von ornitho.ch holen».' : 'Lade Meldungen …'; $('#iList').innerHTML = ''; $('#iNone2').hidden = true; return }
  const cut = new Date(Date.now() - (S.days - 1) * 864e5).toLocaleDateString('sv-SE'), kset = new Set(S.kt);
  const by = new Map();
  for (const p of ORN.pl) {
    if (p.d < cut || !kset.has(p.kt)) continue;
    for (const e of p.s) { const sp = ORN.sp[e.i]; if (sp.r > S.rar) continue;
      if (!by.has(e.i)) by.set(e.i, { sp, pls: [] }); by.get(e.i).pls.push({ ...p, c: e.c }) }
  }
  const list = [...by.entries()].map(([i, v]) => ({ i, ...v, last: v.pls.reduce((m, p) => p.d > m ? p.d : m, '') }))
    .sort((a, b) => a.sp.r - b.sp.r || b.last.localeCompare(a.last) || b.pls.length - a.pls.length);
  const geholt = ORN.at ? new Date(ORN.at).toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  if (!S.kt.length) { $('#iSum').textContent = 'Kein Kanton gewählt – öffne «Einstellungen» und wähle mindestens einen Kanton (oder «Alle»).'; $('#iList').innerHTML = ''; $('#iNone2').hidden = true; return }
  $('#iSum').textContent = `${list.length} Arten · letzte ${S.days} Tage · ${rTxt} · ${ktTxt}${geholt ? ' · geholt ' + geholt : ''}`;
  $('#iList').innerHTML = list.map(x => { const h = photoName(x.sp.n), open = iOpen === x.i;
    const pls = open ? x.pls.sort((a, b) => b.d.localeCompare(a.d)).map(p => `<div class="pl"><div><b>${esc(p.o)}</b></div><div class="sm">${esc(fmtDay(p.d))}${p.c ? ' · ' + esc(p.c) + ' Ind.' : ''}</div>
      <div class="row"><a class="btn pri lk" href="${esc(gmaps(p.a, p.b))}" target="_blank" rel="noopener">Google Maps ${ICON.ext}</a><a class="btn lk" href="${esc(topo(p.a, p.b))}" target="_blank" rel="noopener">swisstopo ${ICON.ext}</a></div></div>`).join('') : '';
    return `<article class="isp"><button data-i="${x.i}" aria-expanded="${open}"><b>${esc(x.sp.n)}</b><span class="rb r${x.sp.r}">${esc(RLAB[x.sp.r] || '')}</span>
      <span class="sm">${x.pls.length} ${x.pls.length === 1 ? 'Ort' : 'Orte'} · zuletzt ${esc(fmtDay(x.last))}${h === 1 ? ' · <span class="tag new">Noch kein Foto</span>' : ''}</span></button>
      ${open ? `<div class="pls"><div class="row"><button class="btn" data-map="${esc(x.sp.n)}">Alle Orte auf der Karte</button></div>${pls}</div>` : ''}</article>` }).join('');
  $('#iNone2').hidden = list.length > 0;
}
$('#iSetBtn').addEventListener('click', () => { const f = $('#iSet'), show = f.hidden; f.hidden = !show; $('#iSetBtn').setAttribute('aria-expanded', show); if (show) fillSettings() });
$('#iAll').addEventListener('click', () => document.querySelectorAll('#iKt input').forEach(c => c.checked = true));
$('#iNone').addEventListener('click', () => document.querySelectorAll('#iKt input').forEach(c => c.checked = false));
$('#iSet').addEventListener('submit', async e => { e.preventDefault();
  const r = document.querySelector('input[name=iR]:checked');
  S = cleanS({ kt: [...document.querySelectorAll('#iKt input:checked')].map(c => c.value), rar: r ? r.value : 3, days: $('#iDays').value, start: $('#iStart').value });
  try { localStorage.setItem('iSet', JSON.stringify(S)) } catch (er) {}
  if (uid) bg(setDoc(doc(fs, `users/${uid}/settings/main`), S)); $('#iBusy').textContent = 'Gespeichert.'; $('#iSet').hidden = true; $('#iSetBtn').setAttribute('aria-expanded', 'false');
  renderInfo() });
$('#iList').addEventListener('click', e => {
  const m = e.target.closest('button[data-map]');
  if (m) { $('#oQ').value = m.dataset.map; $('#oDays').value = String(S.days); $('#oR').value = '9'; setOKts(S.kt);
    location.hash = 'sichtungen'; oMode = 'map'; setView('sichtungen'); return }
  const b = e.target.closest('button[data-i]'); if (!b) return;
  iOpen = iOpen === +b.dataset.i ? null : +b.dataset.i; renderInfo() });

/* ---------- Kantone im Sichtungen-Tab (Mehrfachauswahl) ---------- */
let oKts = null;
function setOKts(list, save = true) {
  oKts = KTS.filter(k => list.includes(k));
  $('#oKtGrid').innerHTML = KTS.map(k => `<label><input type="checkbox" value="${k}"${oKts.includes(k) ? ' checked' : ''}>${k}</label>`).join('');
  $('#oKtSum').textContent = 'Kantone: ' + (oKts.length === 26 ? 'alle' : oKts.length ? oKts.join(', ') : 'keine');
  if (save) { try { localStorage.setItem('oKts', JSON.stringify(oKts)) } catch (e) {} }
  oShow = 60; renderOrn();
}
$('#oKtGrid').addEventListener('change', () => setOKts([...document.querySelectorAll('#oKtGrid input:checked')].map(c => c.value)));
$('#oKtAll').addEventListener('click', () => setOKts(KTS));
$('#oKtNone').addEventListener('click', () => setOKts([]));
$('#oKtInfo').addEventListener('click', () => setOKts(S.kt));
try { const v = JSON.parse(localStorage.getItem('oKts') || 'null'); setOKts(Array.isArray(v) ? v : S.kt, false) } catch (e) { setOKts(S.kt, false) }

const RARTAB = {"Dendrocopos major":5,"Buntspecht":5,"Dendrocoptes medius":3,"Mittelspecht":3,"Nannus troglodytes":5,"Zaunkönig":5,"Turdus viscivorus":5,"Misteldrossel":5,"Poecile palustris":5,"Sumpfmeise":5,"Garrulus glandarius":5,"Eichelhäher":5,"Regulus ignicapilla":4,"Sommergoldhähnchen":4,"Mareca penelope":3,"Pfeifente":3,"Anas crecca":4,"Krickente":4,"Spatula clypeata":3,"Löffelente":3,"Alcedo atthis":3,"Eisvogel":3,"Regulus regulus":5,"Wintergoldhähnchen":5,"Passer montanus":5,"Feldsperling":5,"Chloris chloris":5,"Grünfink":5,"Anser anser":3,"Graugans":3,"Tadorna tadorna":3,"Brandgans":3,"Ardea alba":3,"Silberreiher":3,"Turdus iliacus":3,"Rotdrossel":3,"Streptopelia decaocto":5,"Türkentaube":5,"Milvus milvus":5,"Rotmilan":5,"Picus viridis":5,"Grünspecht":5,"Pica pica":5,"Elster":5,"Sylvia atricapilla":5,"Mönchsgrasmücke":5,"Coccothraustes coccothraustes":4,"Kernbeisser":4,"Cygnus olor":5,"Höckerschwan":5,"Anas platyrhynchos":5,"Stockente":5,"Mareca strepera":4,"Schnatterente":4,"Aythya ferina":4,"Tafelente":4,"Aythya fuligula":5,"Reiherente":5,"Podiceps cristatus":5,"Haubentaucher":5,"Phalacrocorax carbo":5,"Kormoran":5,"Ardea cinerea":5,"Graureiher":5,"Accipiter nisus":3,"Sperber":3,"Buteo buteo":5,"Mäusebussard":5,"Falco tinnunculus":5,"Turmfalke":5,"Gallinula chloropus":4,"Teichhuhn":4,"Fulica atra":5,"Blässhuhn":5,"Vanellus vanellus":3,"Kiebitz":3,"Chroicocephalus ridibundus":5,"Lachmöwe":5,"Larus fuscus":3,"Heringsmöwe":3,"Larus michahellis":5,"Mittelmeermöwe":5,"Columba palumbus":5,"Ringeltaube":5,"Erithacus rubecula":5,"Rotkehlchen":5,"Turdus merula":5,"Amsel":5,"Phylloscopus collybita":5,"Zilpzalp":5,"Cyanistes caeruleus":5,"Blaumeise":5,"Parus major":5,"Kohlmeise":5,"Corvus corone corone":5,"Rabenkrähe":5,"Passer domesticus":5,"Haussperling":5,"Fringilla coelebs":5,"Buchfink":5,"Spinus spinus":4,"Erlenzeisig":4,"Aegithalos caudatus":5,"Schwanzmeise":5,"Lophophanes cristatus":5,"Haubenmeise":5,"Periparus ater":5,"Tannenmeise":5,"Pyrrhula pyrrhula":4,"Gimpel":4,"Turdus pilaris":5,"Wacholderdrossel":5,"Rallus aquaticus":3,"Wasserralle":3,"Sturnus vulgaris":5,"Star":5,"Netta rufina":4,"Kolbenente":4,"Mergus merganser":5,"Gänsesäger":5,"Corvus corax":5,"Kolkrabe":5,"Fringilla montifringilla":4,"Bergfink":4,"Circus macrourus":1,"Steppenweihe":1,"Gavia arctica":3,"Prachttaucher":3,"Tachybaptus ruficollis":4,"Zwergtaucher":4,"Botaurus stellaris":3,"Rohrdommel":3,"Astur gentilis":3,"Habicht":3,"Actitis hypoleucos":3,"Flussuferläufer":3,"Dryocopus martius":4,"Schwarzspecht":4,"Motacilla cinerea":4,"Gebirgsstelze":4,"Motacilla alba":5,"Bachstelze":5,"Sitta europaea":5,"Kleiber":5,"Certhia brachydactyla":5,"Gartenbaumläufer":5,"Pyrrhocorax graculus":5,"Alpendohle":5,"Circus cyaneus":3,"Kornweihe":3,"Aythya nyroca":3,"Moorente":3,"Haliaeetus albicilla":1,"Seeadler":1,"Microcarbo pygmaeus":1,"Zwergscharbe":1,"Aquila chrysaetos":3,"Steinadler":3,"Loxia curvirostra":5,"Fichtenkreuzschnabel":5,"Nucifraga caryocatactes":5,"Tannenhäher":5,"Strix aluco":3,"Waldkauz":3,"Gallinago gallinago":3,"Bekassine":3,"Phoenicurus ochruros":5,"Hausrotschwanz":5,"Pluvialis apricaria":2,"Goldregenpfeifer":2,"Anthus pratensis":3,"Wiesenpieper":3,"Larus canus":3,"Sturmmöwe":3,"Falco peregrinus":3,"Wanderfalke":3,"Falco cherrug":1,"Würgfalke":1,"Carduelis carduelis":5,"Stieglitz":5,"Anthus spinoletta":4,"Bergpieper":4,"Turdus philomelos":5,"Singdrossel":5,"Coloeus monedula":4,"Dohle":4,"Corvus frugilegus":5,"Saatkrähe":5,"Emberiza citrinella":4,"Goldammer":4,"Schoeniclus schoeniclus":4,"Rohrammer":4,"Cinclus cinclus":4,"Wasseramsel":4,"Larus sp.":4,"unbest. Grossmöwe":4,"Anas acuta":3,"Spiessente":3,"Podiceps nigricollis":4,"Schwarzhalstaucher":4,"Emberiza cia":3,"Zippammer":3,"Cisticola juncidis":1,"Zistensänger":1,"Clangula hyemalis":2,"Eisente":2,"Mergus serrator":3,"Mittelsäger":3,"Columba livia f. domestica":5,"Strassentaube":5,"Emberiza leucocephalos":1,"Fichtenammer":1,"Certhia familiaris":5,"Waldbaumläufer":5,"Circus aeruginosus":3,"Rohrweihe":3,"Cygnus cygnus":3,"Singschwan":3,"Calidris alpina":3,"Alpenstrandläufer":3,"Numenius arquata":3,"Grosser Brachvogel":3,"Ardea ibis":3,"Kuhreiher":3,"Alauda arvensis":4,"Feldlerche":4,"Linaria cannabina":4,"Bluthänfling":4,"Ciconia ciconia":4,"Weissstorch":4,"Prunella modularis":4,"Heckenbraunelle":4,"Dryobates minor":3,"Kleinspecht":3,"Lanius excubitor":3,"Raubwürger":3,"Gavia immer":2,"Eistaucher":2,"Anser albifrons":2,"Blässgans":2,"Bucephala clangula":4,"Schellente":4,"Grus grus":3,"Kranich":3,"Columba oenas":3,"Hohltaube":3,"Hirundo rustica":5,"Rauchschwalbe":5,"Cettia cetti":1,"Seidensänger":1,"Panurus biarmicus":3,"Bartmeise":3,"Saxicola rubicola":3,"Schwarzkehlchen":3,"Serinus serinus":4,"Girlitz":4,"Poecile montanus rhenanus / salicarius":3,"Weidenmeise":3,"Circus sp.":3,"unbest. Weihe":3,"Tyto alba":3,"Schleiereule":3,"Aythya marila":2,"Bergente":2,"Podiceps auritus":2,"Ohrentaucher":2,"Gavia stellata":3,"Sterntaucher":3,"Poecile montanus":4,"Mönchsmeise (Alpen-_oder_Weidenmeise)":4,"Aythya ferina x nyroca":3,"Hybrid Tafel- x Moorente":3,"Larus cachinnans":3,"Steppenmöwe":3,"Phasianus colchicus":3,"Jagdfasan":3,"Anser cf. domestica":5,"Hausgans":5,"Aythya fuligula x nyroca":3,"Hybrid Reiher- x Moorente":3,"Somateria mollissima":3,"Eiderente":3,"Podiceps grisegena":3,"Rothalstaucher":3,"Emberiza cirlus":3,"Zaunammer":3,"Acanthis flammea cabaret":3,"Alpenbirkenzeisig":3,"Lymnocryptes minimus":2,"Zwergschnepfe":2,"Tringa ochropus":3,"Waldwasserläufer":3,"Passeriformes sp.":5,"unbest. Sperlingsvogel":5,"Tichodroma muraria":3,"Mauerläufer":3,"Aythya ferina x fuligula":3,"Hybrid Tafel- x Reiherente":3,"Hydrocoloeus minutus":3,"Zwergmöwe":3,"Ptyonoprogne rupestris":3,"Felsenschwalbe":3,"Aves sp.":5,"unbestimmter Vogel":5,"Ichthyaetus melanocephalus":3,"Schwarzkopfmöwe":3,"Corvus corone cornix":5,"Nebelkrähe":5,"Passer italiae":4,"Italiensperling":4,"Aythya fuligula x marila":3,"Hybrid Reiher- x Bergente":3,"Larus argentatus":2,"Silbermöwe":2,"Anas platyrhynchos f. domestica":5,"Hausente":5,"Melanitta fusca":3,"Samtente":3,"Falco columbarius":3,"Merlin":3,"Turdus torquatus":4,"Ringdrossel":4,"Carduelis citrinella":3,"Zitronenzeisig":3,"Aegithalos caudatus caudatus":2,"Schwanzmeise (ssp. caudatus)":2,"Scolopax rusticola":3,"Waldschnepfe":3,"Fringillidae sp.":4,"Fink, unbestimmt":4,"Haselhuhn":4,"Tetrastes bonasia":4,"Alpenschneehuhn":4,"Lagopus muta":4,"Auerhuhn":4,"Tetrao urogallus":4,"Birkhuhn":4,"Lyrurus tetrix":4,"Wachtel":4,"Coturnix coturnix":4,"Steinhuhn":4,"Alectoris graeca":4,"Rebhuhn":4,"Perdix perdix":4,"Ziegenmelker":4,"Caprimulgus europaeus":4,"Alpensegler":4,"Tachymarptis melba":4,"Mauersegler":4,"Apus apus":4,"Fahlsegler":4,"Apus pallidus":4,"Kuckuck":4,"Cuculus canorus":4,"Turteltaube":4,"Streptopelia turtur":4,"Wachtelkönig":4,"Crex crex":4,"Tüpfelsumpfhuhn":4,"Porzana porzana":4,"Kleines Sumpfhuhn":4,"Zapornia parva":4,"Flussregenpfeifer":4,"Charadrius dubius":4,"Flussseeschwalbe":4,"Sterna hirundo":4,"Zwergdommel":4,"Botaurus minutus":4,"Purpurreiher":4,"Ardea purpurea":4,"Wespenbussard":4,"Pernis apivorus":4,"Bartgeier":4,"Gypaetus barbatus":4,"Schlangenadler":4,"Circaetus gallicus":4,"Schwarzmilan":4,"Milvus migrans":4,"Raufusskauz":4,"Aegolius funereus":4,"Sperlingskauz":4,"Glaucidium passerinum":4,"Steinkauz":4,"Athene noctua":4,"Zwergohreule":4,"Otus scops":4,"Waldohreule":4,"Asio otus":4,"Uhu":4,"Bubo bubo":4,"Wiedehopf":4,"Upupa epops":4,"Bienenfresser":4,"Merops apiaster":4,"Wendehals":4,"Jynx torquilla":4,"Dreizehenspecht":4,"Picoides tridactylus":4,"Weissrückenspecht":4,"Dendrocopos leucotos":4,"Grauspecht":4,"Picus canus":4,"Baumfalke":4,"Falco subbuteo":4,"Pirol":4,"Oriolus oriolus":4,"Neuntöter":4,"Lanius collurio":4,"Alpenkrähe":4,"Pyrrhocorax pyrrhocorax":4,"Corvus corone":4,"Corvus cornix":4,"Mönchsmeise":4,"Heidelerche":4,"Lullula arborea":4,"Uferschwalbe":4,"Riparia riparia":4,"Mehlschwalbe":4,"Delichon urbicum":4,"Waldlaubsänger":4,"Phylloscopus sibilatrix":4,"Berglaubsänger":4,"Phylloscopus bonelli":4,"Fitis":4,"Phylloscopus trochilus":4,"Drosselrohrsänger":4,"Acrocephalus arundinaceus":4,"Teichrohrsänger":4,"Acrocephalus scirpaceus":4,"Sumpfrohrsänger":4,"Acrocephalus palustris":4,"Orpheusspötter":4,"Hippolais polyglotta":4,"Gelbspötter":4,"Hippolais icterina":4,"Rohrschwirl":4,"Locustella luscinioides":4,"Feldschwirl":4,"Locustella naevia":4,"Gartengrasmücke":4,"Sylvia borin":4,"Klappergrasmücke":4,"Curruca curruca":4,"Dorngrasmücke":4,"Curruca communis":4,"Troglodytes troglodytes":4,"Grauschnäpper":4,"Muscicapa striata":4,"Nachtigall":4,"Luscinia megarhynchos":4,"Blaukehlchen":4,"Luscinia svecica":4,"Trauerschnäpper":4,"Ficedula hypoleuca":4,"Halsbandschnäpper":4,"Ficedula albicollis":4,"Gartenrotschwanz":4,"Phoenicurus phoenicurus":4,"Steinrötel":4,"Monticola saxatilis":4,"Blaumerle":4,"Monticola solitarius":4,"Braunkehlchen":4,"Saxicola rubetra":4,"Steinschmätzer":4,"Oenanthe oenanthe":4,"Schneesperling":4,"Montifringilla nivalis":4,"Alpenbraunelle":4,"Prunella collaris":4,"Schafstelze":4,"Motacilla flava":4,"Brachpieper":4,"Anthus campestris":4,"Baumpieper":4,"Anthus trivialis":4,"Karmingimpel":4,"Carpodacus erythrinus":4,"Birkenzeisig":4,"Acanthis flammea":4,"Grauammer":4,"Emberiza calandra":4,"Emberiza schoeniclus":4,"Knäkente":4,"Spatula querquedula":4,"Zwergsäger":4,"Mergellus albellus":4,"Fischadler":4,"Pandion haliaetus":4};
/* ---------- KML-Import (offizieller Export von ornitho.ch) ---------- */
const MONATE = { januar: 1, februar: 2, 'märz': 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12,
  janvier: 1, 'février': 2, mars: 3, avril: 4, juin: 6, juillet: 7, 'août': 8, septembre: 9, octobre: 10, novembre: 11, 'décembre': 12 };
function kmlDate(t) { const m = String(t).match(/(\d{1,2})\.?\s+([A-Za-zÄÖÜäöüéû]+)\s+(\d{4})/); if (!m) return ''; const mo = MONATE[m[2].toLowerCase()]; return mo ? `${m[3]}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '' }
const unent = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
function parseKml(text) {
  const rows = [];
  for (const blk of String(text).split('<Placemark').slice(1)) {
    const nm = (blk.match(/<name>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/name>/) || [])[1] || '';
    const ds = unent((blk.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/) || [])[1] || '');
    const co = (blk.match(/<coordinates>\s*([-\d.]+)\s*,\s*([-\d.]+)/) || []);
    const sp = ds.match(/<b>\s*([^<]+?)\s*<\/b>\s*<span[^>]*>\s*\(([^)]+)\)/);
    const ort = (ds.match(/Ort<\/b>\s*:\s*<br\/?>\s*([^<]+?)\s*(?:-\s*[A-Za-zÄÖÜäöüé ]+\s*)?(?:\[[\d\s/.]+\])?\s*<br/) || [])[1] || '';
    const d = kmlDate(ds.split('<br')[0]);
    if (!sp || !co[1] || !d) continue;
    const cnt = (nm.trim().match(/^(\S+)\s/) || [])[1] || '';
    rows.push({ d, o: ort.replace(/\s*-\s*Schweiz\s*$/, '').trim(), a: +(+co[2]).toFixed(5), b: +(+co[1]).toFixed(5), n: sp[1].trim(), l: sp[2].trim(), r: RARTAB[sp[2].trim()] ?? RARTAB[sp[1].trim()] ?? 2, c: cnt === '1' ? '' : cnt });
  }
  return rows;
}
function rowsToPayload(rows, p) {
  const out = {}, byDay = {};
  for (const x of rows) (byDay[x.d] = byDay[x.d] || []).push(x);
  for (const [day, list] of Object.entries(byDay)) {
    const sp = [], si = {}, pl = {};
    for (const x of list) {
      const k = x.l + '|' + x.n; if (si[k] == null) { si[k] = sp.length; sp.push([x.n, x.l, x.r]) }
      const pk = x.o + '|' + x.a + '|' + x.b; (pl[pk] = pl[pk] || [x.d, x.o, x.a, x.b, []])[4].push(x.c ? [si[k], x.c] : si[k]);
    }
    out[day] = JSON.stringify({ sp, pl: Object.values(pl) });
  }
  return { t: 'birding-orn', v: 2, at: new Date().toISOString(), p, days: out };
}

$('#iKml').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  $('#iImp').textContent = 'Lese KML-Datei …';
  try {
    const rows = parseKml(await f.text());
    if (!rows.length) { $('#iImp').textContent = 'In dieser Datei wurden keine Beobachtungen gefunden. Ist es ein KML-Export von ornitho.ch?'; return }
    await importOrn(rowsToPayload(rows, { src: 'kml', file: f.name.slice(0, 80) }));
  } catch (er) { $('#iImp').textContent = 'Die Datei konnte nicht gelesen werden.' }
});

/* ---------- Import von ornitho.ch (über das Lesezeichen «Birding holen») ---------- */
const BM_SRC = "(async () => {\n  if (!/(^|\\.)ornitho\\.ch$/.test(location.hostname)) { alert('Bitte zuerst ornitho.ch öffnen und dann «Birding holen» antippen.'); return }\n  const old = document.getElementById('birding-box'); if (old) old.remove();\n  let P = { d: 5, r: 3, k: null };\n  try { const m = location.hash.match(/birding=([^&]+)/); if (m) P = Object.assign(P, JSON.parse(decodeURIComponent(m[1]))) } catch (e) {}\n  const K = ['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];\n  const days = Math.min(15, Math.max(1, +P.d || 5)), r = [2, 3, 9].includes(+P.r) ? +P.r : 3;\n  const ks = Array.isArray(P.k) && P.k.length ? P.k.filter(k => K.includes(k)) : K;\n  const box = document.createElement('div'); box.id = 'birding-box';\n  box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);background:#163d2f;color:#fff;font:15px/1.45 system-ui,-apple-system,sans-serif;padding:16px 18px;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.45);width:min(92vw,430px)';\n  document.body.appendChild(box);\n  const btn = 'background:#f6c90e;color:#1d1603;border:0;border-radius:10px;height:40px;padding:0 14px;font-weight:700;font-size:15px;margin:10px 8px 0 0;cursor:pointer';\n  const say = h => { box.innerHTML = '<b style=\"font-size:17px\">Birding</b><br>' + h + '<br><button id=\"bh-x\" style=\"' + btn + ';background:#fff;color:#163d2f\">Schliessen</button>'; box.querySelector('#bh-x').onclick = () => box.remove() };\n  const rTxt = r === 2 ? 'seltene Arten' : r === 3 ? 'wenig häufige und seltene Arten' : 'alle Arten';\n  say(`Hole ${rTxt}, letzte ${days} Tage, ${ks.length === 26 ? 'ganze Schweiz' : ks.join(', ')} …`);\n  const now = new Date(), dd = String(now.getDate()).padStart(2, '0'), mm = String(now.getMonth() + 1).padStart(2, '0');\n  const cat = { never: 1, veryrare: 1, rare: 1, unusual: r >= 3 ? 1 : 0, escaped: 0, common: r >= 9 ? 1 : 0, verycommon: r >= 9 ? 1 : 0 };\n  const bits = K.map(k => ks.includes(k) ? '1' : '0').join('') + '0'.repeat(25);\n  const base = location.origin + '/index.php?m_id=1351&content=observations_by_page&backlink=skip&p_c=duration&p_cc=-&sp_tg=1'\n    + `&sp_DateSynth=${dd}.${mm}.${now.getFullYear()}&sp_DChoice=offset&sp_DOffset=${days}&sp_SChoice=category`\n    + Object.entries(cat).map(([k, v]) => `&sp_Cat[${k}]=${v}`).join('')\n    + '&sp_PChoice=canton&sp_cC=' + bits\n    + '&sp_FChoice=list&sp_FGraphFormat=auto&sp_FMapFormat=none&sp_FDisplay=DATE_PLACE_SPECIES&sp_FOrder=ALPHA&sp_FOrderListSpecies=ALPHA&sp_FListSpeciesChoice=DATA&sp_FOrderSynth=ALPHA&sp_FGraphChoice=DATA&sp_DFormat=DESC&sp_FAltScale=250&sp_FAltChoice=DATA&sp_FExportFormat=XLS&txid=1&mp_current_page=';\n  const RAR = { verycommon: 5, common: 4, unusual: 3, rare: 2, veryrare: 1, never: 0 };\n  const rows = [];\n  let p = 1;\n  for (; p <= 400; p++) {\n    let j = null;\n    try { j = await (await fetch(base + p, { credentials: 'include' })).json() } catch (e) {}\n    const data = j && j.data; if (!data || !data.length) break;\n    for (const x of data) {\n      if (x.is_hidden || x.is_admin_hidden) continue;\n      const sa = x.species_array || {}; if (sa.rarity === 'escaped') continue;\n      const n = String(sa.name || '').replace(/\\|/g, ''); if (!n || !x.lat || !x.lon) continue;\n      rows.push({ d: String(x.date_raw || '').slice(0, 10), o: (x.listSubmenu && x.listSubmenu.title) || '', a: +(+x.lat).toFixed(5), b: +(+x.lon).toFixed(5), n, l: sa.latin_name || '', r: RAR[sa.rarity] ?? 9, c: String(x.birds_count_raw || '') });\n    }\n    box.firstChild && (box.innerHTML = `<b style=\"font-size:17px\">Birding</b><br>Seite ${p} · ${rows.length} Meldungen …`);\n    await new Promise(z => setTimeout(z, 300));\n  }\n  if (!rows.length) { say('Keine Meldungen gefunden. Bist du auf ornitho.ch und ist die Seite vollständig geladen?'); return }\n  const out = {}, byDay = {};\n  for (const x of rows) (byDay[x.d] = byDay[x.d] || []).push(x);\n  for (const [day, list] of Object.entries(byDay)) {\n    const sp = [], si = {}, pl = {};\n    for (const x of list) {\n      const k = x.l + '|' + x.n; if (si[k] == null) { si[k] = sp.length; sp.push([x.n, x.l, x.r]) }\n      const pk = x.o + '|' + x.a + '|' + x.b; (pl[pk] = pl[pk] || [x.d, x.o, x.a, x.b, []])[4].push(x.c && x.c !== '1' ? [si[k], x.c] : si[k]);\n    }\n    out[day] = JSON.stringify({ sp, pl: Object.values(pl) });\n  }\n  const payload = { t: 'birding-orn', v: 2, at: new Date().toISOString(), p: { d: days, r, k: ks }, days: out };\n  let ok = false;\n  if (window.opener) {\n    const ack = new Promise(res => { const h = e => { if (e.data && e.data.t === 'birding-ok') { removeEventListener('message', h); res(true) } }; addEventListener('message', h); setTimeout(() => res(false), 4000) });\n    try { window.opener.postMessage(payload, '*'); ok = await ack } catch (e) {}\n  }\n  if (ok) { say(`Fertig: ${rows.length} Meldungen in deine App übertragen. Du kannst dieses Fenster schliessen.`); return }\n  const txt = JSON.stringify(payload);\n  say(`${rows.length} Meldungen geholt. Tippe auf «Kopieren», gehe zurück in die App und tippe dort im Info-Tab auf «Daten einfügen».<br><button id=\"bh-c\" style=\"${btn}\">Kopieren</button><textarea id=\"bh-t\" readonly style=\"width:100%;height:60px;margin-top:10px;font-size:12px;border-radius:8px;border:0;padding:6px\"></textarea>`);\n  const ta = box.querySelector('#bh-t'); ta.value = txt;\n  box.querySelector('#bh-c').onclick = async ev => {\n    const b = ev.target;\n    try { await navigator.clipboard.writeText(txt); b.textContent = 'Kopiert' }\n    catch (e) { ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); try { document.execCommand('copy'); b.textContent = 'Kopiert' } catch (e2) { b.textContent = 'Bitte Text markieren und kopieren' } }\n  };\n})();";
const BM_URL = 'javascript:' + encodeURIComponent(BM_SRC);
$('#bmLink').href = BM_URL;
$('#bmLink').addEventListener('click', e => { e.preventDefault(); $('#iImp').textContent = 'Diesen Knopf nicht anklicken, sondern mit der Maus in die Lesezeichenleiste ziehen.' });
$('#bmCopy').addEventListener('click', async e => { const b = e.target;
  try { await navigator.clipboard.writeText(BM_URL); b.textContent = 'Kopiert' }
  catch (er) { const t = document.createElement('textarea'); t.value = BM_URL; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); b.textContent = 'Kopiert' } catch (e2) { b.textContent = 'Kopieren nicht möglich' } t.remove() } });
try { const a = localStorage.getItem('fD'), b = localStorage.getItem('fR'); if (a) $('#fD').value = a; if (b) $('#fR').value = b } catch (e) {}
$('#iFetch').addEventListener('click', () => {
  if (!online()) { $('#iImp').textContent = 'Zum Holen neuer Meldungen brauchst du Internet. Die zuletzt geholten Meldungen bleiben sichtbar.'; return }
  const fd = +$('#fD').value || 15, fr = +$('#fR').value || 3;
  try { localStorage.setItem('fD', fd); localStorage.setItem('fR', fr) } catch (e) {}
  const q = encodeURIComponent(JSON.stringify({ d: fd, r: fr, k: S.kt }));
  window.open(`https://www.ornitho.ch/index.php?m_id=4&sp_DOffset=${fd}#birding=${q}`, '_blank');
  $('#iImp').textContent = 'ornitho.ch ist geöffnet – tippe dort auf dein Lesezeichen «Birding holen».';
});
window.addEventListener('message', e => {
  if (e.origin !== 'https://www.ornitho.ch' && e.origin !== 'https://ornitho.ch') return;
  const v = e.data; if (!v || v.t !== 'birding-orn') return;
  try { e.source && e.source.postMessage({ t: 'birding-ok' }, e.origin) } catch (er) {}
  importOrn(v);
});
$('#iPasteGo').addEventListener('click', async () => { let v;
  try { v = JSON.parse($('#iPaste').value.trim()) } catch (e) { $('#iImp').textContent = 'Das sieht nicht nach Birding-Daten aus. Bitte auf ornitho.ch nochmals «Kopieren» tippen.'; return }
  if (await importOrn(v)) $('#iPaste').value = '' });
async function importOrn(v) {
  if (!v || v.t !== 'birding-orn' || !v.days || typeof v.days !== 'object') { $('#iImp').textContent = 'Ungültige Daten.'; return false }
  if (!uid) { $('#iImp').textContent = 'Bitte zuerst anmelden.'; return false }
  const entries = Object.entries(v.days).filter(([d, j]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof j === 'string' && j.length < 950000);
  if (!entries.length) { $('#iImp').textContent = 'Keine Meldungen in den Daten.'; return false }
  $('#iImp').textContent = 'Speichere Meldungen …';
  try {
    const at = typeof v.at === 'string' ? v.at.slice(0, 40) : new Date().toISOString(), f = JSON.stringify(v.p || {}).slice(0, 500);
    const keep = new Set(entries.map(x => x[0]));
    for (const [d, json] of entries) await setDoc(doc(fs, 'orn', d), { d, at, json, f });
    const snap = await getDocs(collection(fs, 'orn'));
    for (const x of snap.docs) if (!keep.has(x.id)) await deleteDoc(x.ref);
    await loadOrn();
    $('#iImp').textContent = `Meldungen übernommen (${entries.length} ${entries.length === 1 ? 'Tag' : 'Tage'}).`;
    if (view !== 'info') { location.hash = 'info'; setView('info') }
    return true;
  } catch (e) { $('#iImp').textContent = 'Speichern fehlgeschlagen: ' + (e && (e.code || e.message)); return false }
}

/* ---------- Navigation & Events ---------- */
function setView(v) { view = ['sichtungen', 'info', 'fotos'].includes(v) ? v : 'fotos';
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
  $('#sv').hidden = view !== 'sichtungen'; $('#iv').hidden = view !== 'info'; $('main').hidden = view !== 'fotos'; $('.tools').hidden = view !== 'fotos';
  if (view === 'info') renderInfo();
  if (view === 'sichtungen') { renderSights(); if (oMode === 'map') setMode('map'); else renderOrn() } }
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.v; setView(b.dataset.v) }));
window.addEventListener('hashchange', () => setView(location.hash.slice(1)));
$('#grid').addEventListener('click', e => { const st = e.target.closest('[data-star]'); if (st) { e.stopPropagation(); toggleStar(st.dataset.star); return } const b = e.target.closest('.sp'); if (b) openSp(b.dataset.id) });
$('#strip').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) { sel = b.dataset.p; fillDetail() } });
$('#q').addEventListener('input', e => { query = e.target.value; render() });
document.querySelectorAll('.seg[aria-label=Filter] button').forEach(b => b.addEventListener('click', () => { filter = b.dataset.f; document.querySelectorAll('.seg[aria-label=Filter] button').forEach(x => x.setAttribute('aria-pressed', x === b)); render() }));
$('#file').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; upload(f) });
$('#delPhoto').addEventListener('click', removePhoto);
$('#mkCover').addEventListener('click', makeCover);
$('#delSp').addEventListener('click', delSpecies);
$('#saveMeta').addEventListener('click', saveMeta);
$('#close').addEventListener('click', closeAll);
$('#addBtn').addEventListener('click', () => { $('#ov2').classList.add('on'); setTimeout(() => $('#aName').focus(), 50) });
$('#aCancel').addEventListener('click', closeAll);
$('#aName').addEventListener('input', e => e.target.setCustomValidity(''));
$('#addF').addEventListener('submit', addSpecies);
['#ov', '#ov2'].forEach(s => $(s).addEventListener('click', e => { if (e.target === e.currentTarget) closeAll() }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll();
  if (!$('#ov').classList.contains('on') || !cur || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); navSpecies(e.key === 'ArrowRight' ? 1 : -1) }
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && photos[cur.id] && photos[cur.id].items.length > 1) { e.preventDefault(); navPhoto(e.key === 'ArrowDown' ? 1 : -1) } });
$('#sDate').value = today();
try { if (localStorage.getItem('oMode') === 'map') oMode = 'map' } catch (e) {}

/* ---------- Start ---------- */
(async () => {
  render();
  if (firebaseConfig.apiKey.startsWith('HIER')) { $('#login').hidden = false; $('#lErr').textContent = 'Firebase ist noch nicht eingerichtet: Bitte config.js ausfüllen (siehe Anleitung).' }
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- Offline ---------- */
function netState() { const off = !online(); $('#offl').hidden = !off; document.body.classList.toggle('offline', off) }
window.addEventListener('online', () => { netState(); toast('Wieder online'); if (uid) loadOrn() });
window.addEventListener('offline', () => { netState(); toast('Offline – du siehst die gespeicherten Daten') });
netState();

// Kartenausschnitt für unterwegs speichern
function tileUrls() {
  if (!MAP) return [];
  const layer = document.querySelector('.lsw button[data-l][aria-pressed=true]'), name = layer && layer.dataset.l === 'luft' ? 'ch.swisstopo.swissimage' : 'ch.swisstopo.pixelkarte-farbe';
  const b = MAP.getBounds(), z0 = Math.max(7, Math.round(MAP.getZoom())), urls = [];
  const tx = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), ty = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z) };
  const add = z => { for (let x = tx(b.getWest(), z); x <= tx(b.getEast(), z); x++) for (let y = ty(b.getNorth(), z); y <= ty(b.getSouth(), z); y++) urls.push(`https://wmts.geo.admin.ch/1.0.0/${name}/default/current/3857/${z}/${x}/${y}.jpeg`) };
  for (let z = 7; z < z0; z++) add(z);
  for (let z = z0; z <= Math.min(z0 + 4, 18); z++) { const before = urls.length; add(z); if (urls.length > 2500) { urls.length = before; break } }
  return urls;
}
$('#tileSave').addEventListener('click', async () => {
  const msg = $('#tileMsg');
  if (!online()) { msg.textContent = 'Zum Speichern der Karte brauchst du Internet.'; return }
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) { msg.textContent = 'Bitte die App einmal neu laden und dann nochmals versuchen.'; return }
  const urls = tileUrls(); if (!urls.length) return;
  const zmax = +urls[urls.length - 1].split('/').slice(-3)[0];
  $('#tileSave').disabled = true; msg.textContent = `Speichere ${urls.length} Kartenteile (ca. ${Math.round(urls.length * 22 / 1024)} MB) …`;
  const ch = new MessageChannel();
  ch.port1.onmessage = e => { const d = e.data;
    msg.textContent = d.end ? `Fertig: Dieser Ausschnitt ist offline verfügbar bis Zoomstufe ${zmax}${d.fail ? ` (${d.fail} Teile fehlgeschlagen)` : ''}.` : `Speichere Karte … ${d.done} von ${d.total}`;
    if (d.end) $('#tileSave').disabled = false };
  navigator.serviceWorker.controller.postMessage({ t: 'tiles', urls }, [ch.port2]);
});

/* ---------- Sicherung: Excel und Fotos als ZIP ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }
// ZIP ohne Komprimierung (Fotos sind schon komprimiert)
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (const f of files) {
    const name = enc.encode(f.name), data = f.data, crc = f.crc, size = data.size ?? data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
    h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(h.buffer, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
    c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    cen.push(c.buffer, name); off += 30 + name.length + size;
  }
  const cs = cen.reduce((t, x) => t + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e.buffer], { type: 'application/zip' });
}
const xesc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
function sheetXml(rows, widths) {
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - 1 - m) / 26 } return s };
  const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = col(ci) + (ri + 1);
    if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${ri === 0 ? ' s="1"' : ''}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${ri === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xesc(v)}</t></is></c>` }).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData></worksheet>`;
}
function makeXlsx(sheets) {
  const enc = new TextEncoder(), f = (name, txt) => { const data = enc.encode(txt); return { name, data, crc: crc32(data) } };
  const files = [
    f('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    f('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    f('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xesc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    f('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    f('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF163D2F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
    ...sheets.map((s, i) => f(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows, s.w)))
  ];
  return new Blob([makeZip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function saveBlob(blob, name) {
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
function backupRows() {
  const sl = Object.values(sights).sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.at - b.at).map(x => { const c = parseCo(x.coord);
    return [x.art, x.date, x.ort, x.coord, c ? +c[0].toFixed(5) : '', c ? +c[1].toFixed(5) : '', x.note, c ? gmaps(c[0], c[1]) : ''] });
  const pl = [];
  for (const sp of species()) { const p = photos[sp.id]; if (!p) continue;
    for (const it of p.items) pl.push([sp.name, sp.lat, it.date, it.place, it.note, it.file || '', it.size ? +(it.size / 1048576).toFixed(2) : '', it.w && it.h ? `${it.w} × ${it.h}` : '', it.id === (p.cover || p.items[0].id) ? 'ja' : '', `${slug(sp.name)}/${zipName(it)}`]) }
  const done = new Set(Object.keys(photos)), al = species().map(sp => [sp.name, sp.lat, done.has(sp.id) ? 'ja' : 'nein', photos[sp.id] ? photos[sp.id].items.length : 0]);
  return [
    { name: 'Sichtungen', w: [24, 12, 28, 26, 11, 11, 40, 50], rows: [['Art', 'Datum', 'Ort', 'Koordinaten (Eingabe)', 'Breite', 'Länge', 'Notiz', 'Google Maps'], ...sl] },
    { name: 'Fotos', w: [24, 28, 12, 30, 40, 26, 10, 14, 10, 40], rows: [['Art', 'Wissenschaftlich', 'Datum', 'Ort', 'Notiz', 'Originaldatei', 'MB', 'Pixel', 'Titelbild', 'Datei im Fotos-ZIP'], ...pl] },
    { name: 'Artenliste', w: [24, 30, 12, 8], rows: [['Art', 'Wissenschaftlich', 'Foto vorhanden', 'Fotos'], ...al] }
  ];
}
function zipName(it) { const ext = (it.path.match(/\.([a-z0-9]+)$/i) || ['', 'jpg'])[1].toLowerCase(); return `${it.date || 'ohne-datum'}_${it.id}.${ext}` }
$('#bkXlsx').addEventListener('click', () => {
  try { saveBlob(makeXlsx(backupRows()), `Birding-Sicherung-${today()}.xlsx`); $('#bkMsg').textContent = 'Excel-Datei erstellt.' }
  catch (e) { $('#bkMsg').textContent = 'Excel-Datei konnte nicht erstellt werden.' } });
$('#bkZip').addEventListener('click', async () => {
  const b = $('#bkZip'), msg = $('#bkMsg');
  const list = []; for (const sp of species()) { const p = photos[sp.id]; if (p) for (const it of p.items) list.push({ sp, it }) }
  if (!list.length) { msg.textContent = 'Noch keine Fotos vorhanden.'; return }
  if (!online()) { msg.textContent = 'Für das Herunterladen der Fotos brauchst du Internet.'; return }
  const mb = list.reduce((t, x) => t + (x.it.size || 0), 0) / 1048576;
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = `Ja, ${list.length} Fotos (ca. ${Math.round(mb)} MB) herunterladen`; msg.textContent = mb > 500 ? 'Das ist viel – am besten am PC und im WLAN machen.' : 'Am besten im WLAN machen.'; return }
  b.dataset.armed = ''; b.disabled = true; b.textContent = 'Fotos als ZIP herunterladen';
  const files = [], fail = []; let i = 0;
  for (const { sp, it } of list) { i++; msg.textContent = `Lade Foto ${i} von ${list.length} …`;
    try { const r = await fetch(full(it)); if (!r.ok) throw new Error(r.status); const buf = new Uint8Array(await r.arrayBuffer());
      files.push({ name: `Birding-Fotos/${slug(sp.name)}/${zipName(it)}`, data: buf, crc: crc32(buf) }) }
    catch (e) { fail.push(sp.name) } }
  try { const xl = makeXlsx(backupRows()), xb = new Uint8Array(await xl.arrayBuffer()); files.push({ name: 'Birding-Fotos/Uebersicht.xlsx', data: xb, crc: crc32(xb) }) } catch (e) {}
  if (files.length > 1) saveBlob(makeZip(files), `Birding-Fotos-${today()}.zip`);
  msg.textContent = files.length > 1 ? `ZIP erstellt: ${files.length - 1} Fotos${fail.length ? `, ${fail.length} nicht ladbar (${[...new Set(fail)].slice(0, 5).join(', ')})` : ''}.` : 'Die Fotos konnten nicht geladen werden.';
  b.disabled = false });

/* ---------- Ansicht der Fotoliste: Sortierung und Anzahl pro Reihe ---------- */
function fillView() {
  document.querySelectorAll('#vSort button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === vset.sort));
  document.querySelectorAll('#vCols button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === vset.cols));
}
function saveView() { try { localStorage.setItem('fView', JSON.stringify(vset)) } catch (e) {} fillView(); render() }
$('#viewBtn').addEventListener('click', () => { const p = $('#viewPanel'), show = p.hidden; p.hidden = !show; $('#viewBtn').setAttribute('aria-expanded', show); if (show) fillView() });
document.querySelectorAll('#vSort button').forEach(b => b.addEventListener('click', () => { vset.sort = b.dataset.v; saveView() }));
document.querySelectorAll('#vCols button').forEach(b => b.addEventListener('click', () => { vset.cols = b.dataset.v; saveView() }));
fillView();

/* ---------- Eigene Art umbenennen ---------- */
$('#dEdit').addEventListener('click', () => { if (!cur) return; $('#eName').value = cur.name; $('#eLat').value = cur.lat || ''; $('#eName').setCustomValidity(''); $('#dHead').hidden = true; $('#eF').hidden = false; $('#eName').focus() });
$('#eCancel').addEventListener('click', () => { $('#eF').hidden = true; $('#dHead').hidden = false });
attachSug($('#eName'), $('#eSug'), () => VWSUG.filter(n => !spByName(n) || (cur && vwNorm(n) === vwNorm(cur.name))), n => { const v = vwFind(n); if (v) $('#eLat').value = v[1] });
$('#eName').addEventListener('input', () => { $('#eName').setCustomValidity(''); const v = vwFind($('#eName').value); if (v) $('#eLat').value = v[1] });
$('#eF').addEventListener('submit', e => { e.preventDefault(); if (!cur) return;
  const v = vwFind($('#eName').value), name = v ? v[0] : $('#eName').value.trim(), lat = $('#eLat').value.trim() || (v ? v[1] : '');
  if (!name) return; const other = species().find(s => s.id !== cur.id && vwNorm(s.name) === vwNorm(name));
  if (other) { $('#eName').setCustomValidity('Diese Art ist schon in der Liste'); $('#eName').reportValidity(); return }
  const id = cur.id; custom[id] = { name, lat }; bg(setDoc(doc(fs, `users/${uid}/species/${id}`), { name, lat }));
  if (photos[id]) { photos[id] = { ...photos[id], name }; bg(savePh(id, photos[id])) }
  cur = species().find(s => s.id === id) || cur; render(); fillDetail();
  $('#dName').textContent = cur.name; $('#dLat').textContent = cur.lat; $('#eF').hidden = true; $('#dHead').hidden = false; toast('Art gespeichert') });

/* ---------- Schnelle Anzeigeversion für ältere Fotos nachträglich erstellen ---------- */
function midTodo() {
  const l = []; for (const [id, p] of Object.entries(photos)) for (const it of p.items)
    if (!it.midUrl && it.url && !(it.w && it.h && Math.max(it.w, it.h) <= 2400)) l.push({ id, it });
  return l;
}
function midInfo() { const n = midTodo().length, b = $('#midGo');
  $('#midMsg').textContent = n ? `${n} ältere ${n === 1 ? 'Foto hat' : 'Fotos haben'} noch keine schnelle Anzeigeversion.` : 'Alle Fotos haben eine schnelle Anzeigeversion.';
  b.hidden = !n }
let midRun = false;
$('#midGo').addEventListener('click', async () => {
  if (midRun) return; if (!online()) { $('#midMsg').textContent = 'Dafür brauchst du Internet.'; return }
  const todo = midTodo(); if (!todo.length) return midInfo();
  midRun = true; const b = $('#midGo'); b.disabled = true; let ok = 0, fail = 0;
  for (let k = 0; k < todo.length; k++) { const { id, it } = todo[k];
    $('#midMsg').textContent = `Erstelle Anzeigeversion ${k + 1} von ${todo.length} … (die App bleibt bedienbar)`;
    try {
      const r = await withTimeout(fetch(it.url), 120000); if (!r.ok) throw new Error(r.status);
      const blob = await r.blob(); const { i, u } = await loadImg(blob);
      const w = i.naturalWidth, h = i.naturalHeight, big = Math.max(w, h) > 2400, md = big ? await toJpeg(i, 2048, .86) : null; URL.revokeObjectURL(u);
      const p0 = photos[id]; if (!p0) continue; const idx = p0.items.findIndex(x => x.id === it.id); if (idx < 0) continue;
      let upd = { ...p0.items[idx], w: w || it.w, h: h || it.h };
      if (md) { const mpath = it.path.replace(/\.[a-z0-9]+$/i, '') + '_mid.jpg'; upd.midUrl = await put(mpath, md); upd.midPath = mpath }
      const p1 = photos[id]; const items = [...p1.items]; const j = items.findIndex(x => x.id === it.id); if (j < 0) continue; items[j] = upd;
      photos[id] = { ...p1, items }; bg(savePh(id, photos[id])); ok++;
    } catch (e) { fail++ }
  }
  midRun = false; b.disabled = false; midInfo();
  toast(`${ok} Anzeigeversion${ok === 1 ? '' : 'en'} erstellt${fail ? `, ${fail} nicht möglich` : ''}`, 4000);
  if (fail) $('#midMsg').textContent += ` ${fail} Foto${fail === 1 ? '' : 's'} konnte${fail === 1 ? '' : 'n'} nicht verarbeitet werden (z. B. HEIC-Format am PC).`;
});

/* ---------- Foto gross ansehen und zoomen ---------- */
const zv = { s: 1, x: 0, y: 0, pts: new Map(), start: null, lastTap: 0 };
function zApply(anim) { const img = $('#zImg'); img.style.transition = anim ? 'transform .2s ease-out' : 'none'; img.style.transform = `translate(${zv.x}px, ${zv.y}px) scale(${zv.s})` }
function zClamp() { const img = $('#zImg'), box = $('#zv').getBoundingClientRect();
  if (zv.s <= 1) { zv.s = 1; zv.x = 0; zv.y = 0; return }
  const w = img.offsetWidth * zv.s, h = img.offsetHeight * zv.s, mx = Math.max(0, (w - box.width) / 2), my = Math.max(0, (h - box.height) / 2);
  zv.x = Math.min(mx, Math.max(-mx, zv.x)); zv.y = Math.min(my, Math.max(-my, zv.y)) }
function zZoomAt(cx, cy, ns) { const box = $('#zv').getBoundingClientRect(), ox = cx - box.left - box.width / 2, oy = cy - box.top - box.height / 2;
  ns = Math.min(8, Math.max(1, ns)); const k = ns / zv.s; zv.x = ox - (ox - zv.x) * k; zv.y = oy - (oy - zv.y) * k; zv.s = ns; zClamp() }
function openZoom(it) {
  if (!it) return; const v = $('#zv'), img = $('#zImg'); zv.s = 1; zv.x = 0; zv.y = 0; zv.pts.clear();
  const lo = mid(it), hi = full(it); img.src = lo; zApply(); v.hidden = false; document.body.classList.add('zoomon');
  $('#zHint').textContent = 'Zum Zoomen spreizen oder doppelt tippen'; $('#zHint').classList.add('on'); setTimeout(() => $('#zHint').classList.remove('on'), 2500);
  if (hi && hi !== lo) { const tok = (zv.tok = (zv.tok || 0) + 1), i2 = new Image(); i2.onload = () => { if (zv.tok === tok && !v.hidden) img.src = hi }; i2.src = hi }
}
function closeZoom() { $('#zv').hidden = true; document.body.classList.remove('zoomon'); zv.tok = (zv.tok || 0) + 1 }
$('#dBig').addEventListener('click', e => { if (e.target.closest('[data-nav]')) return; if (e.target.tagName !== 'IMG' || !cur || !photos[cur.id]) return;
  const it = photos[cur.id].items.find(x => x.id === sel); openZoom(it) });
$('#zClose').addEventListener('click', closeZoom);
{ const v = $('#zv');
  v.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; v.setPointerCapture(e.pointerId); zv.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zv.pts.size === 2) { const [a, b] = [...zv.pts.values()]; zv.start = { d: Math.hypot(a.x - b.x, a.y - b.y), s: zv.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x: zv.x, y: zv.y } }
    else zv.start = { px: e.clientX, py: e.clientY, x: zv.x, y: zv.y, moved: false } });
  v.addEventListener('pointermove', e => { if (!zv.pts.has(e.pointerId)) return; zv.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zv.pts.size === 2 && zv.start && zv.start.d) { const [a, b] = [...zv.pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      zv.s = zv.start.s; zv.x = zv.start.x + (cx - zv.start.cx); zv.y = zv.start.y + (cy - zv.start.cy); zZoomAt(cx, cy, zv.start.s * d / zv.start.d); zApply() }
    else if (zv.pts.size === 1 && zv.start && zv.start.px != null) { const dx = e.clientX - zv.start.px, dy = e.clientY - zv.start.py; if (Math.hypot(dx, dy) > 6) zv.start.moved = true;
      if (zv.s > 1) { zv.x = zv.start.x + dx; zv.y = zv.start.y + dy; zClamp(); zApply() } else { $('#zImg').style.transform = `translateY(${dy}px)`; $('#zImg').style.opacity = String(1 - Math.min(.6, Math.abs(dy) / 400)) } } });
  const up = e => { if (!zv.pts.has(e.pointerId)) return; const st = zv.start; zv.pts.delete(e.pointerId);
    if (zv.pts.size === 1) { const [a] = [...zv.pts.values()]; zv.start = { px: a.x, py: a.y, x: zv.x, y: zv.y, moved: true }; return }
    if (zv.pts.size) return; $('#zImg').style.opacity = '';
    if (st && st.px != null && zv.s === 1) { const dy = e.clientY - st.py; if (Math.abs(dy) > 120) { closeZoom(); return } zApply(true) }
    if (st && st.px != null && !st.moved) { const now = Date.now();
      if (now - zv.lastTap < 300) { zZoomAt(e.clientX, e.clientY, zv.s > 1.2 ? 1 : 2.5); zApply(true); zv.lastTap = 0 } else zv.lastTap = now }
    zv.start = null };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  v.addEventListener('wheel', e => { e.preventDefault(); zZoomAt(e.clientX, e.clientY, zv.s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025))); zApply() }, { passive: false });
  v.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault() }, { passive: false });
  document.addEventListener('keydown', e => { if (v.hidden) return; if (/^Arrow/.test(e.key)) { e.stopImmediatePropagation(); return } if (e.key === 'Escape') { e.stopImmediatePropagation(); closeZoom() } else if (e.key === '+' || e.key === '=') { const b = v.getBoundingClientRect(); zZoomAt(b.width / 2, b.height / 2, zv.s * 1.4); zApply(true) } else if (e.key === '-') { const b = v.getBoundingClientRect(); zZoomAt(b.width / 2, b.height / 2, zv.s / 1.4); zApply(true) } }, true);
}

/* ---------- Merkliste (Stern) ---------- */
function saveStars() { if (uid) bg(setDoc(doc(fs, `users/${uid}/settings/stars`), { ids: [...stars] })) }
function toggleStar(id) { if (stars.has(id)) stars.delete(id); else stars.add(id); saveStars(); render(); if (cur && cur.id === id) starUI();
  const sp = species().find(s => s.id === id); if (sp) toast(stars.has(id) ? `${sp.name} auf der Merkliste` : `${sp.name} von der Merkliste entfernt`, 1800) }
function starUI() { const on = cur && stars.has(cur.id), b = $('#dStar'); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); b.title = on ? 'Von der Merkliste entfernen' : 'Auf die Merkliste'; b.setAttribute('aria-label', b.title) }
$('#dStar').addEventListener('click', () => { if (cur) toggleStar(cur.id) });
$('#starClear').addEventListener('click', () => { const b = $('#starClear');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Wirklich alle entfernen?'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Liste leeren' }, 4000); return }
  b.dataset.armed = ''; b.textContent = 'Liste leeren'; stars.clear(); saveStars(); render(); toast('Merkliste geleert') });
