// Colour sums: mixing, brightness, and the greys of the track.
// the custom sliders work in hue, richness and brightness, and always begin at the colour in use
const toHex=(h,s,v)=>{s/=100;v/=100;const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return '#'+f(5)+f(3)+f(1)};
const toHsl=x=>{const [R,Gr,Bl]=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255),M=Math.max(R,Gr,Bl),m=Math.min(R,Gr,Bl),d=M-m;return [d?Math.round(60*(M===R?((Gr-Bl)/d+6)%6:M===Gr?(Bl-R)/d+2:(R-Gr)/d+4)):0,M?Math.round(100*d/M):0,Math.round(100*M)]};
const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((a,c,i)=>a+c*[.2126,.7152,.0722][i],0);
const mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
const grey=l=>{const c=l/100,a=.11*Math.min(c,1-c),h=x=>Math.round(x*255).toString(16).padStart(2,'0');return '#'+h(c-a)+h(c-a*.2)+h(c+a)};
