// =====================================================================
// Track
// =====================================================================
// The 24 circuits of the 2025 calendar, traced from their real layouts (about 45% of real length), in calendar order,
// each with its own elevation profile, banked corners and scenery. The world is rebuilt in place when the circuit changes.
//  path:  centre line as 8 m steps, two characters per step (dx, dz in metres, offset by 32)
//  elev:  [lap fraction, metres] key heights, smoothed;  bank: [from, to, degrees] (tilted toward the inside of the corner)
const TRACKS = [
  { id: 'australia', name: '호주 · 멜버른', sub: '앨버트 파크 호숫가 · 평지의 빠른 시케인',
    path: 'ZbacZcZbacZbZcabZcZcZcZcZdZdYfYfYhYiZkZkalamalbmambmalalZkYiYiYgYfYgYeZfYfYfYfYeYeZcabdZfYgYiYhYiZiYiYiYiZhYiYiYjZjYkZlambncncoeneoeoeofoeofneoeofoeoeneoeoeofoeofneofogogogogohohoioiniojnjojnjnknjoknknjmlnllmkmjoioiohnhojojnknlmmlnlmlnknknlmknknknjojnjoioiohogohogogofofofneoeodndncndnbmcnbmbmbmbmbmanbmcnbncncneoeofofogogogogofofofofofogogohnhoiojnjnknlmlmllmlmknknknknknlnkmlnkninhogogofoeofofoeofnfoeoeoeoendodndncodncncncncnbmalZlZkZjYjZiYiZjYiYiYiZjZkalbmcndndoeocnalZlZiYiYgYgYgYgYfYfYeZfYeYeYeYfYeZeYeYdZeYdZdZdYdZdYdZdZdZcZbabaadZdZgYhYhYiYiYhYhYeZeYcZbaabZbababZcabZbZcabZcabZcZbabacZbZcabZcabZcZbacZbZcab',
    elev: [[0, 0], [0.3, 2], [0.6, -1], [0.85, 1]], bank: [],
    th: { sky: 0x86ccf2, fog: [230, 780], ground: 0x6fbf52, band: [0x63b24a, 0x6bba50], roof: 0x1f5fbf, trees: [['round', 1, [0x6e9a5c, 0x7aa86a, 0x5d8a50]]], treeN: 240, water: 'lake', waterColor: 0x3f8fd0, far: { n: 30, h: [30, 110], colors: [0x8e9aaa, 0xa0aab6, 0x7d8a9c], ang: 2.4 } } },
  { id: 'china', name: '중국 · 상하이', sub: '달팽이 1번 코너 · 1.2km 백스트레이트',
    path: 'jZjYjZjYjZjZjYjZjYjZjYjZkZjYkZkalZlamambmcncncodofognjmminfocmbnfojnmmoiogofofoendoendoeoeofofofneofogogohohojniojnjojnjojnjnknjnllmhoenbmYjYgYfZeYeYeYeZdYeYdZeYeYeYfYfYhYgZiYiYiYjZjZkalbncmcoenfogohoiojnknjojnjohnfodocnbmZkalYjZjZjYjZjYjZjYjalalcnenhojnmmnjojohohogogogogogohogohogohohogohogogogohogogogogogogogogohogogogoendnblblZmamcndogojmlknjnhogoeodncnalZlZjYiYhYgYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgXgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYhYhYhZhYhYgYgYgYgYfYfYeYgYfYgYfZbcagYkZmcofofogofofoeofogofohogogogofoemcmakZkZjZjYjZjZjYjZjYjZjYjZjZkYjZjZjYjZjYjZjZ',
    elev: [[0, 0], [0.08, 3], [0.2, 1], [0.45, -1], [0.7, 0], [0.9, 2]], bank: [],
    th: { sky: 0xc8d4d8, fog: [150, 600], ground: 0x7cb85a, band: [0x74b052, 0x7cb85a], hemi: [0xf0f0ea, 0x606a58, 0.9], sun: 1.2, roof: 0xd8102a, trees: [['round', 1, [0x5e9e4a, 0x6fae55]]], treeN: 200, far: { n: 46, h: [40, 160], colors: [0x8a96a8, 0x9aa6b4, 0x6f7c90], ang: -1.2 } } },
  { id: 'japan', name: '일본 · 스즈카', sub: '8자 입체 교차 · 에세스와 130R · 고저차 40m',
    path: 'YhYgYgYgYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYfYgYgYfYfYeYeZeZcZbabbacZdZgYhYkZlZmcncoeoeofogogofogogofogoeofneodoeneoeofogogohohohogogoeneodncncmcocndofogohnjojnjnjojohogoendnblbmZkakZjYjZhYhYgYfYfYeYeZdYeYeZdYeYdZeYeYeZfYgYhYhYjYkZkZlambmbncndoeohoinjnjokniogofnknlmlmmmlmllmmllmlnmmmlmlmmlllmmmlnkmlnknkmlnlmlnllnlnjoiofmclZiZfYeYeYdZdYdZdZdYdZdYeYdZfYfYfYgYhYiYjZkZlamambnbndndodofofofohogniohohohoiohogogogoendncmblakZkZjYiZiYiYgYgYeYdZcZbaabZcZdYeYgYgYhYiZiYjZjZkZkZkZkZkZkZjZkYkZjZkZkZjZkZkZkZkZkZkZkZkZjZkZkZkZkZlakZkZkZlcmgojobmambmbmbmbmambmbnblZlYiYgYhZkcmdofogohohohohohoiniohohohohogogogogofoeofodndodncncnbmbnbmbmbmbnalbmZlZjZjYiYhYhYgYhYgYgYhYhYgYhYh',
    elev: [[0, 0], [0.05, -3], [0.12, 4], [0.2, 12], [0.27, 22], [0.33, 26], [0.41, 14], [0.47, 9], [0.6, 11], [0.7, 16], [0.76, 24], [0.82, 27], [0.88, 18], [0.93, 8], [0.97, 2]], bank: [],
    th: { sky: 0xa8d8f0, fog: [240, 820], ground: 0x69b84f, band: [0x5fac47, 0x66b44d], roof: 0xd8102a, trees: [['round', 0.55, [0xf5a8c8, 0xf7bcd6, 0xec94b8]], ['pine', 0.45, [0x2f7d3a, 0x2a6e36]]], treeN: 300, hills: { n: 9, color: 0x6a88a2, r: [80, 150], h: [40, 80], d: [300, 420], fuji: true } } },
  { id: 'bahrain', name: '바레인 · 사키르', sub: '사막의 야간 레이스 · 긴 직선 끝 급브레이킹',
    path: 'hYhYiYhYhYiZhYiYhYhYhYhYiYhYhYiZhYhYiYiYjZkZmboeoinjmlmlmmknlmknjnknknlnmlmlnlnkmlmlknknioinioiojnknknlmmmlmnlmlmlmlmljofocmZkYhYfYfYfYfYfYfZgYfYfYgYgYiYiZjZlalamdnenjolmnjoiohogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogofofoendmakZiZhYfYfYdYdZcZbabaaaabZcZcZdYdZdYdZdZcYdZcacabbZcZeZfYhYhYjYjZjZjYkZlakZmambndofohnknllllmlnlmlnkmknlnknknjnknknjnknknjoknknknknjnknknknknjnknknknknjnknknknjoknjnjnioiofoeocmamZjYiYiYhYhYgYhYhYhYgYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYfYgYfYfYgYfYfYgYgYgYgYhYhYgZhYhYgYhYgYgXgYgYgYgYgYgYgYgYgYgYgYgYgYfYgYfYfYgYfZfYfYeabcZgYjZkZjYiZiYgYfYeYfYeYeYfYgZgYhYhYhYhYiYhY',
    elev: [[0, 0], [0.07, -2], [0.2, 6], [0.35, 10], [0.5, 4], [0.65, 12], [0.8, 5], [0.95, 1]], bank: [],
    th: { sky: 0x2a2450, fog: [200, 760], ground: 0xc8a874, band: [0xc0a06c, 0xc6a672], hemi: [0xffd8b0, 0x5a4a50, 0.75], sun: 1.0, roof: 0xc8102e, trees: [['palm', 1, [0x4f8a3a, 0x5c9a40]]], treeN: 60, hills: { n: 16, color: 0xb89466, r: [70, 140], h: [12, 28], d: [170, 360] }, lamps: true } },
  { id: 'saudi', name: '사우디아라비아 · 제다', sub: '홍해 해안 초고속 시가지 · 12° 뱅크 코너',
    path: 'alZlalZkalalZlalalalalalamZlakYiYiYiZjZjZkZlalamblbnbmalZkYjZiYiYiYiZiYjZiYjZkZjYjZkZkZkakZlalalambmbmbncmbnblZlZkZjZkZkZlakYjZiYiZjZkZlalalalZlZkalZkZkZkZkZkakZlamalblamalYjYgZfYeYeZdYeYeYfYgYgYhYgYgYgYhYhYgYhYgYgYgYfYfYgYfYhYgZiYiYiZjZkZlalalbmbmbmamYjZkZjZjZkZkalbndngojnmlnjohoeoencncmbmbmbnbndofofofoeoeneodndndocndncndoeoeofofofnfofofofofohoinjnkojnjoiogogofoeneofogofofoeoendncnbmbmblalalZkZlancnfohoiogogofoeoeneodncncmbmbmakalZjZkZjYlambncndodndndncncncndocncndndocndndodncncmcnbmbmalbmambmambmbmamblamalalalancofofogogogogogogogogogogogofogoeofoendodndncndncncncnbmcnbmbmbmbmbmambmalamalalalalakZkZjZjYjZjYiYiZjYiYiZiYiYhYhYeZbZZdYgZiYjZkZkZkZkZkakZkZkZkZkZlZkakZkZkZkZkZkZlakZkZkZkZkalZkalZlalalalZl',
    elev: [[0, 0], [0.4, 2], [0.8, 1]], bank: [[0.36, 0.44, 12]],
    th: { sky: 0x1a1838, fog: [200, 760], ground: 0xc8b48a, band: [0x3a3a48, 0x40404e], hemi: [0xa0a8d0, 0x302838, 0.7], sun: 0.9, roof: 0x0f7a3a, trees: [['palm', 1, [0x3f7a3a, 0x4a8a40]]], treeN: 80, water: 'sea', seaSide: 'N', waterColor: 0x1a4a7a, far: { n: 30, h: [40, 140], colors: [0x2a3248, 0x323a52, 0x3a3048], ang: 2.0, lit: true }, lamps: true } },
  { id: 'miami', name: '미국 · 마이애미', sub: '하드록 스타디움 · 팜트리와 긴 직선',
    path: 'YiYiZiYhYiYiYiZhYiYiYhYiYiYhYgZdYdZdZdYdYfYgYhZiYjZjYjZjYiYiYgYhYhYhZjZjambmdncnambmfoiolmniohohoiohogoendncmbncodneogogohohohofoendodndoeofogoiohnioioioioiniohoioioiniojnjnkmllmknhohofogofoeofofodncnamZjYiYgYgYhYhYhYhYhYgYfZfYfYfYfYgYhYhYiZjYjZjYiYgYgYfYgYgYgYiYiZjZkZkZkZkZjYjZiYhYgYfYfYgYfYgYgYiYjZjalamcneoinknmlohogofofoeofofofofofogofnfoeofoeoeoeneoeoeoeneodoeneogohojnjnkojohniogohogohohogohogogogofoeodndndnbmbmblamambnbndndocndncncncncmcncnbncmcnbncmbncnbmcnbmcnbmbnbmbmbmbnbmbmbmalalajZgYeYbababZeZgYjYlambnbmblalZiZgYeYeYdZcZabYdYfYiZhYiYiYhYiYiZhYiYiYiYiZiYiYiYhYiZiYiYiYiZiYiYhYiYiZiYiYiYiZiYi',
    elev: [[0, 0], [0.5, 1]], bank: [],
    th: { sky: 0x7cd0f4, fog: [240, 820], ground: 0x7cc058, band: [0x50b0a8, 0x58b8b0], roof: 0xff5a9e, trees: [['palm', 1, [0x3f9a3a, 0x48a440]]], treeN: 120, water: 'sea', seaSide: 'E', waterColor: 0x38b0d8, far: { n: 36, h: [30, 120], colors: [0xf0e6d8, 0xd8eef0, 0xf4d0c8], ang: 0 } } },
  { id: 'imola', name: '이탈리아 · 이몰라', sub: '반시계 방향 · 언덕을 오르내리는 고전 서킷',
    path: 'ogogogogogogohohohoiniohoiogogoeofndoendodndodndndncodncmcncnbmbmalbmamalbmambmbmbmbnbmbmbmbnbmbncndocndndodncmblaiYfZeYcZbaZbZdYeYhZhYjYiZjYjZjZjYjZjYjZiYjZiYjYiZiYiYiYhYhYhYgYhYgYgYgYgYgYgYgYgYgYgYgYfYgYfZfYfYeYfYfYfYeYfZeYfYeYfYeYfYfYfYgYgYgYgYgYgZgYgYgYgYgYgYgYgYgYhYhYiYhYiYhZiYiYiZjZkamcmcnbnalalZkZkZjZkZlalbmbmcncndodncndodndndodncndodndodndndndocndoeneoeogogogofoendnbnbmalalZlalalZlalZkalbmcneoiojnnknjohofofofoeogofofofofnfofoeogofogogogogogogogogohohohohohohohognfoencnblblZjZjZjYiYhYgYgYgYeYfZfYeYfYeYfYeZfYgYhYhYjYkZkalanbncneoeofogogogogogogogogogogogogogogogog',
    elev: [[0, 0], [0.1, -5], [0.18, -4], [0.25, -3], [0.38, 20], [0.5, 6], [0.65, 22], [0.8, 2], [0.92, 0]], bank: [],
    th: { sky: 0x9ad2f2, fog: [220, 780], ground: 0x6cb44c, band: [0x64ac46, 0x6cb44c], roof: 0xd8102a, trees: [['round', 0.6, [0x4f8f3a, 0x5a9a40]], ['cypress', 0.4, [0x2f5f30, 0x3a6a34]]], treeN: 320, hills: { n: 12, color: 0x5f8a4a, r: [90, 160], h: [30, 70], d: [220, 360] } } },
  { id: 'monaco', name: '모나코 · 몬테카를로', sub: '항구 시가지 · 카지노 언덕과 헤어핀',
    path: 'jZkZjYjZkZkZkZlalZlalanbneofofofogogohoioinioioiniojoinjojnjoioinhofoeoeofofohniojnioioiohohoiohniohogodlajZiYgYeYfYeYgYiZjZmambncncncncncncncndodnfohmlknhohoinknmlnklmiofneodncobmcnbmalamalZlakZkYjZjYjZiYiYiYhYhYhZhYhYhYhYhYgYfYfYeYeYfYfYgYgYgZfYeYeYgYhYfZeZcZcYeYeYfZeYfYeYfYeYfYfYfZeYeYgZjamcncncncneofogogofneodocncmbnbmbmdoengohohoiojnjoknjnhocnalZiYeYeZcbacZeYgYgYfZeYeYfYgYgYhYiYiZiYjYiZjYjZjZkYjZ',
    elev: [[0, 2], [0.05, 3], [0.18, 26], [0.22, 28], [0.3, 18], [0.36, 10], [0.42, 3], [0.5, 3], [0.58, 0], [0.68, 0], [0.75, 0], [0.88, 1], [0.95, 1]], bank: [],
    th: { sky: 0x6fc0f2, fog: [220, 780], ground: 0x6ab04c, band: [0xb8b0a0, 0xc2baa8], roof: 0xd8102a, trees: [['palm', 0.6, [0x3f8a3a, 0x4a9a40]], ['round', 0.4, [0x4f8f3a, 0x5a9a44]]], treeN: 70, water: 'sea', seaSide: 'S', waterColor: 0x2a7fc8, city: { n: 80, d: [24, 75], h: [10, 34], colors: [0xf2d6a8, 0xf0c0a0, 0xe8e0c8, 0xf4b8a0, 0xd8c8a8, 0xfff0d0, 0xe8a080, 0xd8d0f0, 0xf0e0a0, 0xc8dcc0, 0xf6d0d8] }, hills: { n: 8, color: 0x6f8458, r: [100, 160], h: [60, 110], d: [260, 380], side: -1 } } },
  { id: 'spain', name: '스페인 · 바르셀로나', sub: '내리막 1번 코너 · 고속 캄사 코너',
    path: 'ZjYjZkZjYjZjZjYjZkZjZjYkZjZkZjYjZjZkYiZjYhYgYeZcacZaacZcZdYeYfYfYgYfYgYfZeYdZdZbbbbacZdYeYgYhYhZjYkZlZlalbmambncncncncndodncndndocndndodndndodoenfogojmklnjnhofodncnbmamakZlZjYkZjZjZkYjZjZjZlaleohnlnmkoioioiohnhoiogohogofofofoendoendodncmcmalaiYhYgYeYgZfYgYhYhYhYhYiYhYiYiZiYjZkZlZlbnbncoeneogofogogogohogohohohohogogohogohohohogohohohognhohohohogogogognclaiYeZbZababZcZdYeYeYfYfYfZdZdbaeYhYlambndoeoeofofofogngoinknklmlnlmlmlmnlnjnjojmkmmlnjninhogoeoenbnbmalZkZkYjZkZjZkYjZjZjZjYkZjZkZjYkZjZjZjYkZjZjYjZjZjYjZkZjYjZjZjYkZjZkZjZkYjZkZjZjYjZjZkYjZk',
    elev: [[0, 5], [0.08, 0], [0.2, 12], [0.35, 5], [0.45, 14], [0.55, 22], [0.65, 12], [0.72, 8], [0.85, 6], [0.95, 5]], bank: [],
    th: { sky: 0x8ccff2, fog: [230, 800], ground: 0xa8b060, band: [0x98a458, 0xa0aa5c], roof: 0xf2c200, trees: [['round', 0.6, [0x6a8a40, 0x7a9448]], ['cypress', 0.4, [0x3f6a34, 0x4a7438]]], treeN: 220, hills: { n: 12, color: 0x8a9a68, r: [90, 160], h: [30, 60], d: [240, 380] } } },
  { id: 'canada', name: '캐나다 · 몬트리올', sub: '강 위의 섬 · 헤어핀과 챔피언의 벽',
    path: 'ZkZjZkYjZkZkZjZkZjYkZjZkZkZjZjYkZjYiZjYjZiYiYhYhYgYhYhYiZjZjYkZjZkZjZkZkYjZkZjZkZjZkYjZkZjZjYjYiZiYhYiYhYiZiYkalblbndncncocmbmalZkYiYgYeZdZbbadZeYgYgYiYiZiYjYjZiYjZiYjZiYjYjZjYjZlalamambmbmbmalbmZkalZkakZlamZlbmalambmbnbncncndodndndodmblajZjYiYiZjYlalambnbndncodndndodndoendoeoeoeneoeoeoeneoeoeoeneofoeoeofoeofnfofoeogogohoinjojnjnjoioiogogogogogogogofofoeofnfofogofoeofofofofofoeneoendodncndncndocncncndoeognjmlingoeobmamakZlZkZkalZkZkZkalZkZkZkalZkalZlalZkalalalZlalZlakZkZkZkZlZkakZkZjZkZkZkZkZlZkZkZkakZkZkZkYjZkZj',
    elev: [[0, 0], [0.5, 1]], bank: [],
    th: { sky: 0x8ccaf0, fog: [230, 780], ground: 0x6cb850, band: [0x62ae48, 0x6ab64e], roof: 0xd8102a, trees: [['round', 0.55, [0xd8452a, 0xe8862a, 0xc23a22]], ['round', 0.45, [0x4f9a42, 0x5aa648]]], treeN: 200, water: 'island', waterColor: 0x3a7fb8, far: { n: 30, h: [40, 120], colors: [0x8e9aaa, 0x9aa4b2, 0x7e8a9a], ang: -1.6 } } },
  { id: 'austria', name: '오스트리아 · 슈필베르크', sub: '알프스 산자락 · 가파른 오르막 1번 코너',
    path: 'YiZiYiYjYiZiYjYiZiYiYiYiYhZfYdZcbaaabacabZaabababababZbabZbabababZcabZcabZcZcZcZcZdZcZdZcYcZcZcacZbZcZcabZcZaababaabaabaabaabaabaababacZeYjZlandoeogogogogogogogogogogohohohohoiohohoinhohohohoiohohohohogohohohohohogogogogogogogohogoinjlmjngodocmbmamalZkZkZkYiYiYhZhYgYgYfYfYfYgYfYgYgYfYgYgYhYhYjalalcneogohoiojnknknknlnkmlnlmmlmlokniohofodncmbmbmbmambmbmbodndoeoeofnfofogogogogpgogogofogogofnfofofogogofogogogogogogphognhoiojmkmmkmkojniojnioioinhofoeobmZlakYkZjZjYiYjYiZiYiYiZiYiYjZiYiYjZiYiYiYiZiYiYiYhYiZjYiYiZj',
    elev: [[0, 0], [0.08, 16], [0.25, 38], [0.4, 22], [0.5, 12], [0.6, 5], [0.7, 3], [0.85, -3], [0.95, -2]], bank: [],
    th: { sky: 0x88c4ee, fog: [240, 820], ground: 0x5ab048, band: [0x52a842, 0x5ab048], roof: 0xd8102a, trees: [['pine', 1, [0x24603a, 0x2c6e3e, 0x1f5534]]], treeN: 380, hills: { n: 14, color: 0x5a7a68, r: [110, 180], h: [70, 130], d: [260, 420], snow: true } } },
  { id: 'britain', name: '영국 · 실버스톤', sub: '흐린 하늘 · 매고츠-베케츠 고속 S자',
    path: 'nkmlnknlmknlnkmlnkmlnlmlmllmmmlmknjniogofodnbnamakZlZkZjZkZkZkZkZkZkakZlalZkalalZlalbmamcmcndodneoeodncnbmamZjZjYiYgYfYeZcacZbabaaababaaabababaaababaabbaaabaaabababaaababaabaaabacZdZdYfYfYhYgZhYhYhYhYgYgYfYfYfYeYdZeYcZdZcZbZcZbacZcZeYeYhZiYkZkZjZiYgYeYbaaaZcZeYfYgYiYjZjZkalZlalalalalamalalambmalamblamamalalamalalalamalamblamalambmalbmamalbmambmcncncneofohnjolnllnlnknkmlingobnZjYgZeZcZcZcZcabZcabaaabbaaacZcZcZdZdZeYeYfYgYfYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYhYhYhYiYjZkZkamancncndoeoeoeneofofofofofogofogogogogogogogogogogogogogogofogoeofoeofneofogohohoiniojoiohoiogofnfoeoeoeneofohoinkmllmlnknlmknlmlmmmmlmlmlnlnkmknlnkmknlnkmlnknlmknknlmknlnkmlnknkmlnknlmknlnkml',
    elev: [[0, 0], [0.3, 6], [0.5, 3], [0.7, 8], [0.9, 2]], bank: [],
    th: { sky: 0xb4c2cc, fog: [170, 620], ground: 0x5aa846, band: [0x52a040, 0x5cab48], hemi: [0xe8eef2, 0x5a6a50, 0.95], sun: 1.0, roof: 0x1f3f8f, trees: [['round', 0.7, [0x2f6e34, 0x3a7d3c]], ['pine', 0.3, [0x2a6334, 0x335f36]]], treeN: 260 } },
  { id: 'belgium', name: '벨기에 · 스파', sub: '아르덴 숲 · 오 루즈-라디옹 급경사',
    path: 'jnioiofofodnbmalZlYhYgYeZdabZbbababacZbaaaabZcZdYdYfYfYgYhYhYhZhYhYhYhYhYhYhYiYhYhYhYhYhZhYiYiYiZjZkZkalalbncndnfogoioiojnknknlmmmllnlmlnkojnjojnjnjojnjnjoknjnknkmlnkmmlmkniohofofneoeofogogoiojnknknmmllmmnkmlnlmlmlmlmmknjnhofodncnbmalamZkZlZkZjZjYiYhYhYgYfYeZeYdZeYcZcZcacZbababaabbaaaababababZcacZcZcZcZcZdZcYdZcZcZdZcZcZcZbZcabaaabaababZbZbacZcZcZdYcZdZcZdYcZeYdZeYfYfYfYgYgYhYgYhYiYhYiZiYiYiYiZiYiYiYiZiYiYiYhYiYhZiYgYgYfYfYeZdYeYeYeYgYhYhZiYjZjYjZjZjYkZjYiZjYjZjYjZjZjYjZjZkYjZjZjYjYiYhYgZeZccZfYiZkZkZlamalamamblamalbmamamblambmbmanbmbmcnbncncmcnbncncmbncmbnbmblamamblamambmbncndodoeneoeoeoendoencndodncndndodndncodndncodneodoeneoeoeofoeneoeoeoeneofoeoeoeneofoeofoeofoeneofoeoeoenfoeoeoeofneoeofoeoeoenfoeoeofoeofofneogofogogoioioinjnjoknioioiohohogoiohniojnjnkmmllmmlmlmlnlmlmlnkmlnknknkn',
    elev: [[0, 22], [0.04, 24], [0.11, 2], [0.14, 5], [0.27, 40], [0.38, 30], [0.5, 12], [0.62, 0], [0.75, 8], [0.9, 18]], bank: [],
    th: { sky: 0x9fb8c8, fog: [160, 640], ground: 0x5ba648, band: [0x53a042, 0x5ba648], hemi: [0xe8f0f0, 0x506048, 0.9], sun: 1.2, roof: 0xe8b800, trees: [['pine', 1, [0x24603a, 0x2c6e3e, 0x1f5534]]], treeN: 520, hills: { n: 16, color: 0x3f6a48, r: [90, 160], h: [40, 80], d: [220, 360] } } },
  { id: 'hungary', name: '헝가리 · 헝가로링', sub: '분지 속 굽이진 코너 · 추월이 어려운 트랙',
    path: 'gYgYgYgYgYgYgYgYfYfYfYfYfYgYfYgYgYgYgYgYgYgYgYhYhYiYjZlambocngoinkknjniohogohohohohohogogohogohojnknmmniofncmbjZjYhYgYfYfYfYeYeZeYfYeYfYfYgYgYjZkZmbncndoeofoeogofogogofogofofofofogognhojnklmjnjoinioioiojnjnlnlmmlnlnknjnjojnjojnjnlmlkmjogofoeoeneoeoeofngphniojoknknkmlnlmlmmmmlmlknjogogofngofogogpgognfoeocnbnakYiYgZdZbabbabZbacaaaaaZcZcZdZdYeYeZdYeYeYeZeYeYeYeZeYeYfYfYfYfYgYgYfYfYfZdZcZbbabacZcZcZdZcZbaabYeYialdoenfogogogogogogogogogogogogofogogofoeofododncnbmamZjYgZdbbdYfYfYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgY',
    elev: [[0, 0], [0.06, -6], [0.15, -10], [0.22, -6], [0.33, 10], [0.4, 12], [0.5, 8], [0.6, 14], [0.75, 4], [0.88, 2]], bank: [],
    th: { sky: 0x92ccf0, fog: [230, 800], ground: 0x9ab85a, band: [0x8cae52, 0x94b456], roof: 0xd8102a, trees: [['round', 1, [0x5f8f3a, 0x6a9a40, 0x557f36]]], treeN: 260, hills: { n: 12, color: 0x7a9458, r: [90, 160], h: [25, 50], d: [220, 360] } } },
  { id: 'netherlands', name: '네덜란드 · 잔드보르트', sub: '모래 언덕 · 19° 뱅크 휴헨홀츠와 마지막 코너',
    path: 'YgYgYgYgYhYhYiZkZjZjYjYhYgYfZeYdZcZdYeYeYfYgYgYgYgYgYgYgYgYgYgYfYgZdbaeYiZlaodogogofofneodndodncneoeogoinjnknkohogofoeogofndmaiZfYdZcZbZcZcZcZcacZbZbaabZcZbacaaaabacabZcZdZcZeYeYdZeYdZcZcZdYdZeYfYfYfYfYgYgYhYhYjZkZmbodneogogoiohogohohojniohohogogogoimlkninhogofogoeofodnamZjYfacaacZcabZbaaaabZdYeYfYhZjalcnfogohojnknmmmlnknlmkmlmlmmlmlnkmknjojnhoiohojnlnmlmlmmmlknjnioioiojnmmnjoiogneodndncncncnbmcncncncnbndncndodofohninkmmlmknjnjoinhohogoeoencobmbmalalZkZkYjZiYiYiYhYhYgYhYgYgYgYgYgYg',
    elev: [[0, 0], [0.15, 3], [0.22, 8], [0.35, 14], [0.5, 10], [0.62, 16], [0.75, 8], [0.85, 4], [0.95, 1]], bank: [[0.2, 0.29, 19], [0.86, 0.97, 18]],
    th: { sky: 0x9cc8e8, fog: [200, 720], ground: 0xd8c890, band: [0x8ab060, 0x92b866], roof: 0xff7a00, trees: [['pine', 0.6, [0x3f6a40, 0x4a7444]], ['round', 0.4, [0x6a8a50, 0x76944e]]], treeN: 160, water: 'sea', seaSide: 'W', waterColor: 0x4a88b0, hills: { n: 18, color: 0xd8c890, r: [40, 90], h: [10, 24], d: [120, 300] } } },
  { id: 'monza', name: '이탈리아 · 몬차', sub: '속도의 신전 · 긴 직선과 파라볼리카',
    path: 'eYeZeYdYeYeZeYdYeZeYeYfYeZgYgYiYjYkZlbnbncndodneofofofogogofogohogohoinjnknklmlmlnknknjnknknknknjnjoknjnknjnknlnknknknknlmknlmlmmmlmmlmmlmmlmmlmmlmmlmmlmmlmmlmmmlmlmlnlmlmlmmmlmmllmmmmllmmmlmlnlmknkoknjoinjoioinjojnjnjojnjoioioinhohohohogohogogogogogogogogogogogogohohoiohohohogohogogogogogogohohohohoiohogohogogogogogogohohnhohojnjojmlmmkmjohogofndocnbmalalZkZkYjZjYiYiYiZiYhYhYhYgYgYgYgYgYgYgYgYfYgYfYeYfYfYfYfYgYgYgYgYgYgYfYgYfYfYeZfYfYfYgYgYfYgYgYgYgYfYfYfYfYeYfYgYfYgYgYgYgYgYgYgYfYfYfYfYfYfYfYfYgYgYgYgYgYgYgYgYgYfYgYfYfZfYfYgYhYhYiYiZjYhYiYgYgYgYfYfYfYeYfZfYeYeYeZdYdZcacZbabbaaacabZcZcZcZdZeYfYfYfYfYeYfZfYfYfYgYfYgYgYgYgYgYgYfYfYfYeYfYeYeZdYdZcZcZcZdZcYdZeYdZ',
    elev: [[0, 0], [0.5, 3]], bank: [],
    th: { sky: 0x9ad2f2, fog: [240, 820], ground: 0x7cb84e, band: [0x74b048, 0x7cb84e], roof: 0xd8102a, trees: [['round', 0.6, [0x4f8f3a, 0x5a9a40]], ['cypress', 0.4, [0x2f5f30, 0x3a6a34]]], treeN: 360, hills: { n: 8, color: 0x8a9cb0, r: [110, 170], h: [50, 90], d: [330, 430], snow: true } } },
  { id: 'baku', name: '아제르바이잔 · 바쿠', sub: '구시가지 성벽 언덕 · 2km 전개 직선',
    path: 'ndodndodndodndndodndodndodndndodndndodncmbmbkZiYfYeZdYdZdYdZcZdZcYdZdZdZcYdZbZbbZcYeYgYiZiYjZjYjZiYjZjYiYjZiYjZiYjYiZjYjZiYjZjZjYkZjZjYjZkZjYjZjZkZkbmdofnioiojnjoioinhogofodocnbmalZkZkZjYjZjYjZjZjYjZjZkYjZjZjYjZjYjZkZjZjYkZjZkZjZkZkZjZkZkZlalalambmcnbmZkZjYkZjalZlalalalalZlalalZkalZlakZlalalamakYiYeZdZcabaacabZcabZabaaZcZcZdZcZcabZcZcYeYfYiZjZjZkZkZkZjYjZjYjZjYjZjZkZkZkakamalbmbncndndndoeoendoeoeneoeofofofogogogohogoinhoiojojnknlmmlmlnlnjnknkojnknjnjojnjojniojoiohohofnencmalalakZkZkZkZkZlakZlamambmambmbmbmbnblbmalalZkZkZjZkZjZkZlZlamandneoeodndndncncnbncmcnbmcnbncmbmbnblamblalZkZkZkambncncncodndodneodneodndodndncndocndncndodncndodndodndndodndodndndodndncndocndncndncodndndodndodndod',
    elev: [[0, 0], [0.25, 2], [0.38, 18], [0.5, 14], [0.6, 6], [0.75, 0]], bank: [],
    th: { sky: 0xe8c8a0, fog: [200, 760], ground: 0xc8b890, band: [0x8a8478, 0x928c80], hemi: [0xffe8d0, 0x6a5a50, 0.85], sun: 1.3, roof: 0x0a8ad0, trees: [['round', 1, [0x6a8a50, 0x76944e]]], treeN: 60, water: 'sea', seaSide: 'S', waterColor: 0x3a7ab0, city: { n: 60, d: [24, 70], h: [12, 30], colors: [0xe8d8b0, 0xd8c8a0, 0xf0e0c0, 0xc8b490] }, far: { n: 30, h: [60, 180], colors: [0x8a96a8, 0x5a6a88, 0x9aa6b4], ang: -2.0 } } },
  { id: 'singapore', name: '싱가포르 · 마리나 베이', sub: '야간 시가지 · 직각 코너 연속',
    path: 'YgYgYgYgYgYfYgYfYeYeZeYeYeZdZdYcZdZcZcZcZcZdZdYcZdZdYcZdZdYdYfZgYiZkalambmbmcnbncmamalYiYgZeZdZbZcabZcZcZdYeYfYjakbmbncncmbncnbmcnbncncncncncmcncncncncndneoeogohojnknknlmlmlnlmknknjnlnkmmmlmnlmlmlnkmlnkojognembkYiZiYhYhYhYhYhYhYhYhZhYhYhYhYhYiYhYjZiYjYiZjYkZkZlambndofogojnjnjokmknknknknknkojnjoioiniojnkmkmmmlmmnknjnjohohogohogogofoendmbmalamamcncoeogogohoiniokmkmmmlmlnkojohnhohogohohohohogogogogofofoenencnbmblakZiYiZgYfYfYfYfYeYfYeYfYfYeZfYfYgYfYfYgYeYfYeYeZdYeYeYfZeYfYeYdZdYbaabZbZdYdZeYeYgYjaldndofngohoiojoinkojnjnjnkoinjoiogogofodnbmZlZiYiYhYgYgYgYgYgYgYgYgYgYgYgYgYgYg',
    elev: [[0, 0], [0.5, 1]], bank: [],
    th: { sky: 0x0e1430, fog: [170, 700], ground: 0x2f5a3a, band: [0x3a3a48, 0x40404e], hemi: [0x8090c0, 0x202838, 0.6], sun: 1.0, roof: 0x6a2a8a, trees: [['palm', 0.5, [0x2f5a32, 0x386838]], ['round', 0.5, [0x2f5a32, 0x2a5030]]], treeN: 70, water: 'sea', seaSide: 'E', waterColor: 0x15335a, city: { n: 50, d: [26, 75], h: [20, 70], colors: [0x2a3248, 0x323a52, 0x3a3048], lit: true }, far: { n: 40, h: [60, 180], colors: [0x283048, 0x30384e, 0x242a40], ang: 0.3, lit: true }, lamps: true } },
  { id: 'usa', name: '미국 · 오스틴', sub: '텍사스 언덕 · 가파른 오르막 1번 코너',
    path: 'YhYhYiYhYhZiYhYhYiYhYiYhYiZhYiYhYhYiYhYhZiYkakbncncncmamZkZjZkalcnhojnknknlnkmjojnjohohogoeneodocncmamalalZkYjZiYiYhYgYgYfYeZeYdZcZcacZbaabbaabaaabaabaaababZcYeZeYhYhYjZjYjZjZkZjYkZjZjZkZkcnfoinmmmlnlmknknlmknlnkmknlnkmlnknlmknknlmknlnkmlnknlmknknlmknknlnkmknlnknkmlnknlmknknlnjogndlaiYfZdYeYeZfYfYgYhYiYiYkZkalZmbmambncmbncnbmcncnbmcnbmbmalalakZlalZlalambmalamakakZkZjYjZjZkZkZlamambmbodndoeofogohohnioioiniohogofoencmbnbmblanbmcodneofohoiojniojohohogofoenfoeoendoendncnbmbmbmalalamalalalalZlalalamalalZjZhYcZacYeZiYjZiYjYiZjYiZjYiYjZiYjZjYjZjYiZiYjYiYiZiYiYiYiZiYiYiZiYiYiYiYiZiYhYiYhYiYhZiYiYiYhYiZiYhYiYhYh',
    elev: [[0, 0], [0.06, 26], [0.15, 15], [0.25, 8], [0.45, 0], [0.55, 2], [0.7, 4], [0.85, 2], [0.95, 0]], bank: [],
    th: { sky: 0x7fc4f0, fog: [240, 820], ground: 0xb5a65c, band: [0xaa9c54, 0xb2a35a], roof: 0x2f5fbf, trees: [['round', 1, [0x6f8a40, 0x7a9448]]], treeN: 90, tower: true, hills: { n: 10, color: 0xa89a6a, r: [80, 150], h: [18, 36], d: [260, 400] } } },
  { id: 'mexico', name: '멕시코 · 멕시코시티', sub: '해발 2200m · 야구장 관중석 구간과 페랄타다',
    path: 'ogohogogogohohohohogohogogogogogogngohohoiohogohogohohohohohohogogogohognhoiohohogohogogogogohohoiohogohogogohohniojmkmmkmjoioinioiojnhohofofoeoendodndodncncncncncncmbnbmcnbncmcndncncncncncncncncncnbmcnbncmcncncneoengogohogogodobmalYjZhYdbadZfYhYhYhYhYhYgYgYhYhYhYhZhYgYeYdYcabaaaabababaabaaababaababZcYeYeYfYgYgYfYgZeYdZcbababZcZcabaabZbZdYdZdYdZeYdYeZeYeYeZeYeYfYgYfYgYgYfYfYfYfYfYfYgYfYgYfZfYfYfYeYeZdabbadYeZeYdYcZbaabZdYeYeYfYfYfYfZeZdaaeYhYjZlZlbnbmbodneoeogogofohogogohohohohohohogogogngohohohohohohogogoh',
    elev: [[0, 0], [0.3, 2], [0.6, 1], [0.85, 3]], bank: [[0.88, 0.97, 5]],
    th: { sky: 0x8ec8ee, fog: [220, 780], ground: 0x7ab050, band: [0x6ea848, 0x76ae4e], roof: 0x0f8a3a, trees: [['round', 1, [0x4f8a3a, 0x5a9440]]], treeN: 200, far: { n: 50, h: [20, 70], colors: [0xe8c8a0, 0xd8a888, 0xf0d8b8, 0xc89878], ang: 1.0 }, hills: { n: 10, color: 0x7a8aa0, r: [110, 180], h: [60, 120], d: [300, 430] } } },
  { id: 'brazil', name: '브라질 · 인터라고스', sub: '반시계 방향 · 세나 S와 오르막 직선',
    path: 'ogogogogogogogogogogogofoendnclajYiZhYgYgYfYeYeYdZbZbabbZbZbZdZdYdZdYeYdZeYdZeYdZdYdZdZdYcZdZdYcZdZbacbabZdZeYgYiZkZmancndndncodncndofoimminhoiojnmmniogodnclbmakZlamambmbncndofojlmineodncndodneofohoinknlmmmnknknjojoiniojoinioioiogofndmakZjZhYhYgYfYeYeZdYdZcZcZbZcabZbabaaaaabbabZbZcZdYeYeYfYgYfYgYgYhYgYhYgYhYhYhYgYgYgYgYhYgYhYgYhYiZiYjZjZkZkZkalalZlZkZjZkZkZjYkZjZkZjZkZkYjZkZjZkZjYkZjZkZjZkZkZkZkZlalalcneofojnknlmknjohogogogohohoinjojnlnlmmlmloknioioiogohogogogogogogogogogogogogogogogogogogogogogogog',
    elev: [[0, 18], [0.06, 10], [0.12, 4], [0.22, 0], [0.3, -2], [0.45, 6], [0.55, 4], [0.62, 2], [0.7, -3], [0.78, -2], [0.9, 14], [0.97, 18]], bank: [],
    th: { sky: 0x8cd0ee, fog: [230, 780], ground: 0x5fb048, band: [0x57a842, 0x5fb048], roof: 0xf2c200, trees: [['palm', 0.3, [0x3f9a3a, 0x48a440]], ['round', 0.7, [0x3f9a3a, 0x2f8a34, 0x4aa844]]], treeN: 300, hills: { n: 12, color: 0x4f8a48, r: [90, 150], h: [40, 90], d: [240, 380] }, far: { n: 40, h: [20, 70], colors: [0xd8a070, 0xc8c0b0, 0xe0d0a0, 0xb88870], ang: 1.0 } } },
  { id: 'lasvegas', name: '미국 · 라스베이거스', sub: '네온 스트립 야간 시가지 · 1.9km 직선',
    path: 'gYgYgYgYgYgYgYgYgYgYfYfYfYeYeZcYdZcZbacZbababZaababababababZbabaaabaabZbZeYfYiakbndneogogohoiniojojnknknjnhofodnbmZlZjYjYiZhYhYgYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgXgYgYgYgYgYgYgYgYgYgYgYgYgYgYhYhZhYhYhYhYhYhYgYgYgYgYgYgYfYfYeZdZcbacZeYeYfYfYfYfYfZeYdYeZcYcaaabaZbZcZdZdYdYeYfZeYgYgYhYhYiYjZjZkZkalambmbmcncncndneoeoeofofogogogogogogogofogofneoeocncnbmamZkZkZjZjYjYiZjZjZkZkZlakZlamblambncmcoeneofogohoiojnknlmnlmknknknknknknknknknkmlnknknlmknknknknknjnkojnknjojnknjojnjnjojnjojnjoinjoioioiohniohoiohohogohogogogogogogogogogogogogogogogogogogogogogogogogogogogogogogofogofofofofofogogohohohohohogohogogogogogogogogogogogogogogogogogogofogoeoendmbmbmakZkZjZiYhYhYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgY',
    elev: [[0, 0], [0.5, 1]], bank: [],
    th: { sky: 0x120c2a, fog: [200, 760], ground: 0x4a4038, band: [0x3a3a48, 0x40404e], hemi: [0xb090d0, 0x2a2030, 0.65], sun: 0.9, roof: 0xd81e8a, trees: [['palm', 1, [0x2f5a32, 0x386838]]], treeN: 40, city: { n: 50, d: [28, 80], h: [24, 80], colors: [0x2a2240, 0x3a2a50, 0x22304a], lit: true }, far: { n: 40, h: [60, 200], colors: [0x281e40, 0x30284e, 0x201a38], ang: 0.0, lit: true }, lamps: true } },
  { id: 'qatar', name: '카타르 · 루사일', sub: '사막 야간 레이스 · 빠르게 이어지는 코너',
    path: 'YgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYfYfYeZdZcbacZfYhZkZlZmbnbmcncncncncncncmblakYhZfYcZaaabZcZcZdZcZcZcZbabbabacZcZdZdYdZdZdYdZdYdZeYdZdYdZeYdYeZdYfYfYhYiZkZlZmbncncoeneoeofohoinkmllmknknjoinjojnjojnknlmojofmckZjYiZhYhYhYiYhYhYhYiYiZiYiYkZlambncoeohoimkmllmknkojnjnjoknkmlnlmmmlmlmlmknioiogogoeofoeneoeofohoinmmnkohofnfoeodndndocmcncmbmamalalakZlakZjZkZkYjZkZjZkZjYjZkZjYjZkZlZlalbnbncndodnfofogogogohohoinjnknllmlmlnknjnknjnjoiniogofododncnbmbnbmambmalbmambmambmcmcndofohojnjoknlmknlmlnlmlmknlmlnkmlnlmknlmlnkmlnjnjoiogneocnbmZkYiYhYhYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYg',
    elev: [[0, 0], [0.3, 4], [0.6, 2], [0.8, 5]], bank: [],
    th: { sky: 0x1c1a3a, fog: [200, 760], ground: 0xc8b088, band: [0x6a9a50, 0x72a256], hemi: [0xc0b8e0, 0x403830, 0.7], sun: 0.9, roof: 0x8a1538, trees: [['palm', 1, [0x3f7a3a, 0x4a8a40]]], treeN: 50, hills: { n: 14, color: 0xb09a70, r: [60, 120], h: [8, 20], d: [180, 360] }, lamps: true } },
  { id: 'abudhabi', name: '아랍에미리트 · 아부다비', sub: '야스 마리나 · 노을에서 밤으로',
    path: 'YgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYhYhYiZkalalbncmbnbmbmbmamalalamalbmambmambmbmcncncndndodndoendodneodndodndoendodndoeoeneoeoeofofofnfofofofofogofofogohohoioknlmnknknkoiniohogofodndndnblajZiYfYeYdZcYdZcZcZdZcZdYdZdYdZfYfYfYgYhYiYjZkZlamamcocndogojmknlmlnjojohogoendncmakZhYgYfYdZdYdZdZcYdZcZcZdZdYeZfYiYjZkZmalamambncndogoinklmlmknknjnkoknknjnknjnknknknknknknknjnknknknknknlnlmllnlojnhogoeodncncncncmcncnbmcmalakZkZiYiYhZiYiYiYjZkZlanbncneoeofogofofofoeofoeneoeodndndodndodndodndndncnbmbmbmamcncodndoencmbjYfYcaZbYeYeZfYgYgYgXgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYgYg',
    elev: [[0, 0], [0.4, 3], [0.7, 1]], bank: [],
    th: { sky: 0x3a2a5a, fog: [200, 760], ground: 0xc8b088, band: [0x3a3a48, 0x40404e], hemi: [0xffc8b0, 0x40304a, 0.75], sun: 1.0, roof: 0x5a8ad0, trees: [['palm', 1, [0x3f7a3a, 0x4a8a40]]], treeN: 70, water: 'sea', seaSide: 'S', waterColor: 0x1f5a8a, far: { n: 30, h: [40, 120], colors: [0x2a3248, 0x323a52, 0x3a3048], ang: -1.0, lit: true }, lamps: true } },
];
const PATH_AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function decodePath(s) {
  const out = [[0, 0]]; let x = 0, z = 0;
  for (let i = 0; i + 1 < s.length; i += 2) { x += PATH_AL.indexOf(s[i]) - 32; z += PATH_AL.indexOf(s[i + 1]) - 32; out.push([x, z]); }
  return out;
}
const TRACK_KEY = 'pixelf1_timeattack_v2_trackid';
let TRACK = (() => { try { const t = TRACKS.findIndex((x) => x.id === localStorage.getItem(TRACK_KEY)); return t >= 0 ? t : 0; } catch (e) { return 0; } })();
let TH, curve, TRACK_LEN = 0, N = 0, BOX;
const HALF_W = 8.5;                            // track half width (m): room for a pack, tight enough to punish mistakes
let C = [], T = [], NR = [], curv = [];        // centre, tangent, right-normal, signed curvature (rad / m, > 0 turns right) per sample
let Y = [], GR = [], BK = [], BRIDGE = [];
let WALL_L = [], WALL_R = [], RL = [], RC = [], RK = [];
let MUL = new Float32Array(0), MUL_FOR = -1;      // AI's learned corner-speed factor per sample (practice laps), and for which circuit   // tyre-wall distance each side, racing-line offset and its curvature
const WALL_MAX = HALF_W + 10;
const LEARN = { it: 22, fine: 12, up: 1.04, upFine: 1.02, brake: 56, edge: 1.8, kerb: 1.0 };   // AI practice: rough and fine passes, step up, braking it learns with, margin from the track edge
      // road height, gradient along the track, bank (height change per metre to the right), bridge deck
