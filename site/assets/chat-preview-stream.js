// Shared bounded SSE reader. Handles UTF-8 and event boundaries split across packets.
export async function* readSSE(body,{maxBytes=262144,maxEvent=65536}={}) {
  if(!body)throw Error('Missing stream');
  const reader=body.getReader(),decoder=new TextDecoder();
  let buffer='',data=[],size=0,eventSize=0,ended=false;
  try {
    while(true){
      const {value,done}=await reader.read();
      if(done){ended=true;break;}
      size+=value.byteLength;if(size>maxBytes)throw Error('Stream too large');
      buffer+=decoder.decode(value,{stream:true});
      let index;
      while((index=buffer.indexOf('\n'))!==-1){
        let line=buffer.slice(0,index);buffer=buffer.slice(index+1);
        if(line.endsWith('\r'))line=line.slice(0,-1);
        if(!line){if(data.length)yield data.join('\n');data=[];eventSize=0;}
        else if(line.startsWith('data:')){const part=line.slice(5).replace(/^ /,'');eventSize+=part.length;if(eventSize>maxEvent)throw Error('Event too large');data.push(part);}
      }
      if(buffer.length>maxEvent)throw Error('Event too large');
    }
    // SSE events must end with a blank line. Callers also require their terminal event.
    if(buffer.trim()||data.length)throw Error('Incomplete event');
  } finally {
    if(!ended)await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}
