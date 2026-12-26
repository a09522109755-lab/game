// Power is local to one run. Probabilities apply once per defeated enemy.
// A fixed seed can be supplied to Battle for repeatable route tests.
export const powerCurves={mio:[0,20,85,180,315]}
export const rewards={
 lamp:   {chance:.85,value:5},
 mask:   {chance:1,value:10},
 parasol:{chance:.9,value:5},
 crane:  {chance:.7,value:5},
 oni:    {chance:1,value:20},
 spell:  {chance:1,value:20}
}
export const health={lamp:10,mask:29,parasol:12,rushParasol:14,crane:6,oni:76}
export const phaseHP=[620,740,840,990]
