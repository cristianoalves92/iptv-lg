const assert=require('node:assert/strict');
let run, calls=0;
require('../iptv-service/posters')({register(name,fn){run=fn;}},(path,done)=>{
  calls++;
  if(path.startsWith('/meta/'))return done({meta:{imdbRating:'7.4'}});
  done({metas:[{name:'Example',id:path.includes('/movie/')?'tt123':'tt456',releaseInfo:'2024'}]});
});
function lookup(payload){
  let result;
  run({sender:'io.github.cristianoalves92.sintoniza',payload,respond(data){result=data;}});
  return result;
}
assert.equal(lookup({title:'Example'}).returnValue,false);
assert.equal(lookup({title:'Example',year:'2023',movie:true}).returnValue,false);
assert.equal(lookup({title:'Example',movie:true}).score,'7.4/10');
const before=calls;
assert.match(lookup({title:'Example',movie:true}).url,/tt123/);
assert.equal(calls,before);
assert.match(lookup({title:'Example',series:true}).url,/tt456/);
console.log('Artwork ambiguity, year, category, score and cache OK');
