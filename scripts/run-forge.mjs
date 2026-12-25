// The npm wrapper in Forge 1.7.1 can mask a failing child process.
// Resolve the same locked binary, then propagate its native exit status.
import {BINARY_NAME, PLATFORM_SPECIFIC_PACKAGE_NAME} from '@foundry-rs/forge/const.mjs'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {existsSync} from 'node:fs'

const require=createRequire(import.meta.url)
const name=BINARY_NAME('forge')
const pkg=PLATFORM_SPECIFIC_PACKAGE_NAME('forge')
const base=dirname(require.resolve('@foundry-rs/forge/package.json'))
let binary
try {
 binary=require.resolve(pkg+'/bin/'+name)
} catch {
 binary=resolve(base,'../dist',name)
}
if(!existsSync(binary)){
 console.error('Forge binary unavailable. Install the locked packages with platform-specific dependencies.')
 process.exit(1)
}
const result=spawnSync(binary,process.argv.slice(2),{stdio:'inherit'})
if(result.error)console.error('Unable to start Forge.')
process.exitCode=result.status??1
