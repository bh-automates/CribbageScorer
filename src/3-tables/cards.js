// The ranks, the suits and the suit marks.
// a card is 0-51: rank c%13+1 (ace low), suit c/13|0 in the order of SN
const RK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],SN=['spades','hearts','clubs','diamonds'];
const PIP=['M12 2c7 5.5 10 8.5 10 12a4.6 4.6 0 0 1-8.3 2.7L15 22H9l1.3-5.3A4.6 4.6 0 0 1 2 14c0-3.5 3-6.5 10-12z','M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z','M12 2a4.6 4.6 0 0 1 4.2 6.5A4.6 4.6 0 1 1 13.6 16L15 22H9l1.4-6A4.6 4.6 0 1 1 7.8 8.5 4.6 4.6 0 0 1 12 2z','M12 2l8 10-8 10-8-10z'].map(d=>`<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`);