const SURF_W = HALF_W + 12;                    // the road's tilt carries on this far out (verge, run-off)
const surfY = (k, lat) => Y[k] + Math.max(-SURF_W, Math.min(SURF_W, lat)) * BK[k];
const world = new THREE.Group(); scene.add(world);   // everything that belongs to the current circuit
const lights = [];                             // start gantry bulbs
let terrainAt = () => 0;                       // ground height anywhere (set when the world is built)
let roadMesh = null;                           // the asphalt (darkened when wet)
camera.far = 1400;                             // distant mountains and skylines

// smooth periodic profile through [fraction, value] keys
function profileAt(keys, f) {
  let i = keys.length - 1;
  for (let j = 0; j < keys.length; j++) if (keys[j][0] <= f) i = j;
  const a = keys[i], b = keys[(i + 1) % keys.length];
  const fb = b[0] <= a[0] ? b[0] + 1 : b[0], ff = f < a[0] ? f + 1 : f;
  const u = Math.max(0, Math.min(1, (ff - a[0]) / Math.max(1e-6, fb - a[0])));
  return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * u)) / 2;
}
function smoothLoop(arr, r, times = 1) {
  let a = arr;
  for (let t = 0; t < times; t++) {
    const n = a.length, out = new Array(n);
    let s = 0; for (let o = -r; o <= r; o++) s += a[(o + n) % n];
    for (let i = 0; i < n; i++) { out[i] = s / (2 * r + 1); s += a[(i + r + 1) % n] - a[(i - r + n) % n]; }
    a = out;
  }
  return a;
}

