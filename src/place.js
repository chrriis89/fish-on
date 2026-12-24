// Which water are we on? Chosen before anything loads, so each place only builds and downloads what it needs.
const KEY = 'fishon.v1'
export const readSave = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { try { return JSON.parse(window.name || 'null') } catch { return null } } }
export const writeSave = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { window.name = JSON.stringify(s) } }
const p = new URLSearchParams(location.search), q = p.has('dev') && p.get('place'), s = readSave()
export const PLACE = (q || (s?.sea && s.place)) === 'ocean' ? 'ocean' : 'lake'
export const SEA = PLACE === 'ocean'
