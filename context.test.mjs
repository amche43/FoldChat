import assert from "node:assert/strict";
import {assembleContext} from "./outputs/foldchat-context.mjs";
const row=(id,role='assistant',status='complete')=>({id,role,content:id,status,turn:1})
const data={current:[row('question','user'),row('old'),row('new'),row('unfinished','assistant','pending'),row('partial','assistant','stopped')],parent:[row('origin','user'),row('other')],packIds:['origin'],question:'now'}
const run=(mode,ids)=>assembleContext({...data,policy:{mode,ids}})
assert.deepEqual(run('pack').sourceIds,['origin','question','new'])
assert.deepEqual(run('current').sourceIds,['question','new'])
assert.deepEqual(run('parent').sourceIds,['origin','other','question','new'])
assert.deepEqual(run('custom',['new','old','old','origin']).sourceIds,['origin','old','new'])
assert.deepEqual(run('custom',['partial','unfinished','sibling']).warnings,['missing-selection'])
assert.deepEqual(run('none').messages,[{role:'user',content:'now'}])
assert.deepEqual(assembleContext({...data,packIds:undefined,policy:{mode:'pack'}}).warnings,['missing-pack'])
assert.equal(run('pack').messages.filter(m=>m.content==='now').length,1)
console.log("Standalone context ESM PASS")
