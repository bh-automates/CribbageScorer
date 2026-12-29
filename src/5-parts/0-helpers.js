// Finding a thing on the page by its name, and making text safe to show.
const $=i=>document.getElementById(i),B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
