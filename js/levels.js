const chapters = [
  {name:'El taller', rank:'Iniciación', art:'workshop'},
  {name:'La pasarela', rank:'Fácil', art:'workshop'},
  {name:'Las turbinas', rank:'Intermedia', art:'turbines'},
  {name:'La subestación', rank:'Avanzada', art:'turbines'},
  {name:'La bóveda', rank:'Experta', art:'vault'},
  {name:'El núcleo', rank:'Maestra', art:'vault'},
];

function room(name, hint, floors, {start=[92,420], marks=[], plates=[], fuses=[], gate, pulse, exit=[859,floors.at(-1)[1]]}={}) {
  return {name,hint,floors,start,marks,plates,fuses,gate,pulse,exit};
}

const levels = [
  // 01–05 · El taller
  room('En marcha','Párate sobre el interruptor naranja y pulsa R. Salta sobre tu copia y cruza el hueco.',
    [[45,420,345],[473,420,435]],{plates:[[226,420]],gate:[745,420]}),
  room('Hazte escalón','Deja una copia en la marca verde con R. Espera y salta sobre ella para subir.',
    [[45,420,407],[450,310,458]],{marks:[[380,420]],exit:[856,310]}),
  room('Toma impulso','Deja tu copia sobre el interruptor de la segunda plataforma. El último salto es cuesta arriba.',
    [[45,420,257],[389,420,165],[626,366,282]],{plates:[[452,420]],gate:[780,366]}),
  room('Un botón ocupado','Deja una copia sobre el interruptor y vuelve a pasar por encima de ella.',
    [[45,420,863]],{plates:[[306,420]],gate:[745,420]}),
  room('Entre andamios','Deja tu escalón junto a la pared. Una vez arriba, salta otra vez para cruzar el hueco.',
    [[45,420,429],[474,311,185],[750,311,158]],{marks:[[419,420]]}),

  // 06–10 · La pasarela
  room('Sostén el botón','Deja una copia quieta en el botón. Después salta el hueco y cruza la compuerta.',
    [[45,420,359],[527,420,381]],{plates:[[247,420]],gate:[745,420],exit:[856,420]}),
  room('Escalera de cobre','Sube a la pasarela con una copia. El salto siguiente te deja un piso más arriba.',
    [[45,420,360],[405,315,222],[700,261,208]],{marks:[[351,420]]}),
  room('Puesto remoto','El interruptor está al otro lado del primer hueco. Guarda un recorrido que llegue hasta él.',
    [[45,420,294],[435,420,236],[770,420,138]],{plates:[[525,420]],gate:[809,420],exit:[879,420]}),
  room('Falta una pieza','Deja una copia en el interruptor y recoge el fusible con el robot rojo.',
    [[45,420,301],[457,420,451]],{plates:[[193,420]],fuses:[[390,314]],gate:[782,420]}),
  room('Pareja de guardia','Activa los dos interruptores a la vez con dos copias.',
    [[45,420,515],[664,420,244]],{plates:[[225,420],[425,420]],gate:[765,420]}),

  // 11–15 · Las turbinas
  room('Turno triple','Necesitas un escalón y dos interruptores pulsados. Cada copia repite tus movimientos.',
    [[45,420,499],[541,310,367]],{marks:[[455,420]],plates:[[236,420],[643,310]],gate:[776,310],exit:[856,310]}),
  room('Dos plantas','El primer interruptor está abajo. Guarda otro recorrido que suba y encuentre el segundo.',
    [[45,420,405],[450,315,458]],{marks:[[377,420]],plates:[[227,420],[675,315]],gate:[799,315]}),
  room('Foso de mantenimiento','Deja copias en los dos primeros andamios y cruza los dos huecos.',
    [[45,420,248],[405,420,226],[746,420,162]],{plates:[[205,420],[510,420]],gate:[811,420],exit:[876,420]}),
  room('Relevo de altura','Encuentra un punto que sirva de escalón. El interruptor alto sostiene la salida.',
    [[45,420,381],[426,308,215],[747,308,161]],{marks:[[359,420]],plates:[[559,308]],gate:[812,308],exit:[876,308]}),
  room('Tres puestos','Reparte tus tres copias por el taller y conserva los tres interruptores activos.',
    [[45,420,563],[711,420,197]],{plates:[[215,420],[363,420],[510,420]],gate:[799,420]}),

  // 16–20 · La subestación
  room('Cortocircuito','Recoge ambos fusibles con el robot rojo. Usa una copia para subir y salta el hueco.',
    [[45,420,455],[495,307,173],[780,307,128]],{marks:[[418,420]],fuses:[[263,388],[725,205]]}),
  room('Salto de tensión','Lleva una copia al interruptor. Los fusibles están por encima de los dos huecos.',
    [[45,420,276],[427,420,212],[751,420,157]],{plates:[[192,420]],fuses:[[371,313],[695,314]],gate:[817,420],exit:[878,420]}),
  room('Calor residual','Cruza el hueco para dejar una copia en el interruptor. Recoge los fusibles y espera a que se apague el láser.',
    [[45,420,344],[494,420,414]],{plates:[[589,420]],fuses:[[444,315],[667,388]],pulse:[745,420,162,74,20],gate:[814,420]}),
  room('Contador por pisos','Sube con una copia, recoge la carga de abajo y espera el pulso que abre el paso.',
    [[45,420,435],[480,311,190],[773,311,135]],{marks:[[401,420]],fuses:[[208,391],[723,213]],pulse:[842,311,150,68,20],exit:[890,311]}),
  room('Pico de consumo','Reúne los dos fusibles y mantén el interruptor pulsado antes de cruzar el láser.',
    [[45,420,300],[458,420,197],[759,420,149]],{plates:[[542,420]],fuses:[[193,392],[703,313]],gate:[861,420],pulse:[815,420,144,69,15],exit:[898,420]}),

  // 21–25 · La bóveda
  room('Turno de inspección','Reúne los fusibles y mantén los dos interruptores pulsados. Reserva espacio para saltar sobre tus copias.',
    [[45,420,499],[541,310,170],[821,310,99]],{marks:[[455,420]],plates:[[236,420],[643,310]],fuses:[[123,392],[466,322],[743,215]],gate:[861,310],exit:[900,310]}),
  room('Carga fantasma','Dos copias sostienen la ruta. Aprovecha el primer salto para recoger un fusible.',
    [[45,420,305],[462,420,225],[796,420,128]],{plates:[[228,420],[577,420]],fuses:[[409,311],[741,314]],gate:[876,420],exit:[915,420]}),
  room('Horizonte breve','Usa la copia para subir. La ventana verde dura poco: espera cerca del láser.',
    [[45,420,373],[418,300,246],[775,300,141]],{marks:[[348,420]],plates:[[560,300]],fuses:[[718,197]],gate:[871,300],pulse:[821,300,128,49,25],exit:[903,300]}),
  room('La línea de los tres','Deja una copia por interruptor. Al llegar al segundo andamio, salta el foso.',
    [[45,420,311],[472,420,206],[788,420,127]],{plates:[[208,420],[559,420],[648,420]],fuses:[[417,315],[732,313]],gate:[869,420],exit:[903,420]}),
  room('Latido de la bóveda','Dos interruptores y tres fusibles. El láser añade un segundo ritmo a la ruta.',
    [[45,420,470],[514,307,181],[808,307,112]],{marks:[[438,420]],plates:[[222,420],[625,307]],fuses:[[125,392],[443,319],[738,212]],gate:[880,307],pulse:[848,307,133,48,62],exit:[912,307]}),

  // 26–30 · El núcleo
  room('Tres memorias','Programa las tres copias y recoge los fusibles por encima de ambos huecos.',
    [[45,420,309],[464,420,209],[785,420,139]],{plates:[[198,420],[296,420],[558,420]],fuses:[[413,313],[728,313]],gate:[885,420],pulse:[833,420,120,45,32],exit:[918,420]}),
  room('Margen mínimo','Construye el escalón y conserva los dos interruptores activos. Salta los dos huecos de la pasarela.',
    [[45,420,421],[466,305,142],[707,305,73],[873,305,55]],{marks:[[398,420]],plates:[[229,420],[569,305]],fuses:[[651,207],[825,205]],gate:[905,305],exit:[923,305]}),
  room('Núcleo inestable','Enciende las tres estaciones y cruza el láser. Recoge el último fusible al aterrizar.',
    [[45,420,303],[461,420,215],[788,420,140]],{plates:[[192,420],[515,420],[620,420]],fuses:[[405,310],[729,313],[914,387]],gate:[884,420],pulse:[833,420,116,42,7],exit:[918,420]}),
  room('Antes del reinicio','Pon las copias a trabajar en dos alturas. El láser late justo antes del descenso.',
    [[45,420,452],[497,300,197],[810,349,117]],{marks:[[421,420]],plates:[[237,420],[611,300]],fuses:[[129,392],[425,317],[751,204]],gate:[886,349],pulse:[851,349,112,43,64],exit:[919,349]}),
  room('Tú contra tú','Usa tus tres copias, reúne los tres fusibles y cruza el último pulso del núcleo.',
    [[45,420,458],[503,299,180],[796,299,132]],{marks:[[426,420]],plates:[[231,420],[621,299]],fuses:[[125,390],[433,321],[732,201]],gate:[887,299],pulse:[844,299,112,43,13],exit:[921,299]}),
];

