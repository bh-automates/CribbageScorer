// Finding a thing on the page by its name, and making text safe to show.
// $('board') is the thing on the page whose id is board. It keeps its short name because it is used everywhere
const $ = id => document.getElementById(id),
  pageBody = document.body;
// text a player typed, made safe to put into the page
const safeText = text => String(text).replace(/[&<>"']/g, character => '&#' + character.charCodeAt() + ';');
