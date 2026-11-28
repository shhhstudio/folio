import {lstat,mkdir,open,readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {designLibrarySchema} from '../dist/index.mjs';
import {revision} from './store.mjs';

const designFile = config => path.join(config.contentDir, 'design.json');

async function designSnapshot(config) {
  const file=designFile(config);
  const raw=await lstat(file).then(info=>{
    if(!info.isFile())throw Error('The design file must be a regular file inside this site.');
    return readFile(file,'utf8');
  }).catch(error=>{
    if(error.code==='ENOENT')return '{}';
    throw error;
  });
  return {raw,designs:designLibrarySchema.parse(JSON.parse(raw)),revision:revision(raw)};
}

export async function readDesign(config) {
  const {designs,revision}=await designSnapshot(config);
  return {designs,revision};
}

export async function saveDesign(config,input,expected) {
  const designs=designLibrarySchema.parse(input);
  const file=designFile(config), lockFile=file+'.lock';
  const lock=await open(lockFile,'wx').catch(error=>{
    if(error.code==='EEXIST')throw Error('CONFLICT');
    throw error;
  });
  const temporary=file+'.'+randomUUID()+'.tmp';
  try {
    const before=await designSnapshot(config);
    if(before.revision!==expected)throw Error('CONFLICT');
    const history=path.join(config.contentDir,'.history');
    await mkdir(history,{recursive:true});
    await writeFile(path.join(history,`design-${Date.now()}-${randomUUID()}.json`),before.raw);
    const raw=JSON.stringify(designs,null,2)+'\n';
    await writeFile(temporary,raw,{flag:'wx'});
    await rename(temporary,file);
    return {designs,revision:revision(raw)};
  } finally {
    try {
      await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error});
    } finally {
      await lock.close().finally(()=>unlink(lockFile));
    }
  }
}
