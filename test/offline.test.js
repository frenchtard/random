// The offline copy while a new version is being published. The network and the browser's cache are pretend.
'use strict';
const fs = require('node:fs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = fs.readFileSync(`${__dirname}/../sw.js`,'utf8');
const when = version => new Date(Date.UTC(2026,11,30,10,version)).toUTCString();
function sandbox(){
  const storage = new Map(), requests = [], events = {};
  const root = 'https://test.invalid/app/';
  const key = x => new URL(x.url || x, root).pathname;
  const caches = {
    async open(name) {
      if (!storage.has(name)) storage.set(name,new Map());
      const files = storage.get(name);
      return {
        async put(x,res){ files.set(key(x),res.clone()); },
        async match(x){ return files.get(key(x))?.clone(); },
      };
    },
  };
  let release = () => 1;
  const state = {
    caches, URL, Response, AbortSignal, registration:{scope:root},
    addEventListener(type,fn){events[type]=fn},
    async fetch(input){
      const k = key(input);
      requests.push(k);
      const n = release(k);
      return new Response('release '+n,{headers:{'Last-Modified':when(n)}});
    }
  };
  vm.runInNewContext(source,state);
  async function get(client, file='./') {
    const nav = file === './';
    const request = {url:new URL(file,root).href,method:'GET',mode:nav?'navigate':'cors'};
    let response;
    events.fetch({request,clientId:nav?'':client,resultingClientId:nav?client:'',respondWith(p){response=p}});
    assert.ok(response);
    return (await response).text();
  }
  return {get,requests, publish(f){release=f}};
}
test('Control • a coherent release keeps the single-request fast path',async()=>{
  const {get,requests} = sandbox();
  assert.equal(await get('a'),'release 1');
  requests.length=0;
  assert.equal(await get('b'),'release 1');
  assert.equal(requests.length,1);
});
test('A successful HTTP batch split across two releases cannot become active', async()=>{
  const {get,publish} = sandbox();
  assert.equal(await get('before'),'release 1');
  publish(file => file.endsWith('/app.js') ? 1 : 2);
  const html = await get('during'), js = await get('during','app.js');
  assert.equal(js,html,'new HTML and old script were paired in the same navigation');
});
test('A second navigation cannot change the JS under the first navigation', async()=>{
  const {get,publish} = sandbox();
  const first = await get('first');
  publish(()=>2);
  const second = await get('second');
  assert.equal(await get('second','app.js'),second);
  assert.equal(await get('first','app.js'),first,'delayed subresource was served from another release');
});

test('A server that dates every file differently still gets its updates through', async () => {
  const {get,publish} = sandbox();
  let n = 0;
  publish(() => ++n);
  await get('a');
  const before = n;
  await get('b');
  assert.ok(n > before + 5, 'fetched afresh');
  assert.ok(Number((await get('b','app.js')).split(' ')[1]) > before);
});
