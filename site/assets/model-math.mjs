// Pure arithmetic shared by browser interactions and tests.
export function estimate(model,input,output,daily,monthly){
 const values=[input,output,daily,monthly];
 if(values.some(x=>!Number.isFinite(x)||x<0))throw new Error('Enter non-negative finite values.');
 if(!Number.isInteger(input)||!Number.isInteger(output)||!Number.isInteger(monthly))throw new Error('Token counts and monthly requests must be whole numbers.');
 if(input>model.max_input_tokens||output>model.max_output_tokens)throw new Error('Token counts exceed this route’s catalog limits.');
 const a=Number(model.input_usd_per_mtok),b=Number(model.output_usd_per_mtok);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0)throw new Error('Pricing is unavailable.');
 const request=(input*a+output*b)/1e6;
 return {request,daily:request*daily,monthly:request*monthly};
}
export const dollars=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:6}).format(n);
