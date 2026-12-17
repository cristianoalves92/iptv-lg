const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert');
for (const live of [false,true]) {
  const elements = {}, document = {
    getElementById(id) { return elements[id] ||= {}; },
    createElement() { return {}; },
    querySelector() { return {appendChild(){}}; }
  };
  const ctx = vm.createContext({document,setTimeout(){}});
  if (live) ctx.PalmServiceBridge = function () {
    this.call = () => this.onservicecallback(JSON.stringify({returnValue:true,channelList:ctx.savedChannels}));
  };
  for (const name of ['channels','app']) vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),ctx);
  assert.equal(elements.label.textContent.includes('LOCAL'),!live);
  assert(elements.detail.textContent.includes(ctx.savedChannels[0].channelName));
  const key = keyCode => document.onkeydown({keyCode,preventDefault(){}});
  for(let i=0;i<20;i++) key(39);
  assert(elements.detail.textContent.includes(ctx.savedChannels.at(-1).channelName));
  for(let i=0;i<20;i++) key(37);
  assert(elements.detail.textContent.startsWith(ctx.savedChannels[0].channelNumber));
}
