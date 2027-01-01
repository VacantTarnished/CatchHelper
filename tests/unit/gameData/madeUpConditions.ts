/** The part of the game's code that says what moves do besides damage, with only a few moves in it. */
export const CONDITIONS: string =
  "t.STATUS=function(){const a={ember:['burn',10],nuzzle:['paralysis',100],'zap-cannon':['paralysis',100]," +
  "'tri-attack':['tri',20],toxic:['poison',90],spore:['sleep',100]}," +
  "r={burn:['fire'],poison:['poison','steel'],freeze:['ice'],paralysis:['electric'],sleep:[],confusion:[]}," +
  "o={burn:{tag:e('BRÛ')}},F=x=>x;function Y(){}" +
  "const k={status:75,damaging:30,signature:75},H=new Set(['spore','nuzzle']),z=x=>x;return{MOVES:a}}()";
