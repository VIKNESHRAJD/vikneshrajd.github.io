// Install with npm in visitor-backend first. The browser and Worker share one local module.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const pkg=join(root,'visitor-backend','node_modules','libphonenumber-js');
const meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'));
if(meta.version!=='1.13.18')throw Error('Expected libphonenumber-js 1.13.18; run npm install in visitor-backend.');
const source=readFileSync(join(pkg,'bundle','libphonenumber-max.js'),'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m,'');
const license=readFileSync(join(pkg,'LICENSE'),'utf8').replace(/\*\//g,'* /');
const output='/* libphonenumber-js '+meta.version+'\n'+license+'\n*/\nconst module={exports:{}};const exports=module.exports;\n'+source+'\nconst api=module.exports;\nexport const {getCountries,getCountryCallingCode,parsePhoneNumberFromString}=api;\n';
mkdirSync(join(root,'vendor'),{recursive:true});const path=join(root,'vendor','contact-phone.mjs');writeFileSync(path,output);
const api=await import(new URL('../vendor/contact-phone.mjs',import.meta.url));if(api.getCountries().length<200||!api.parsePhoneNumberFromString('9876543210','IN')?.isValid())throw Error('Phone bundle self-test failed.');console.log('Prepared local phone metadata for '+api.getCountries().length+' regions.');
