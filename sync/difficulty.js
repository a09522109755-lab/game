// Stage 02 only. Velocities and delays use 60 Hz simulation steps.
export const relay={life:3,bombs:2,restoreBelow:4,overflowScore:200}
export const balance={
 lives:5,bombs:3,startPower:20,damagePerPower:24,breakPower:10,
 hp:[480,470,1920,1350,3000,260,2660],
 kick:{counts:[12,12,16,16,20,12,22],speed:2.04,brokenCount:6},
 snare:{counts:[3,3,3,3,5,3,3],speed:2.4,spread:.18,warning:.34},
 sub:{speed:1.58,radius:12,warning:.54},
 melody:{pairs:5,speed:1.9,curve:.006},
 minPrimaryGap:.90,minResponseGap:.48,harmlessFrames:15,
 finale:{rows:3,columns:9,spacing:25,speed:2.92,halfGap:88,sway:38,interval:.23},
 finalePetal:14,
 breakScore:6000,breakEvery:3,seekProtection:100
}

// Same score and timing across presets. Rows refer to the seven musical sections.
const legacyResources={lives:7,bombs:4,breakEvery:2}
const original={
 resources:legacyResources,
 label:'3.2 原始',counts:balance.kick.counts,broken:6,stagger:0,lateBend:0,
 curveSpeed:1,reverse:0,aimLead:0,subRadius:12,subSpread:0,
 echo:0,echoSpeed:1,brokenPairs:0,finale:balance.finale
}
const tuned={
 resources:legacyResources,label:'3.3E 原版',counts:[12,12,18,18,22,12,24],broken:8,stagger:.52,lateBend:.22,
 curveSpeed:1.12,reverse:.009,aimLead:12,subRadius:14,subSpread:.10,
 echo:5,echoSpeed:.78,brokenPairs:2,
 finale:{...balance.finale,rows:4,halfGap:73,sway:48,interval:.21}
}
// Preserve the onset chart. Only the last ring gains a spoke, and drops
// get one extra inner projectile. Most pressure comes from trajectory changes.
const standard={
 ...tuned,label:'3.4 標準',counts:[12,12,18,18,22,12,25],
 broken:9,stagger:.60,lateBend:.245,curveSpeed:1.145,reverse:.011,
 aimLead:15,subSpread:.12,echo:6,
 finale:{...tuned.finale,halfGap:68,sway:52,interval:.195}
}
export const defaultPreset='duet'
// 3.3E+1 keeps every cue and gate time from tuned, including the quiet passages.
const encore={
 ...tuned,label:'3.3E+1 優化',resources:{lives:balance.lives,bombs:balance.bombs,breakEvery:balance.breakEvery},
 counts:[12,12,21,21,26,12,28],broken:11,brokenPairs:3,
 aimLead:16,fanCurve:.0011,weavePairs:6,reverse:.011,echo:6,
 finale:{...tuned.finale,halfGap:64,sway:61}
}
const duet={
 ...encore,label:'3.3E+2 雙層演奏',
 // Reprise only: seconds to hand over, launch offset in px, angle in radians.
 finale:{...encore.finale,reprise:{slide:2.35,crossing:32,flankAngle:.024}},
 // Frames between tremolo strokes. The sixth section is the original pause.
 accompaniment:{interval:[16,14,12,14,10,0,10],breath:1.25,lead:.53,echoDelay:.355}
}
export const presets={
 duet,encore,original,tuned,standard,
 hard:{...tuned,label:'高難度測試',counts:[12,14,20,20,24,12,26],broken:10,stagger:.68,lateBend:.27,
   curveSpeed:1.17,reverse:.013,aimLead:17,subSpread:.14,echo:7,brokenPairs:3,
   finale:{...tuned.finale,rows:5,halfGap:62,sway:55,interval:.18}}
}
export const practiceLimits={shortHP:380,lives:9,uses:9}
export function profile(key){return Object.hasOwn(presets,key)?presets[key]:presets[defaultPreset]}
