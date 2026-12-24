// Which water are we on? Chosen before anything loads, so each place only builds and downloads what it needs.
const KEY = 'fishon.v1'
export const readSave = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { try { return JSON.parse(window.name || 'null') } catch { return null } } }
export const writeSave = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { window.name = JSON.stringify(s) } }
const p = new URLSearchParams(location.search), s = readSave(), want = (p.has('dev') && p.get('place')) || (s?.place === 'ocean' && s.sea || s?.place === 'amazon' && s.river ? s.place : 'lake')
export const PLACE = ['ocean', 'amazon'].includes(want) ? want : 'lake'
export const SEA = PLACE === 'ocean', AMZ = PLACE === 'amazon', BIG = SEA || AMZ
export const PLACES = { lake: { name: 'Lake', on: 'You are on the lake', go: 'Lake', map: 'Lake map', fish: 'bass, pike, trout' }, ocean: { name: 'Ocean', on: 'You are on the ocean', go: 'Ocean', map: 'Ocean map', fish: 'marlin, tuna, sharks' }, amazon: { name: 'Amazon', on: 'You are on the Amazon', go: 'Amazon', map: 'Amazon River map', fish: 'arapaima, piranha' } }
