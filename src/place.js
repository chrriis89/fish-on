// Which water are we on? Chosen before anything loads, so each place only builds and downloads what it needs.
const KEY = 'fishon.v1'
export const readSave = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { try { return JSON.parse(window.name || 'null') } catch { return null } } }
export const writeSave = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { window.name = JSON.stringify(s) } }
// A multiplayer match in progress. It lives with this tab, so a reload lands back in the match and the player's own game is left alone.
const FIN = 'fishon.fin'
export const MATCH = (() => { try { const m = JSON.parse(sessionStorage.getItem(FIN) || 'null'); return m && m.until > Date.now() ? m : null } catch { return null } })()
export const setMatch = m => { try { sessionStorage.setItem(FIN, JSON.stringify({ ...m, until: Date.now() + 40 * 60e3 })); return !!sessionStorage.getItem(FIN) } catch { return false } }
export const clearMatch = () => { try { sessionStorage.removeItem(FIN) } catch { /* nothing kept */ } }
const p = new URLSearchParams(location.search), s = readSave(), want = MATCH ? MATCH.set.place : (p.has('dev') && p.get('place')) || (s?.place === 'ocean' && s.sea || s?.place === 'amazon' && s.river ? s.place : 'lake')
export const PLACE = ['ocean', 'amazon'].includes(want) ? want : 'lake'
export const SEA = PLACE === 'ocean', AMZ = PLACE === 'amazon', BIG = SEA || AMZ
export const PLACES = { lake: { name: 'Lake', full: 'Lake Norman', on: 'You are on Lake Norman, North Carolina', go: 'Lake', map: 'Lake Norman', fish: 'bass, perch, catfish' }, ocean: { name: 'Ocean', full: 'Dana Point', on: 'You are on the ocean off Dana Point, California', go: 'Ocean', map: 'Ocean map', fish: 'yellowtail, tuna, marlin' }, amazon: { name: 'Amazon', full: 'Amazon', on: 'You are on the Amazon', go: 'Amazon', map: 'Amazon River map', fish: 'arapaima, piranha' } }
