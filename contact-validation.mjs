// Shared client and Worker validation. All input is treated as untrusted.
export const TOPICS=['Research collaboration','Project discussion','Career opportunity','Technical consultation','Academic guidance','Question / help','Speaking / events','Website feedback','Other'];
export const cleanName=s=>String(s??'').trim().replace(/\s+/gu,' ');
export const cleanEmail=s=>String(s??'').replace(/\s/gu,'').toLowerCase();
const safe=(v,max,min=0)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
export function phoneValue(raw,country,api){
 if(raw==='')return {value:''};
 if(typeof raw!=='string'||typeof country!=='string'||!api||!api.getCountries().includes(country))return {error:'Choose a valid country or territory.'};
 if(!/^\d{1,17}$/.test(raw))return {error:'Enter digits only, without the country code.'};
 if(country==='IN'&&raw.length!==10)return {error:'Enter exactly 10 digits for India.'};
 try{const p=api.parsePhoneNumberFromString(raw,{defaultCountry:country,extract:false});if(!p||!p.isValid()||p.country!==country)return {error:'Enter a valid phone number for the selected country.'};return {value:p.number};}catch{return {error:'Enter a valid phone number for the selected country.'};}
}
export function validateContact(b,api){
 const errors={}; const name=typeof b.name==='string'?cleanName(b.name):'',email=typeof b.email==='string'?cleanEmail(b.email):'';
 if(!safe(name,100)||Array.from(name.replace(/\s/gu,'')).length<3)errors.name='Enter at least 3 characters in your name.';
 if(!safe(email,254,5)||!/^[^\s@<>(),;:\\"\[\]]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(email)||email.split('@')[0].length>64||email.split('@')[0].startsWith('.')||email.split('@')[0].endsWith('.')||email.includes('..'))errors.email='Enter a valid email address, e.g. name@example.com.';
 const phone=phoneValue(b.phone??'',b.country??'IN',api);if(phone.error)errors.phone=phone.error;
 if(!TOPICS.includes(b.topic))errors.topic='Choose how I can help.';
 const other=b.topic==='Other'&&typeof b.other==='string'?b.other.trim():'';
 if(b.topic==='Other'&&!safe(other,160,3))errors.other='Please describe your purpose (at least 3 characters).';
 const message=typeof b.message==='string'?b.message.trim():'';if(!safe(message,2000,5))errors.message='Please enter a message between 5 and 2,000 characters.';
 const rating=b.rating===undefined||b.rating===null?null:b.rating;if(rating!==null&&(!Number.isInteger(rating)||rating<1||rating>5))errors.rating='Choose a rating from 1 to 5, or clear it.';
 const feedback=b.feedback===undefined?'':typeof b.feedback==='string'?b.feedback.trim():null;if(!safe(feedback,1000))errors.feedback='Feedback must be at most 1,000 characters.';
 if(b.consent!==true)errors.consent='Please agree to the privacy notice before sending.';
 return {errors,value:{name,email,phone:phone.value??'',topic:b.topic,other,message,rating,feedback}};
}
