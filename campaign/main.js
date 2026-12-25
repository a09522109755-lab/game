import {launch} from '../src/app.js'
import {clearShrine,finishCampaign,provisions} from './run.js'
import {Grove,prepare} from './grove.js'
import {save} from '../src/save.js'

// Prefer a dedicated setting, falling back to the player's existing calibration.
let offset=0
try{offset=JSON.parse(localStorage.getItem('tsukikage.sync31'))?.offset??0}catch{}
const value=save.campaignOffset??offset
save.campaignOffset=Number.isFinite(value)?Math.max(-300,Math.min(300,value)):0
launch({clearShrine,finishCampaign,provisions,Grove,prepare})