// centre line, heights, banking, bridge
function buildTrackData(tr) {
  const CTRL = decodePath(tr.path).map(([x, z]) => new THREE.Vector3(x, 0, z));
  curve = new THREE.CatmullRomCurve3(CTRL, true, 'centripetal');
  TRACK_LEN = curve.getLength();
  N = Math.round(TRACK_LEN / 2);               // ~2 m per sample
  C = []; T = []; NR = [];
  for (let i = 0; i < N; i++) {
    const u = i / N;
    C.push(curve.getPointAt(u));
    const t = curve.getTangentAt(u); t.y = 0; t.normalize();
    T.push(t);
    NR.push(new THREE.Vector3(-t.z, 0, t.x));   // right-hand side
  }
  curv = C.map((_, i) => {
    const a = T[(i - 2 + N) % N], b = T[(i + 2) % N];
    return Math.atan2(a.x * b.z - a.z * b.x, a.dot(b)) / 8;
  });
  Y = smoothLoop(C.map((_, i) => profileAt(tr.elev, i / N)), 12, 3);
  GR = Y.map((_, i) => (Y[(i + 1) % N] - Y[(i - 1 + N) % N]) / 4);
  let bk = new Array(N).fill(0);
  for (const [f0, f1, deg] of tr.bank || []) {
    const i0 = Math.round(f0 * N), i1 = Math.round(f1 * N);
    let turn = 0; for (let i = i0; i <= i1; i++) turn += curv[i % N];
    const v = -Math.sign(turn) * Math.tan(deg * Math.PI / 180);   // right-hand corner: the right (inside) edge is lower
    for (let i = i0; i <= i1; i++) bk[i % N] = v;
  }
  BK = smoothLoop(bk, 8, 2);
  // a road that passes over another one (Suzuka's crossover) is a bridge deck
  BRIDGE = new Array(N).fill(0);
  const gap = (HALF_W * 2 + 6) ** 2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j += 2) {
    const d = Math.min(Math.abs(i - j), N - Math.abs(i - j));
    if (d < 60) continue;
    if ((C[i].x - C[j].x) ** 2 + (C[i].z - C[j].z) ** 2 < gap && Y[i] > Y[j] + 4) { BRIDGE[i] = 1; break; }
  }
  const br = BRIDGE.slice();
  for (let i = 0; i < N; i++) if (br[i]) for (let o = -12; o <= 12; o++) BRIDGE[(i + o + N) % N] = 1;
  BOX = C.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), x1: Math.max(b.x1, p.x), z0: Math.min(b.z0, p.z), z1: Math.max(b.z1, p.z) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  // tyre walls at the edge of the run-off; where another part of the track runs close by, the wall stands halfway between
  WALL_L = new Float32Array(N).fill(WALL_MAX); WALL_R = new Float32Array(N).fill(WALL_MAX);
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j += 2) {
    const dd = Math.min(Math.abs(k - j), N - Math.abs(k - j));
    if (dd < 25 || Math.abs(Y[k] - Y[j]) > 3) continue;
    const dx = C[j].x - C[k].x, dz = C[j].z - C[k].z;
    if (dx * dx + dz * dz > 4 * WALL_MAX * WALL_MAX) continue;
    if (Math.abs(dx * T[k].x + dz * T[k].z) > 8) continue;
    const lat = dx * NR[k].x + dz * NR[k].z;
    if (lat > 0) WALL_R[k] = Math.min(WALL_R[k], lat / 2); else WALL_L[k] = Math.min(WALL_L[k], -lat / 2);
  }
  for (const W of [WALL_L, WALL_R]) {
    const w0 = W.slice();
    for (let k = 0; k < N; k++) { let m = WALL_MAX; for (let o = -6; o <= 6; o++) m = Math.min(m, w0[(k + o + N) % N]); W[k] = Math.max(HALF_W + 1.5, m); }
  }
  computeLine(LEARN.edge);
  MUL_FOR = -1;                                   // the AI re-applies what it learned for this circuit (cached)
}
// racing line: relax the centre line toward its neighbours (shortest, least-curved path), staying `edge` metres inside the track
function computeLine(edge) {
  RL = new Float32Array(N);
  const LIM = HALF_W - edge;
  for (const [K, it] of [[16, 120], [8, 120], [3, 80]]) for (let n = 0; n < it; n++) for (let i = 0; i < N; i++) {
    const a = (i - K + N) % N, b = (i + K) % N;
    const mx = (C[a].x + NR[a].x * RL[a] + C[b].x + NR[b].x * RL[b]) / 2, mz = (C[a].z + NR[a].z * RL[a] + C[b].z + NR[b].z * RL[b]) / 2;
    const t = (mx - C[i].x) * NR[i].x + (mz - C[i].z) * NR[i].z;
    RL[i] = Math.max(-LIM, Math.min(LIM, RL[i] + (t - RL[i]) * 0.6));
  }
  RL = Float32Array.from(smoothLoop(Array.from(RL), 3, 2));
  const Q = (i) => [C[i].x + NR[i].x * RL[i], C[i].z + NR[i].z * RL[i]];
  // signed curvature of the racing line (> 0 turns the way a positive steer does), for the AI's steering feed-forward
  const th = C.map((_, i) => { const a = Q(i), b = Q((i + 1) % N); return Math.atan2(-(b[1] - a[1]), b[0] - a[0]); });
  RK = smoothLoop(C.map((_, i) => {
    let d = th[i] - th[(i - 1 + N) % N]; d = Math.atan2(Math.sin(d), Math.cos(d));
    const a = Q((i - 1 + N) % N), b = Q((i + 1) % N);
    return d / Math.max(0.5, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
  }), 2, 2);
  RC = smoothLoop(C.map((_, i) => {
    const a = Q((i - 3 + N) % N), b = Q(i), c = Q((i + 3) % N);
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1];
    return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) / Math.max(1, (Math.hypot(ux, uz) + Math.hypot(vx, vz)) / 2);
  }), 2, 1);
}

