// First thing to run: fetch the map of the place we are going to, then start the game on it.
import './style.css'
import { PLACE } from './place.js'
import { loadGeo } from './geo.js'
const root = document.getElementById('ui')
root.innerHTML = `<div id="load"><div class="logo">Fish On!</div><div class="bar"><i style="width:3%"></i></div><p>${{ lake: 'Unrolling the Lake Norman map', ocean: 'Unrolling the California chart' }[PLACE] || 'Getting the gear'}</p></div>`
const fail = t => { const p = document.querySelector('#load p'); if (p) p.textContent = t }
loadGeo(PLACE).then(() => import('./main.js')).catch(e => { console.error(e); fail('The download was interrupted. Check your connection, then reload.') })
