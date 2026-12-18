// Stage 02 only. Velocities and delays use 60 Hz simulation steps.
export const balance={
 lives:7,bombs:4,startPower:20,damagePerPower:24,breakPower:10,
 hp:[480,470,1920,1350,3000,260,330],
 kick:{counts:[12,12,16,16,20,12,22],speed:2.04,brokenCount:6},
 snare:{counts:[3,3,3,3,5,3,3],speed:2.4,spread:.18,warning:.34},
 sub:{speed:1.58,radius:12,warning:.54},
 melody:{pairs:5,speed:1.9,curve:.006},
 minPrimaryGap:.90,minResponseGap:.48,harmlessFrames:15,
 finale:{rows:8,columns:11,spacing:21,speed:2.92,halfGap:88,sway:38,interval:.19},
 breakScore:6000,breakEvery:2,seekProtection:100
}
