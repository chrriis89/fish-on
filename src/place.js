// Which water are we on? Chosen before anything loads, so each place only builds and downloads what it needs.
const read = () => { try { return JSON.parse(localStorage.getItem('fishon.v1') || 'null') || JSON.parse(window.name || 'null') } catch { return null } }
const q = new URLSearchParams(location.search).get('place') || location.hash.slice(1)
export const PLACE = (q === 'ocean' || q === 'lake' ? q : read()?.place) === 'ocean' ? 'ocean' : 'lake'
export const SEA = PLACE === 'ocean'
