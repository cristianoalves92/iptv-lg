'use strict';
// Never write to the app directory as root. The C8 developer app uses UID 99.
var fs=require('fs');
process.setgroups([]);
process.setgid(99);
process.setuid(99);
var file=process.argv[2]==='stations'?'stations.json':'live.json';
var destination='/media/developer/apps/usr/palm/applications/io.github.cristianoalves92.sintoniza/'+file;
var tmp=destination+'.'+process.pid;
var source=fs.readFileSync(__dirname+'/'+(file==='live.json'?'guide.json':file));
fs.writeFileSync(tmp,source,{flag:'wx',mode:420});
fs.renameSync(tmp,destination);
