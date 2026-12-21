import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const source = readFileSync(new URL('../src/lib/f0undrOAuthClient.ts',import.meta.url),'utf8')
const js = ts.transpile(source,{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext})
const sdk = await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const config = {issuerUrl:'https://example.org/auth/v1',clientId:'test',redirectUri:'https://example.net/foundr-account.html'}
test('PKCE binds state to client and callback and consumes it once',async()=>{
  const tab = new Map()
  globalThis.sessionStorage = {setItem:tab.set.bind(tab),getItem:tab.get.bind(tab),removeItem:tab.delete.bind(tab)}
  globalThis.window = {location:{}}
  let calls = 0
  globalThis.fetch = async (url,options)=>{
    calls++
    assert.equal(url,config.issuerUrl+'/oauth/token')
    assert.ok(new URLSearchParams(options.body).get('code_verifier'))
    return Response.json({access_token:'test'})
  }
  async function start(){
    await sdk.startF0undrOAuthLogin(config)
    const query = new URL(window.location.href).searchParams
    assert.equal(query.get('code_challenge_method'),'S256')
    return query.get('state')
  }
  const exchange = sdk.exchangeF0undrOAuthCode
  let state = await start()
  await assert.rejects(exchange(config,'code','wrong'))
  await assert.rejects(exchange({...config,clientId:'other'},'code',state))
  state = await start()
  await assert.rejects(exchange({...config,redirectUri:'https://other.example'},'code',state))
  state = await start()
  const flow = JSON.parse(tab.get('f0undr_flow'))
  flow[3] -= 610000
  tab.set('f0undr_flow',JSON.stringify(flow))
  await assert.rejects(exchange(config,'code',state))
  assert.equal(calls,0)
  state = await start()
  await exchange(config,'code',state)
  await assert.rejects(exchange(config,'code',state))
  assert.equal(calls,1)
})
