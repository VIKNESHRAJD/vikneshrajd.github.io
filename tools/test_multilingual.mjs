import assert from 'node:assert/strict';
import {lookup} from '../assistant.js';
import {languageFor, normalizeTamil, tamilAnswer} from '../multilingual.js';
import {KNOWLEDGE} from '../knowledge.js?v=3.1.0';
const answer=(q,prev='')=>tamilAnswer(lookup(normalizeTamil(q),prev),q);
for(const [q,id] of [['மரபணு ஆராய்ச்சி','P2'],['நீர்வாழ் பாலூட்டிகள்','P3'],['கல்வி','E1'],['திறன்கள்','S1'],['மாநாடுகள்','C1'],['தொடர்பு','L1'],['டேட்டாபைலட்','P1'],['போலி வீடியோ','P4'],['கணிதம்','P5'],['இணையதளம்','P6'],['தீ பாதுகாப்பு','P7'],['கிட்ஹப்','G1']]){const a=answer(q);assert.equal(a.docs[0]?.id,id,q);assert.match(a.text,/[\u0B80-\u0BFF]/);}
assert.equal(answer('உங்கள் திட்டங்கள் என்ன?').docs.length,7);
assert.equal(answer('DNA மற்றும் Aquatic AI ஒப்பிடு').docs.length,2);
assert.equal(languageFor('கல்வி'),'ta');assert.equal(languageFor('education'),'en');assert.equal(languageFor('DNA','ta'),'ta');assert.equal(languageFor('கல்வி','en'),'en');
assert.match(answer('DNA துல்லியம்').text,/உறுதிப்படுத்தப்பட்ட/);
assert.equal(answer('சமையல்').docs.length,0);
assert.equal(answer('அதை மேலும்','DNA Variant Effect Prediction').docs[0].id,'P2');
const altered={...KNOWLEDGE[0],text:'Updated project details'};
assert.match(tamilAnswer({text:'English',docs:[altered]},'').text,/புதுப்பிக்கப்படவில்லை/);
assert.equal(lookup('Explain DNA research').docs[0].id,'P2');
console.log('PASS: 12 Tamil knowledge topics, project list, comparison, language selection, unsupported values, no-match, follow-up, stale translations, English regression.');