const ASPHALT = col(0x55525e), ASPHALT2 = col(0x4c4954), WHITE = col(0xf2f4fa), RED = col(0xe0141e), DARK = col(0x2a2830);
function col(h) { return new THREE.Color(h); }
// The ground layers lie a few centimetres apart; the logarithmic depth buffer keeps them from z-fighting,
// and the draw order puts the lower layer first.
function groundLayer(mesh, layer) {
  mesh.renderOrder = -100 + layer;
  mesh.receiveShadow = true;
}
function ribbon(offA, offB, dy, colorAt, layer, step = 1) {
  const pos = [], cl = [], idx = [];
  for (let i = 0; i <= N; i += step) {
    const k = i % N;
    for (const o of [offA, offB]) {
      const lat = typeof o === 'function' ? o(k) : o;
      const p = C[k].clone().addScaledVector(NR[k], lat);
      pos.push(p.x, surfY(k, lat) + dy, p.z);
      const c = colorAt(k); cl.push(c.r, c.g, c.b);
    }
  }
  const rows = pos.length / 6;
  for (let r = 0; r < rows - 1; r++) { const a = r * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // CCW from above -> faces up
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap }));
  groundLayer(m, layer);
  world.add(m);
  return m;
}
// helper: place a part with outline in world space
function worldPart(geo, mat, x, y, z, rotY = 0, parent = world) {
  const m = part(geo, mat, x, y, z, parent);
  m.rotation.y = rotY;
  return m;
}
function clearWorld() {
  const keep = new Set(Object.values(M));
  world.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material !== outlineMat && !keep.has(o.material)) {
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
  });
  for (let i = outlines.length - 1; i >= 0; i--) { let p = outlines[i]; while (p && p !== world) p = p.parent; if (p === world) outlines.splice(i, 1); }
  world.clear();
  lights.length = 0;
}

