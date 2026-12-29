// The sets of peg colours, the colours to pick your own from, and the line style that tells each side apart in a chart.
// player colours: the classic set, or blue, orange and white with a shape each, which stay apart for red-green colour blindness
const PALS={classic:{n:'Classic',c:['#d22c22','#1d5fc2','#f5b915'],w:['Red','Blue','Yellow']},forest:{n:'Forest greens',c:['#1f6b45','#9bc53d','#e3ecd0'],w:['Pine','Lime','Sage']},flame:{n:'Flame',c:['#c81e1e','#f47a20','#f7d046'],w:['Red','Orange','Gold']},racing:{n:'Racing',c:['#d22c22','#12824a','#cfd4dc'],w:['Red','Green','Silver']},safe:{n:'Color-blind friendly',c:['#0072b2','#e69f00','#f0f0f0'],w:['Blue','Orange','White'],sh:1}};
const SWATCH=[['Red','#d22c22'],['Orange','#e8730c'],['Gold','#f5b915'],['Green','#1f8a4c'],['Teal','#0f8b8d'],['Blue','#1d5fc2'],['Purple','#7a3fc0'],['Pink','#e0569b'],['White','#f0f0f0']];
const DASH=['','9 4','2 4'];