const legacyRooms = [1,5,10,15,20];

const weeklyLevels = [
  {...room('Puente de vigilancia','Deja una copia en cada estación. Salta desde el borde para recoger el fusible antes de la última compuerta.',
    [[44,396,267],[420,420,224],[739,366,183]],{start:[84,396],plates:[[187,396],[545,420]],fuses:[[363,298]],gate:[858,366],exit:[903,366]}),
  id:'puente-de-vigilancia',art:'turbines'},
  {...room('Ascensor averiado','Usa una copia para llegar al interruptor alto. Recoge ambos fusibles al bajar y espera la apertura del láser.',
    [[42,420,331],[373,310,151],[609,372,116],[817,372,107]],{marks:[[309,420]],plates:[[454,310]],fuses:[[583,275],[773,270]],pulse:[865,372,143,62,17],gate:[894,372],exit:[922,372]}),
  id:'ascensor-averiado',art:'vault'},
  {...room('Cámara de retorno','Baja al foso, prepara una copia como escalón y mantén pulsados los dos interruptores.',
    [[44,341,241],[390,420,196],[586,304,335]],{start:[86,341],marks:[[527,420]],plates:[[442,420],[703,304]],fuses:[[340,251],[810,275]],gate:[853,304],exit:[896,304]}),
  id:'camara-de-retorno',art:'turbines'},
  {...room('Baja frecuencia','Pon una copia a cada lado del primer hueco. Recoge los fusibles con el robot rojo y cruza el láser cuando se abra.',
    [[42,407,301],[444,391,202],[744,420,184]],{start:[95,407],plates:[[222,407],[560,391]],fuses:[[397,307],[704,284]],pulse:[798,420,150,64,52],gate:[866,420],exit:[913,420]}),
  id:'baja-frecuencia',art:'vault'},
  {...room('Piso de reserva','Usa la copia para subir, deja otra en el interruptor alto y recoge un fusible en cada tramo.',
    [[45,420,342],[387,317,176],[659,305,269]],{marks:[[320,420]],plates:[[477,317]],fuses:[[209,392],[609,213]],gate:[868,305],pulse:[814,305,144,60,35],exit:[909,305]}),
  id:'piso-de-reserva',art:'turbines'},
  {...room('Doble turno','Mantén ambos interruptores pulsados. Recoge el primer fusible al cruzar el foso y el segundo al subir al último andamio.',
    [[43,374,257],[404,420,240],[737,354,192]],{start:[89,374],plates:[[192,374],[536,420]],fuses:[[351,273],[687,329]],pulse:[805,354,149,62,41],gate:[867,354],exit:[911,354]}),
  id:'doble-turno',art:'vault'},
];

const weeklyStart = Date.UTC(2026,0,5);
const weekLength = 7*24*60*60*1000;
function weeklyRoomAt(time=Date.now()) {
  const weekIndex=Math.floor((time-weeklyStart)/weekLength);
  const count=weeklyLevels.length;
  return ((weekIndex%count)+count)%count;
}