function buildWorld(t) {
  TRACK = t;
  try { localStorage.setItem(TRACK_KEY, TRACKS[t].id); } catch (e) {}
  clearWorld();
  const tr = TRACKS[t];
  TH = Object.assign({ hemi: [0xfff4e0, 0x5a6a50, 0.8], sun: 1.5, roof: 0xd6141c, fog: [180, 420] }, tr.th);
  scene.background.set(TH.sky); scene.fog.color.set(TH.sky); scene.fog.near = TH.fog[0]; scene.fog.far = TH.fog[1];
  hemi.color.set(TH.hemi[0]); hemi.groundColor.set(TH.hemi[1]); hemi.intensity = TH.hemi[2]; sun.intensity = TH.sun;
  buildTrackData(tr);

  let seed = 12345 + t * 977; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pickOf = (a) => a[(rnd() * a.length) | 0];
  const CX = (BOX.x0 + BOX.x1) / 2, CZ = (BOX.z0 + BOX.z1) / 2, RAD = Math.hypot(BOX.x1 - BOX.x0, BOX.z1 - BOX.z0) / 2;
  // distance from a point to the track centre line, and the nearest sample
  function trackNear(x, z, step = 3, skipBridge = false) {
    let d = 1e18, k = 0;
    for (let i = 0; i < N; i += step) {
      if (skipBridge && BRIDGE[i]) continue;
      const dx = C[i].x - x, dz = C[i].z - z, q = dx * dx + dz * dz; if (q < d) { d = q; k = i; }
    }
    return [Math.sqrt(d), k];
  }
  function insideTrack(x, z) {
    let inside = false;
    for (let i = 0, j = N - 1; i < N; j = i++) { const a = C[i], b = C[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; }
    return inside;
  }
  const isWater = (x, z, d) => {
    switch (TH.water) {
      case 'lake': return d > 32 && insideTrack(x, z);
      case 'island': return d > 55 && d < 240;
      case 'sea': {
        const s = TH.seaSide || 'S';
        return d > 30 && (s === 'S' ? z > BOX.z1 - 40 : s === 'N' ? z < BOX.z0 + 40 : s === 'E' ? x > BOX.x1 - 70 : x < BOX.x0 + 70);
      }
      default: return false;
    }
  };
  // keep the start area (grid, gantry, grandstand) clear of buildings
  const nearStart = (x, z) => Math.hypot(x - C[0].x, z - C[0].z) < 90 || Math.hypot(x - C[Math.round(N * 0.04)].x, z - C[Math.round(N * 0.04)].z) < 70;
  const minY = Math.min(...Y), maxY = Math.max(...Y), baseY = Y.reduce((a, b) => a + b, 0) / N;
  const waterY = minY - 0.6, plainY = minY - 2;   // the plain beyond the terrain grid lies below every road

  // ---------- terrain: a height grid that follows the road near it and rolls away into hills further out ----------
  const GS = 8, PAD = 320;
  const gx0 = Math.floor((BOX.x0 - PAD) / GS) * GS, gz0 = Math.floor((BOX.z0 - PAD) / GS) * GS;
  const nx = Math.ceil((BOX.x1 + PAD - gx0) / GS) + 1, nz = Math.ceil((BOX.z1 + PAD - gz0) / GS) + 1;
  // spatial buckets of road samples (bridges left out: the ground runs under them)
  const BS = 32, buckets = new Map();
  for (let i = 0; i < N; i++) {
    if (BRIDGE[i]) continue;
    const key = `${Math.floor(C[i].x / BS)},${Math.floor(C[i].z / BS)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(i);
  }
  function nearRoad(x, z) {                      // nearest non-bridge sample within ~100 m: [dist, k] or null
    const bx = Math.floor(x / BS), bz = Math.floor(z / BS);
    let best = 1e18, k = -1;
    for (let r = 0; r <= 3; r++) {
      for (let ix = bx - r; ix <= bx + r; ix++) for (let iz = bz - r; iz <= bz + r; iz++) {
        if (Math.max(Math.abs(ix - bx), Math.abs(iz - bz)) !== r) continue;
        const list = buckets.get(`${ix},${iz}`); if (!list) continue;
        for (const i of list) { const q = (C[i].x - x) ** 2 + (C[i].z - z) ** 2; if (q < best) { best = q; k = i; } }
      }
      if (k >= 0 && Math.sqrt(best) < r * BS) break;
    }
    return k < 0 ? null : [Math.sqrt(best), k];
  }
  // the lowest road surface right beside a point (every leg of road it is level with), so the ground never covers the road
  function lowRoad(x, z, near) {
    const bx = Math.floor(x / BS), bz = Math.floor(z / BS);
    let low = Infinity;
    for (let ix = bx - 1; ix <= bx + 1; ix++) for (let iz = bz - 1; iz <= bz + 1; iz++) {
      const list = buckets.get(`${ix},${iz}`); if (!list) continue;
      for (const i of list) {
        const dx = x - C[i].x, dz = z - C[i].z;
        if (dx * dx + dz * dz > near * near || Math.abs(dx * T[i].x + dz * T[i].z) > 2.6) continue;
        low = Math.min(low, surfY(i, dx * NR[i].x + dz * NR[i].z));
      }
    }
    return low;
  }
  const coarse = []; for (let i = 0; i < N; i += 6) if (!BRIDGE[i]) coarse.push(i);
  const roll = Math.min(18, (maxY - minY) * 0.35 + (TH.hills ? 3 : 1));
  const wetCell = new Uint8Array((nx - 1) * (nz - 1));
  for (let ix = 0; ix < nx - 1; ix++) for (let iz = 0; iz < nz - 1; iz++) {
    const x = gx0 + (ix + 0.5) * GS, z = gz0 + (iz + 0.5) * GS;
    if (!TH.water) continue;
    const nr = nearRoad(x, z); const d = nr ? nr[0] : trackNear(x, z, 6)[0];
    if (isWater(x, z, d)) wetCell[ix * (nz - 1) + iz] = 1;
  }
  const isWetCell = (ix, iz) => ix >= 0 && iz >= 0 && ix < nx - 1 && iz < nz - 1 && wetCell[ix * (nz - 1) + iz] === 1;
  const H = new Float32Array(nx * nz);
  const NEAR = HALF_W + 18, FAR = 90;
  for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
    const x = gx0 + ix * GS, z = gz0 + iz * GS;
    const nr = nearRoad(x, z);
    let h;
    let nearH = null, d = 1e9;
    if (nr) {
      d = nr[0]; const k = nr[1];
      const lat = (x - C[k].x) * NR[k].x + (z - C[k].z) * NR[k].z;
      nearH = surfY(k, lat) - 0.25;
    }
    if (nr && d < NEAR) h = Math.min(nearH, lowRoad(x, z, NEAR) - 0.3);
    else {
      let sw = 0, sh = 0;
      for (const i of coarse) { const q = (C[i].x - x) ** 2 + (C[i].z - z) ** 2; const w = 1 / (q + 900) ** 2; sw += w; sh += w * Y[i]; }
      const far = sh / sw;
      const u = Math.max(0, Math.min(1, (d - NEAR) / (FAR - NEAR))), s = u * u * (3 - 2 * u);
      h = nearH == null ? far : nearH * (1 - s) + far * s;
      if (d > NEAR) {                           // rolling hills away from the road
        const v = Math.max(0, Math.min(1, (d - 50) / 150));
        h += roll * v * (Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013 - 0.7) + 0.5 * Math.sin(x * 0.023 + z * 0.019));
      }
    }
    if (isWetCell(ix - 1, iz - 1) && isWetCell(ix, iz - 1) && isWetCell(ix - 1, iz) && isWetCell(ix, iz)) h = waterY - 1.6;
    const e = Math.min(ix, nx - 1 - ix, iz, nz - 1 - iz) * GS;   // fade to the flat plain at the edge of the grid
    if (e < 80) h = plainY + (h - plainY) * (e / 80);
    H[ix * nz + iz] = h;
  }
  terrainAt = (x, z) => {
    const fx = Math.max(0, Math.min(nx - 1.001, (x - gx0) / GS)), fz = Math.max(0, Math.min(nz - 1.001, (z - gz0) / GS));
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
    const a = H[ix * nz + iz], b = H[(ix + 1) * nz + iz], c = H[ix * nz + iz + 1], d = H[(ix + 1) * nz + iz + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  {
    const pos = new Float32Array(nx * nz * 3), idx = [];
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) { const o = (ix * nz + iz) * 3; pos[o] = gx0 + ix * GS; pos[o + 1] = H[ix * nz + iz]; pos[o + 2] = gz0 + iz * GS; }
    for (let ix = 0; ix < nx - 1; ix++) for (let iz = 0; iz < nz - 1; iz++) {
      const a = ix * nz + iz, b = (ix + 1) * nz + iz, c = ix * nz + iz + 1, d = (ix + 1) * nz + iz + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: TH.ground, gradientMap }));
    groundLayer(m, 0); world.add(m);
    const plain = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshToonMaterial({ color: TH.ground, gradientMap }));
    plain.rotation.x = -Math.PI / 2; plain.position.set(CX, plainY - 0.05, CZ); groundLayer(plain, -1); world.add(plain);
  }
  // water: a grid of square tiles in two tones, so it reads as pixels like everything else
  if (TH.water) {
    const pos = [], cc = [], idx = [];
    const wa = new THREE.Color(TH.waterColor), wb = wa.clone().multiplyScalar(0.9);
    for (let ix = 0; ix < nx - 1; ix++) for (let iz = 0; iz < nz - 1; iz++) {
      if (!isWetCell(ix, iz)) continue;
      const x = gx0 + ix * GS, z = gz0 + iz * GS;
      const b = pos.length / 3, c = (ix + iz) % 2 ? wa : wb;
      pos.push(x, waterY, z, x + GS, waterY, z, x, waterY, z + GS, x + GS, waterY, z + GS);
      for (let i = 0; i < 4; i++) cc.push(c.r, c.g, c.b);
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap }));
    groundLayer(m, 0.5); world.add(m);
  }
  const wet = (x, z) => isWetCell(Math.floor((x - gx0) / GS), Math.floor((z - gz0) / GS));

  // ---------- the road ----------
  const bandW = (k) => (BRIDGE[k] ? HALF_W + 1.6 : HALF_W + 9);
  // darker grass band (mowed stripes) right next to the track; concrete on a bridge
  const CONC = col(0xb8b2a4);
  // two strips, one per side, so no grass lies under the asphalt (at a distance it bled through as green streaks)
  const bandCol = (k) => (BRIDGE[k] ? CONC : col(TH.band[Math.floor(k / 6) % 2]));
  ribbon((k) => -bandW(k), -(HALF_W - 0.2), 0.0, bandCol, 1);
  ribbon(HALF_W - 0.2, (k) => bandW(k), 0.0, bandCol, 1);
  // asphalt with subtle banding so speed reads (stops where the white edge lines start)
  roadMesh = ribbon(-HALF_W + 0.4, HALF_W - 0.4, 0.04, (k) => (Math.floor(k / 4) % 2 ? ASPHALT : ASPHALT2), 2);
  {
    const pos = [], cl = [], idx = [], dirt = new THREE.Color(TH.ground).multiplyScalar(0.8);
    for (const side of [-1, 1]) {
      const b0 = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const k = i % N, lat = side * bandW(k), p = C[k].clone().addScaledVector(NR[k], lat), top = surfY(k, lat);
        pos.push(p.x, top, p.z, p.x, top - (BRIDGE[k] ? 1.2 : 9), p.z);
        for (let j = 0; j < 2; j++) cl.push(dirt.r, dirt.g, dirt.b);
      }
      for (let r = 0; r < N; r++) { const a = b0 + r * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap, side: THREE.DoubleSide }));
    world.add(m);
  }
  // white edge lines
  ribbon(-HALF_W, -HALF_W + 0.4, 0.08, () => WHITE, 3);
  ribbon(HALF_W - 0.4, HALF_W, 0.08, () => WHITE, 3);
  // tyre barriers at the edge of the run-off (cars cannot cross the grass to another part of the track)
  for (const side of [-1, 1]) {
    const pos = [], cc = [], idx = [], W = side > 0 ? WALL_R : WALL_L;
    const R1 = col(0xd6141c), W1 = col(0xe8e4dc);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if (BRIDGE[i] || BRIDGE[j]) continue;
      const c = Math.floor(i / 3) % 2 ? R1 : W1, base = pos.length / 3;
      for (const k of [i, j]) {
        const lat = side * W[k], p = C[k].clone().addScaledVector(NR[k], lat), y = surfY(k, lat);
        pos.push(p.x, y - 0.4, p.z, p.x, y + 0.9, p.z);
        for (let q = 0; q < 2; q++) cc.push(c.r, c.g, c.b);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    g.setIndex(idx); g.computeVertexNormals();
    world.add(new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap, side: THREE.DoubleSide })));
  }
  // curbs on corners only (red/white every 2 samples)
  const curbCol = (k) => !BRIDGE[k] && Math.abs(curv[k]) > 0.006 ? (Math.floor(k / 2) % 2 ? RED : WHITE) : null;
  for (const side of [-1, 1]) {
    const pos = [], cc = [], idx = [];
    for (let i = 0; i < N; i++) {
      const c = curbCol(i); if (!c) continue;
      const j = (i + 1) % N;
      const base = pos.length / 3;
      for (const k of [i, j]) for (const o of [HALF_W, HALF_W + 1.4]) {
        const p = C[k].clone().addScaledVector(NR[k], side * o);
        pos.push(p.x, surfY(k, side * o) + 0.1, p.z); cc.push(c.r, c.g, c.b);
      }
      if (side > 0) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      else idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap }));
    groundLayer(m, 4); world.add(m);
  }
  // bridge: parapet walls along the deck and pillars down to the ground
  if (BRIDGE.some(Boolean)) {
    const list = [];
    const overRoad = (x, z) => { for (let j = 0; j < N; j += 2) if (!BRIDGE[j] && (C[j].x - x) ** 2 + (C[j].z - z) ** 2 < (HALF_W + 4) ** 2) return true; return false; };
    for (let i = 0; i < N; i += 2) {
      if (!BRIDGE[i]) continue;
      const yaw = Math.atan2(-T[i].z, T[i].x);
      for (const s of [-1, 1]) {
        const p = C[i].clone().addScaledVector(NR[i], s * (HALF_W + 1.4)), top = surfY(i, s * (HALF_W + 1.4));
        list.push({ geo: new THREE.BoxGeometry(2.2, 1.2, 0.5), x: p.x, y: top + 0.5, z: p.z, yaw, color: 0xd8d2c4 });
        const gy = terrainAt(p.x, p.z);
        if (top - gy > 1 && !overRoad(p.x, p.z)) list.push({ geo: new THREE.BoxGeometry(2.2, top - gy, 0.4), x: p.x, y: (top + gy) / 2 - 0.1, z: p.z, yaw, color: 0x9a9488 });
      }
      if (i % 14 === 0) {
        const gy = terrainAt(C[i].x, C[i].z), top = Y[i];
        if (top - gy > 3 && !overRoad(C[i].x, C[i].z)) list.push({ geo: new THREE.BoxGeometry(2, top - gy, 2), x: C[i].x, y: (top + gy) / 2 - 0.3, z: C[i].z, yaw, color: 0xa8a294 });
      }
    }
    merged(list, vtoon(), true);
  }
  // start / finish checkered line at sample 0
  {
    const rows = 2, cols = 20, cw = (HALF_W * 2) / cols;
    const geo = new THREE.BoxGeometry(1.2, 0.04, cw);
    const blk = new THREE.MeshToonMaterial({ color: 0x1c1c24, gradientMap }), wht = new THREE.MeshToonMaterial({ color: 0xf2f4fa, gradientMap });
    const yaw = Math.atan2(-T[0].z, T[0].x);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const m = new THREE.Mesh(geo, (r + c) % 2 ? blk : wht);
      const lat = -HALF_W + cw * (c + 0.5);
      const p = C[0].clone().addScaledVector(T[0], (r - 0.5) * 1.2).addScaledVector(NR[0], lat);
      m.position.set(p.x, surfY(0, lat) + 0.1, p.z); m.rotation.y = yaw; m.receiveShadow = true; world.add(m);
    }
  }

  // start gantry with 5 lights (used for the countdown)
  {
    const yaw = Math.atan2(-T[0].z, T[0].x);
    const g = new THREE.Group();
    g.position.copy(C[0]).addScaledVector(T[0], 6); g.position.y = Y[0]; g.rotation.y = yaw; world.add(g);
    const frame = toon(0x2c2c36);
    for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.6, 9, 0.6), frame, 0, 3.5, s * (HALF_W + 1.5), g);
    part(new THREE.BoxGeometry(0.8, 1.2, HALF_W * 2 + 3.6), frame, 0, 7.6, 0, g);
    part(new THREE.BoxGeometry(0.9, 0.9, 6.2), toon(0xd6141c), 0, 8.8, 0, g);   // sponsor-less header board
    for (let i = 0; i < 5; i++) {
      part(new THREE.BoxGeometry(0.7, 1.0, 0.9), frame, -0.15, 7.6, (i - 2) * 1.2, g);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a1a1a }));
      bulb.position.set(-0.55, 7.6, (i - 2) * 1.2); g.add(bulb); lights.push(bulb);
    }
  }

  // grandstand along the main straight: short sections that follow the road, on whichever side has room
  {
    const SEG = 9, OFF = HALF_W + 16;                       // samples per section (18 m), distance from the centre line
    const s0 = Math.round(N * 0.012), s1 = Math.round(N * 0.075);
    const clear = (x, z) => {                                 // no other part of the circuit within reach
      for (let j = 0; j < N; j += 2) {
        if (j >= s0 - 40 && j <= s1 + 40) continue;
        if ((C[j].x - x) ** 2 + (C[j].z - z) ** 2 < (HALF_W + 22) ** 2) return false;
      }
      return true;
    };
    const spots = (side) => {
      const out = [];
      for (let k = s0; k + SEG <= s1; k += SEG) {
        const m = k + (SEG >> 1);
        const p = C[m].clone().addScaledVector(NR[m], side * OFF);
        if (clear(p.x, p.z)) out.push(m);
      }
      return out;
    };
    const L = spots(-1), Rt = spots(1);
    const side = Rt.length > L.length ? 1 : -1, list = side < 0 ? L : Rt;
    const conc = toon(0xd9d2c3), roof = toon(TH.roof), dark = toon(0x2c2c36);
    const pal = [0xe0141e, 0xfac81e, 0x2a78d0, 0xf2f4fa, 0xff7a00, 0x00594f, 0x1c1c24, 0xff87bc].map(col);
    const len = SEG * 2 + 0.4;
    const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.8, 0.6), new THREE.MeshToonMaterial({ gradientMap }), list.length * 4 * Math.ceil(len / 0.9));
    let n = 0; const mtx = new THREE.Matrix4();
    for (const m of list) {
      const g = new THREE.Group();
      g.position.copy(C[m]).addScaledVector(NR[m], side * OFF); g.position.y = surfY(m, side * OFF) - 0.3;
      g.rotation.y = Math.atan2(-T[m].z, T[m].x) + (side > 0 ? Math.PI : 0);   // seats always face the road
      world.add(g);
      for (let r = 0; r < 4; r++) part(new THREE.BoxGeometry(len, 1.2 + r * 1.2 + 1, 2.2), conc, 0, (1.2 + r * 1.2 + 1) / 2 - 1, -r * 2.2, g);
      part(new THREE.BoxGeometry(0.5, 9, 0.5), dark, 0, 3.5, -7.5, g);
      part(new THREE.BoxGeometry(len + 0.2, 0.4, 10), roof, 0, 8.2, -3.6, g);
      g.updateMatrixWorld(true);
      for (let r = 0; r < 4; r++) for (let x = -len / 2 + 0.6; x < len / 2 - 0.6; x += 0.9) {
        if (Math.random() < 0.15) continue;
        mtx.makeTranslation(x, 1.2 + r * 1.2 + 0.4, -r * 2.2).premultiply(g.matrixWorld);
        crowd.setMatrixAt(n, mtx); crowd.setColorAt(n, pal[(Math.random() * pal.length) | 0]); n++;
      }
    }
    crowd.count = n; world.add(crowd);
  }

  // many boxes / cones merged into one mesh (one draw call), coloured per vertex
  function merged(list, mat, outline) {
    const pos = [], nor = [], colr = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    for (const it of list) {
      const g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
      q.setFromAxisAngle(UPY, it.yaw || 0);
      m.compose(new THREE.Vector3(it.x, it.y, it.z), q, it.sc ? new THREE.Vector3(...it.sc) : s);
      g.applyMatrix4(m);
      c.set(it.color);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) colr.push(c.r, c.g, c.b);
    }
    if (!pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    const mesh = new THREE.Mesh(geo, mat);
    if (outline) {
      addOutlineNormals(geo);
      const ol = new THREE.Mesh(geo, outlineMat); mesh.add(ol); outlines.push(ol);
      mesh.castShadow = true; mesh.receiveShadow = true;
    }
    world.add(mesh);
    return mesh;
  }

  // buildings beside the track (street circuits) and a skyline in the distance
  const taken = [];
  const windows = [];
  // street buildings with their own style: villa with a tiled hip roof, apartments with window rows and a roof rail,
  // hotel with balconies, stepped tower, domed palace
  const hipRoof = () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  function styledBuilding(x, z, w, d, h, yaw, color, list, gy) {
    const at = (geo, y, c, sc) => list.push({ geo, x, y: y + gy, z, yaw, color: c, sc });
    const shade = (k) => new THREE.Color(color).multiplyScalar(k).getHex();
    const glass = pickOf([0x3a4a5c, 0x46566a, 0x2f3d50]), white = 0xf4efe4;
    const style = (rnd() * 5) | 0;
    if (style === 0) {                                  // villa: low, terracotta hip roof, shutters
      h = Math.min(h, 9 + rnd() * 5);
      at(new THREE.BoxGeometry(w, h + 2, d), h / 2 - 1, color);
      at(hipRoof(), h + 1.6, pickOf([0xc0583a, 0xb04a30, 0xd06a44]), [w + 1.2, 3.2, d + 1.2]);
      for (let y = 2.4; y < h - 1; y += 3.4) at(new THREE.BoxGeometry(w + 0.2, 1.3, d + 0.2), y, pickOf([0x3f7a5a, 0x5a7fa0, shade(0.7)]));
    } else if (style === 1) {                           // apartments: window rows + roof rail
      at(new THREE.BoxGeometry(w, h + 2, d), h / 2 - 1, color);
      for (let y = 2.2; y < h - 1.5; y += 3.2) at(new THREE.BoxGeometry(w + 0.16, 1.2, d + 0.16), y, glass);
      at(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), h + 0.2, white);
    } else if (style === 2) {                           // hotel: white balconies on every floor
      at(new THREE.BoxGeometry(w, h + 2, d), h / 2 - 1, color);
      for (let y = 3.2; y < h - 1; y += 3.2) {
        at(new THREE.BoxGeometry(w + 1.6, 0.35, d + 1.6), y, white);
        at(new THREE.BoxGeometry(w + 0.12, 1.4, d + 0.12), y + 1.2, glass);
      }
      at(new THREE.BoxGeometry(w * 0.5, 2.2, d * 0.5), h + 1.1, shade(0.85));   // roof plant room
    } else if (style === 3) {                           // stepped tower with glass bands and a mast
      const h1 = h * 0.55, h2 = h * 0.7, w2 = w * 0.62, d2 = d * 0.62;
      at(new THREE.BoxGeometry(w, h1 + 2, d), h1 / 2 - 1, color);
      at(new THREE.BoxGeometry(w2, h2, d2), h1 + h2 / 2, shade(0.92));
      for (let y = h1 + 2; y < h1 + h2 - 1; y += 2.8) at(new THREE.BoxGeometry(w2 + 0.14, 1.3, d2 + 0.14), y, glass);
      at(new THREE.BoxGeometry(0.3, 6, 0.3), h1 + h2 + 3, 0x9aa0a8);
    } else {                                            // palace: columns of windows, green copper dome
      h = Math.min(h, 14 + rnd() * 6);
      at(new THREE.BoxGeometry(w, h + 2, d), h / 2 - 1, color);
      for (let y = 2.4; y < h - 1; y += 3.6) at(new THREE.BoxGeometry(w + 0.16, 1.6, d + 0.16), y, shade(0.65));
      at(new THREE.BoxGeometry(w + 0.8, 0.6, d + 0.8), h, white);
      at(new THREE.SphereGeometry(Math.min(w, d) * 0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), h + 0.3, 0x6fa892);
    }
  }
  function building(x, z, w, d, h, yaw, color, lit, list) {
    const gy = Math.min(terrainAt(x - w / 2, z), terrainAt(x + w / 2, z), terrainAt(x, z - d / 2), terrainAt(x, z + d / 2));
    if (!lit && list.styled) { styledBuilding(x, z, w, d, h, yaw, color, list, gy); return; }
    list.push({ geo: new THREE.BoxGeometry(w, h + 3, d), x, y: gy + h / 2 - 1.5, z, yaw, color });
    if (lit) for (let y = 4; y < h - 2; y += 4.5) if (rnd() < 0.8)
      windows.push({ geo: new THREE.BoxGeometry(w + 0.3, 1.1, d + 0.3), x, y: gy + y, z, yaw, color: pickOf([0xffe08a, 0xfff2c0, 0x9fe6ff, 0xffc070]) });
  }
  if (TH.city) {
    const { n, d: [d0, d1], h: [h0, h1], colors, lit } = TH.city, list = [];
    list.styled = true;
    for (let tt = 0; tt < n * 40 && taken.length < n; tt++) {
      const x = BOX.x0 - d1 + rnd() * (BOX.x1 - BOX.x0 + 2 * d1), z = BOX.z0 - d1 + rnd() * (BOX.z1 - BOX.z0 + 2 * d1);
      const [dd, k] = trackNear(x, z);
      const w = 8 + rnd() * 10, dp = 8 + rnd() * 10;
      if (dd < d0 + Math.max(w, dp) / 2 || dd > d1 || wet(x, z) || nearStart(x, z)) continue;
      if (taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r + Math.max(w, dp) * 0.6)) continue;
      taken.push([x, z, Math.max(w, dp) * 0.6]);
      building(x, z, w, dp, h0 + rnd() * (h1 - h0), Math.atan2(-T[k].z, T[k].x), pickOf(colors), lit, list);
    }
    merged(list, vtoon(), true);
  }
  if (TH.far) {
    const { n, h: [h0, h1], colors, ang, lit } = TH.far, list = [];
    for (let i = 0; i < n; i++) {
      const a = ang + (rnd() - 0.5) * 1.3, r = RAD + 170 + rnd() * 140;
      const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r;
      if (wet(x, z)) continue;
      const w = 14 + rnd() * 20;
      building(x, z, w, w * (0.7 + rnd() * 0.6), h0 + rnd() * (h1 - h0), rnd() * 3, pickOf(colors), lit, list);
    }
    merged(list, vtoon(), false);
  }
  if (windows.length) merged(windows, glow(), false);

  // distant hills / mountains (Fuji, the Alps, desert dunes...)
  if (TH.hills) {
    const { n, color, r: [r0, r1], h: [h0, h1], d: [d0, d1], snow, fuji, side } = TH.hills, list = [];
    for (let i = 0; i < n; i++) {
      const a = side ? -Math.PI / 2 * side + (rnd() - 0.5) * 2.2 : rnd() * Math.PI * 2;
      const dist = RAD + d0 + rnd() * (d1 - d0), x = CX + Math.cos(a) * dist, z = CZ + Math.sin(a) * dist;
      const rr = r0 + rnd() * (r1 - r0), hh = h0 + rnd() * (h1 - h0), gy = terrainAt(x, z) - 2;
      list.push({ geo: new THREE.ConeGeometry(rr, hh, 7), x, y: gy + hh / 2 - 1, z, yaw: rnd() * 3, color });
      if (snow && hh > (h0 + h1) / 2) list.push({ geo: new THREE.ConeGeometry(rr * 0.3, hh * 0.3, 7), x, y: gy + hh * 0.85 - 0.8, z, yaw: 0, color: 0xf4f6fa });
    }
    if (fuji) {
      const a = -2.2, dist = RAD + 330, x = CX + Math.cos(a) * dist, z = CZ + Math.sin(a) * dist, gy = baseY - 2;
      list.push({ geo: new THREE.ConeGeometry(230, 170, 9), x, y: gy + 84, z, yaw: 0, color: 0x6f86b0 });
      list.push({ geo: new THREE.ConeGeometry(78, 58, 9), x, y: gy + 170 - 29 - 0.5, z, yaw: 0, color: 0xf4f6fa });
    }
    merged(list, vtoon(), false);
  }

  // night race: light poles all the way round
  if (TH.lamps) {
    const poles = [], heads = [];
    for (let i = 0; i < N; i += 14) {
      const s = (i / 14) % 2 ? 1 : -1, p = C[i].clone().addScaledVector(NR[i], s * (HALF_W + 3.5)), yaw = Math.atan2(-T[i].z, T[i].x);
      const gy = BRIDGE[i] ? surfY(i, s * (HALF_W + 1.4)) : surfY(i, s * (HALF_W + 3.5));
      poles.push({ geo: new THREE.BoxGeometry(0.35, 10, 0.35), x: p.x, y: gy + 4, z: p.z, yaw, color: 0x3a3a48 });
      const h = C[i].clone().addScaledVector(NR[i], s * (HALF_W + 2.2));
      heads.push({ geo: new THREE.BoxGeometry(1.4, 0.35, 0.9), x: h.x, y: gy + 9, z: h.z, yaw, color: 0xfff4c8 });
    }
    merged(poles, vtoon(), true);
    merged(heads, glow(), false);
  }

  // a tall observation tower by the first corner (Austin)
  if (TH.tower) {
    const k = Math.round(N * 0.08), p = C[k].clone().addScaledVector(NR[k], -(HALF_W + 40)), gy = terrainAt(p.x, p.z);
    part(new THREE.CylinderGeometry(1.6, 2.4, 48, 8), toon(0xc8102e), p.x, gy + 22, p.z, world);
    part(new THREE.CylinderGeometry(7, 5, 4, 10), toon(0xf2f4fa), p.x, gy + 47, p.z, world);
    taken.push([p.x, p.z, 10]);
  }

  // trees (instanced, with instanced outlines), several kinds per country
  {
    const KINDS = {
      pine:    { canopy: () => new THREE.ConeGeometry(2.2, 5, 7), cy: 4.1, trunk: [0.35, 0.45, 1.6] },
      round:   { canopy: () => new THREE.IcosahedronGeometry(2.3, 0), cy: 3.7, trunk: [0.3, 0.4, 2.4] },
      palm:    { canopy: () => new THREE.ConeGeometry(2.8, 1.1, 7), cy: 6.2, trunk: [0.2, 0.32, 6] },
      cypress: { canopy: () => new THREE.ConeGeometry(1.0, 7, 6), cy: 4.6, trunk: [0.25, 0.3, 1.2] },
    };
    const groups = TH.trees || [['pine', 1, [0x2f7d3a, 0x3f9a45, 0x2a6e36]]];
    const total = groups.reduce((a, g) => a + g[1], 0);
    const spots = groups.map(() => []);
    const want = TH.treeN ?? 260, far = TH.water === 'island' ? 52 : 140;
    let tries = 0, got = 0;
    while (got < want && tries++ < want * 70) {
      const x = BOX.x0 - far + rnd() * (BOX.x1 - BOX.x0 + 2 * far), z = BOX.z0 - far + rnd() * (BOX.z1 - BOX.z0 + 2 * far);
      const [d] = trackNear(x, z);
      if (d < HALF_W + 14 || d > far || wet(x, z)) continue;
      if (taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r + 2)) continue;
      let w = rnd() * total, gi = 0;
      while (gi < groups.length - 1 && w > groups[gi][1]) { w -= groups[gi][1]; gi++; }
      spots[gi].push([x, z, 0.8 + rnd() * 0.9, rnd(), terrainAt(x, z)]); got++;
    }
    const mk = (geo, mat, count) => {
      const im = new THREE.InstancedMesh(geo, mat, count); im.castShadow = true; im.receiveShadow = true; world.add(im);
      const ol = new THREE.InstancedMesh(geo, outlineMat, count); world.add(ol); outlines.push(ol);
      return [im, ol];
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    groups.forEach(([kind, , colors], gi) => {
      const list = spots[gi], K = KINDS[kind] || KINDS.pine;
      if (!list.length) return;
      const cg = K.canopy(); addOutlineNormals(cg);
      const tg = new THREE.CylinderGeometry(K.trunk[0], K.trunk[1], K.trunk[2] + 1, 6); addOutlineNormals(tg);
      const [cones, conesO] = mk(cg, new THREE.MeshToonMaterial({ gradientMap }), list.length);
      const [trunks, trunksO] = mk(tg, toon(0x7a4a2a), list.length);
      const cols = colors.map(col);
      list.forEach(([x, z, s, r, gy], i) => {
        q.setFromAxisAngle(UPY, r * 6);
        sc.set(s, s, s);
        m.compose(p.set(x, gy + K.cy * s, z), q, sc); cones.setMatrixAt(i, m); conesO.setMatrixAt(i, m);
        cones.setColorAt(i, cols[(r * cols.length) | 0]);
        m.compose(p.set(x, gy + (K.trunk[2] - 1) / 2 * s, z), q, sc); trunks.setMatrixAt(i, m); trunksO.setMatrixAt(i, m);
      });
    });
  }
}
const UPY = new THREE.Vector3(0, 1, 0);
const vtoon = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });

