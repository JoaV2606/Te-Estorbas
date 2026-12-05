const chapters = [
  {name:'El taller', rank:'Iniciación', art:'workshop'},
  {name:'La pasarela', rank:'Fácil', art:'viaduct'},
  {name:'Las turbinas', rank:'Intermedia', art:'turbines'},
  {name:'La subestación', rank:'Avanzada', art:'substation'},
  {name:'La bóveda', rank:'Experta', art:'vault'},
  {name:'El núcleo', rank:'Maestra', art:'core'},
];

function room(name, hint, floors, {start=[92,420], marks=[], plates=[], fuses=[], ledges=[], lifts=[], gate, pulse, exit=[859,floors.at(-1)[1]], revised=false}={}) {
  return {name,hint,floors,start,marks,plates,fuses,ledges,lifts,gate,pulse,exit,revised};
}

const levels = [
  // 01–05 · El taller
  room('En marcha','Párate sobre el interruptor naranja y pulsa R. Salta sobre tu copia y cruza el hueco.',
    [[45,420,345],[473,420,435]],{plates:[[226,420]],gate:[745,420]}),
  room('Hazte escalón','Deja una copia en la marca verde con R. Espera y salta sobre ella para subir.',
    [[45,420,407],[450,310,458]],{marks:[[380,420]],exit:[856,310]}),
  room('Toma impulso','Las plataformas finas se atraviesan desde abajo. Deja tu copia en la del interruptor.',
    [[45,420,258],[686,348,236]],{ledges:[[360,374,139],[542,326,114]],plates:[[431,374]],gate:[789,348],revised:true}),
  room('Un botón ocupado','Deja una copia sobre el interruptor y vuelve a pasar por encima de ella.',
    [[45,420,863]],{plates:[[306,420]],gate:[745,420]}),
  room('Entre andamios','Sube de un andamio a otro. Guarda una copia en el interruptor de la primera plataforma.',
    [[45,420,201],[811,242,114]],{ledges:[[288,365,122],[456,310,156],[658,264,118]],plates:[[355,365]],gate:[870,242],exit:[908,242],revised:true}),

  // 06–10 · La pasarela
  room('Sostén el botón','Deja una copia quieta en el botón. Después salta el hueco y cruza la compuerta.',
    [[45,420,359],[527,420,381]],{plates:[[247,420]],gate:[745,420],exit:[856,420]}),
  room('Escalera de cobre','Deja una copia en el descansillo. Sigue por las pasarelas suspendidas hasta la salida.',
    [[45,420,245],[800,270,125]],{ledges:[[333,367,116],[475,308,145],[660,263,104]],plates:[[529,308]],gate:[846,270],exit:[902,270],revised:true}),
  room('Puesto remoto','Súbete a la plataforma que cruza el hueco. Deja una copia al llegar al interruptor.',
    [[45,420,244],[549,399,169],[786,357,142]],{lifts:[{x:343,y:408,w:92,dx:130,dy:0,period:180}],plates:[[624,399]],gate:[844,357],exit:[905,357],revised:true}),
  room('Falta una pieza','Deja una copia en el interruptor y recoge el fusible con el robot rojo.',
    [[45,420,301],[457,420,451]],{plates:[[193,420]],fuses:[[390,314]],gate:[782,420]}),
  room('Pareja de guardia','Deja una copia abajo y otra arriba. Puedes saltar por debajo del andamio para montarte en él.',
    [[45,420,312],[370,379,237],[718,326,207]],{ledges:[[484,315,149]],plates:[[225,420],[552,315]],gate:[824,326],exit:[895,326],revised:true}),

  // 11–15 · Las turbinas
  room('Turno triple','Necesitas un escalón y dos interruptores pulsados. Cada copia repite tus movimientos.',
    [[45,420,499],[541,310,367]],{marks:[[455,420]],plates:[[236,420],[643,310]],gate:[776,310],exit:[856,310]}),
  room('Dos plantas','El ascensor conecta el suelo con la galería. Deja una copia en cada planta.',
    [[45,420,261],[499,282,220],[793,282,133]],{lifts:[{x:363,y:409,w:98,dx:0,dy:-119,period:160}],plates:[[212,420],[611,282]],gate:[851,282],exit:[903,282],revised:true}),
  room('Foso de mantenimiento','Deja una copia arriba antes de dejarte caer al foso. El segundo interruptor está abajo.',
    [[45,318,235],[379,420,232],[739,386,187]],{start:[92,318],ledges:[[617,373,82]],plates:[[187,318],[490,420]],gate:[832,386],exit:[892,386],revised:true}),
  room('Relevo de altura','Usa tu copia para alcanzar la primera viga. La salida queda en la pasarela más alta.',
    [[45,420,324],[755,239,173]],{ledges:[[387,309,115],[557,258,145]],marks:[[330,420]],plates:[[628,258]],gate:[846,239],exit:[901,239],revised:true}),
  room('Vuelta por arriba','Recorre la base hacia la derecha. Sube por los andamios y vuelve hacia la izquierda por arriba.',
    [[45,420,852]],{ledges:[[681,353,139],[489,297,148],[311,247,130],[55,239,194]],plates:[[251,420],[561,297]],fuses:[[763,322]],gate:[198,239],exit:[105,239],revised:true}),

  // 16–20 · La subestación
  room('Cortocircuito','Recoge ambos fusibles con el robot rojo. Usa una copia para subir y salta el hueco.',
    [[45,420,455],[495,307,173],[780,307,128]],{marks:[[418,420]],fuses:[[263,388],[725,205]]}),
  room('Salto de tensión','Deja una copia en el interruptor. Recoge las dos cargas al saltar sobre el foso en zigzag.',
    [[45,420,238],[781,363,147]],{ledges:[[351,353,128],[543,395,128]],plates:[[191,420]],fuses:[[408,319],[606,362]],gate:[853,363],exit:[909,363],revised:true}),
  room('Calor residual','Cruza el hueco para dejar una copia en el interruptor. Recoge los fusibles y espera a que se apague el láser.',
    [[45,420,344],[494,420,414]],{plates:[[589,420]],fuses:[[444,315],[667,388]],pulse:[745,420,162,74,20],gate:[814,420]}),
  room('Contador por pisos','Deja una copia abajo. Lleva las dos cargas al ascensor y cruza el láser en el segundo piso.',
    [[45,420,335],[638,286,288]],{ledges:[[394,375,105]],lifts:[{x:516,y:389,w:108,dx:0,dy:-104,period:168}],plates:[[228,420]],fuses:[[436,343],[718,255]],gate:[875,286],pulse:[810,286,150,68,20],exit:[910,286],revised:true}),
  room('Pico de consumo','Reúne los dos fusibles y mantén el interruptor pulsado antes de cruzar el láser.',
    [[45,420,300],[458,420,197],[759,420,149]],{plates:[[542,420]],fuses:[[193,392],[703,313]],gate:[861,420],pulse:[815,420,144,69,15],exit:[898,420]}),

  // 21–25 · La bóveda
  room('Turno de inspección','Reúne los fusibles y mantén los dos interruptores pulsados. Reserva espacio para saltar sobre tus copias.',
    [[45,420,499],[541,310,170],[821,310,99]],{marks:[[455,420]],plates:[[236,420],[643,310]],fuses:[[123,392],[466,322],[743,215]],gate:[861,310],exit:[900,310]}),
  room('Carga fantasma','El primer fusible está en el tramo alto. Recoge el segundo tras caer a la plataforma baja.',
    [[45,398,267],[743,397,183]],{start:[92,398],ledges:[[362,338,136],[553,283,122]],plates:[[214,398],[602,283]],fuses:[[449,308],[799,369]],gate:[874,397],exit:[910,397],revised:true}),
  room('Horizonte breve','Usa la copia para subir. La ventana verde dura poco: espera cerca del láser.',
    [[45,420,373],[418,300,246],[775,300,141]],{marks:[[348,420]],plates:[[560,300]],fuses:[[718,197]],gate:[871,300],pulse:[821,300,128,49,25],exit:[903,300]}),
  room('La línea de los tres','Reparte tus copias en tres alturas. La última se alcanza desde la plataforma móvil.',
    [[45,420,266],[744,255,184]],{ledges:[[353,365,141],[564,316,139]],lifts:[{x:503,y:364,w:74,dx:24,dy:-43,period:128}],plates:[[208,420],[413,365],[625,316]],fuses:[[471,334],[801,224]],gate:[876,255],exit:[913,255],revised:true}),
  room('Latido de la bóveda','Dos interruptores y tres fusibles. El láser añade un segundo ritmo a la ruta.',
    [[45,420,470],[514,307,181],[808,307,112]],{marks:[[438,420]],plates:[[222,420],[625,307]],fuses:[[125,392],[443,319],[738,212]],gate:[880,307],pulse:[848,307,133,48,62],exit:[912,307]}),

  // 26–30 · El núcleo
  room('Tres memorias','Guarda una copia en cada estación. Los dos ascensores se mueven a ritmos distintos.',
    [[45,420,243],[765,244,161]],{ledges:[[411,338,132],[621,279,111]],lifts:[{x:312,y:413,w:85,dx:0,dy:-73,period:150},{x:553,y:359,w:80,dx:0,dy:-78,period:132,offset:35}],plates:[[180,420],[453,338],[668,279]],fuses:[[523,304],[813,212]],gate:[881,244],exit:[918,244],revised:true}),
  room('Margen mínimo','Construye el escalón y conserva los dos interruptores activos. Salta los dos huecos de la pasarela.',
    [[45,420,421],[466,305,142],[707,305,73],[873,305,55]],{marks:[[398,420]],plates:[[229,420],[569,305]],fuses:[[651,207],[825,205]],gate:[905,305],exit:[923,305]}),
  room('Núcleo inestable','Baja desde la entrada y enciende las tres estaciones. Guarda el último salto para la ventana del láser.',
    [[45,330,196],[324,420,270],[799,302,128]],{start:[92,330],ledges:[[611,357,130]],lifts:[{x:738,y:365,w:72,dx:14,dy:-58,period:118,offset:24}],plates:[[185,330],[430,420],[674,357]],fuses:[[286,282],[565,387],[840,272]],gate:[887,302],pulse:[856,302,116,42,7],exit:[918,302],revised:true}),
  room('Antes del reinicio','Deja copias en las dos alturas. La segunda pasarela móvil cruza el vacío que lleva a la salida.',
    [[45,420,339],[825,316,103]],{ledges:[[427,308,188]],lifts:[{x:663,y:324,w:96,dx:102,dy:-26,period:148,offset:32}],marks:[[355,420]],plates:[[225,420],[519,308]],fuses:[[143,390],[456,277]],gate:[904,316],pulse:[868,316,112,43,64],exit:[920,316],revised:true}),
  room('Tú contra tú','Deja copias en los tres puestos. Recoge la carga de la derecha, sube y regresa por el paso superior.',
    [[44,420,864]],{ledges:[[708,351,169],[535,294,136],[352,244,137],[62,218,213]],lifts:[{x:262,y:294,w:92,dx:-34,dy:-61,period:144}],plates:[[214,420],[559,420],[764,351]],fuses:[[359,389],[838,322],[411,210]],gate:[165,218],pulse:[222,218,140,66,13],exit:[111,218],revised:true}),
];

