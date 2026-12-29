// Buttons that are made once from the tables when the page opens.
$('looks').innerHTML=`<button id="sceneB"><i>${CHECK}</i><span>Scenery</span></button>`+LOOKS.map(([n,h])=>`<button data-bg="${h}"><i style="background:${h};color:${lum(h)<.19?'#fff':'#12161c'}">${CHECK}</i>${n}</button>`).join('')+`<button id="mine"><i>${CHECK}</i>Custom</button>`;
$('ranks').innerHTML=RK.slice(1).map((t,i)=>`<button data-r="${i+1}">${t}</button>`).join('');
$('suits').innerHTML=PIP.map((p,i)=>`<button data-u="${i}" class="${i%2?'red':''}" aria-label="${SN[i]}">${p}</button>`).join('');
$('keys10').innerHTML=[1,2,3,4,5,6,7,8,9,'back',0,'ok'].map(k=>`<button data-d="${k}"${k==='back'?' aria-label="Erase"':k==='ok'?' aria-label="Add points"':''}>${k==='back'?`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 5H9l-6.5 7L9 19h11.5A1.5 1.5 0 0 0 22 17.5v-11A1.5 1.5 0 0 0 20.5 5z"/><path d="m17 9.5-5 5M12 9.5l5 5"/></svg>`:k==='ok'?CHECK:k}</button>`).join('');
