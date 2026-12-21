import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import ts from 'typescript'
const [app,issuerUrl,clientId] = process.argv.slice(2)
const apps = ['Main Web','Creator Ai','f0undr-store','f0undr-order','f0undr Ai']
if (!apps.includes(app) || !/^https:\/\/[a-z0-9.-]+(:\d+)?\/auth\/v1$/i.test(issuerUrl) || !clientId || !/^[\w.-]+$/.test(clientId)) {
  throw Error('Expected app folder, HTTPS issuer ending in /auth/v1 and public client ID')
}
const root = fileURLToPath(new URL('../'+app+'/public/',import.meta.url))
const source = readFileSync(new URL('./src/lib/f0undrOAuthClient.ts',import.meta.url),'utf8')
writeFileSync(root+'foundr-client.js',ts.transpile(source,{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}))
writeFileSync(root+'foundr-config.json',JSON.stringify({issuerUrl,clientId},null,2)+'\n')
