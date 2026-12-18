import {createMioView} from './mio-view.js'

// Separate visual keys allow multiple definitions to share an asset set.
export function createViews(draw){
 return new Map([['mio',createMioView(draw)]])
}