const legacyRooms = [1,5,10,15,20];

const weeklyLevels = [
  {...room('Puente de vigilancia','Deja una copia en cada estación. Salta desde el borde para recoger el fusible antes de la última compuerta.',
    [[44,396,267],[420,420,224],[739,366,183]],{start:[84,396],plates:[[187,396],[545,420]],fuses:[[363,298]],gate:[858,366],exit:[903,366]}),
  id:'puente-de-vigilancia',art:'viaduct'},
  {...room('Ascensor averiado','Usa los dos tramos móviles para llegar al interruptor alto. Recoge ambos fusibles antes de cruzar el láser.',
    [[42,420,235],[818,338,111]],{ledges:[[421,305,158],[638,353,122]],lifts:[{x:324,y:409,w:84,dx:0,dy:-91,period:156},{x:565,y:332,w:86,dx:32,dy:15,period:132,offset:20}],plates:[[203,420],[493,305]],fuses:[[542,277],[712,319]],pulse:[853,338,143,62,17],gate:[899,338],exit:[919,338],revised:true}),
  id:'ascensor-averiado',art:'substation'},
  {...room('Cámara de retorno','Baja al foso, prepara una copia como escalón y mantén pulsados los dos interruptores.',
    [[44,341,241],[390,420,196],[586,304,335]],{start:[86,341],marks:[[527,420]],plates:[[442,420],[703,304]],fuses:[[340,251],[810,275]],gate:[853,304],exit:[896,304]}),
  id:'camara-de-retorno',art:'greenhouse'},
  {...room('Baja frecuencia','Pon una copia a cada lado del primer hueco. Recoge los fusibles con el robot rojo y cruza el láser cuando se abra.',
    [[42,407,301],[444,391,202],[744,420,184]],{start:[95,407],plates:[[222,407],[560,391]],fuses:[[397,307],[704,284]],pulse:[798,420,150,64,52],gate:[866,420],exit:[913,420]}),
  id:'baja-frecuencia',art:'vault'},
  {...room('Piso de reserva','Deja una copia en cada interruptor. Después vuelve por la pasarela alta hasta la salida.',
    [[45,420,835]],{ledges:[[675,356,163],[495,299,132],[311,248,143],[59,246,210]],plates:[[237,420],[734,356]],fuses:[[582,266],[370,216]],gate:[173,246],pulse:[227,246,148,62,35],exit:[109,246],revised:true}),
  id:'piso-de-reserva',art:'greenhouse'},
  {...room('Doble turno','Mantén ambos interruptores pulsados. Recoge el primer fusible al cruzar el foso y el segundo al subir al último andamio.',
    [[43,374,257],[404,420,240],[737,354,192]],{start:[89,374],plates:[[192,374],[536,420]],fuses:[[351,273],[687,329]],pulse:[805,354,149,62,41],gate:[867,354],exit:[911,354]}),
  id:'doble-turno',art:'substation'},
];

const weeklyStart = Date.UTC(2026,0,5);
const weekLength = 7*24*60*60*1000;
function weeklyRoomAt(time=Date.now()) {
  const weekIndex=Math.floor((time-weeklyStart)/weekLength);
  const count=weeklyLevels.length;
  return ((weekIndex%count)+count)%count;
}
